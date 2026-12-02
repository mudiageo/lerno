/**
 * Curriculum Bootstrap — PDF/Drive input, local privacy pass, structured
 * Firebase AI Logic extraction, editable preview, then an explicit confirm.
 */

import { browser } from '$app/env';
import { COURSE_EXTRACTION_SCHEMA, generateWithFirebaseAI, type HybridImage } from './firebase';
import { maskObviousIdentifiers, runPrivatePass, type PrivatePassResult } from './privacy';
import { recordInference } from './cache';

/** Metadata-only logs: never include document text, file names or model prompts. */
function logStage(stage: string, details?: Record<string, unknown>): void {
  if (details) console.info(`[hybrid:curriculum] ${stage}`, details);
  else console.info(`[hybrid:curriculum] ${stage}`);
}

const EXTRACTION_CHUNK_SIZE = 12_000;
const MAX_EXTRACTION_TEXT_CHARS = 100_000;
const MAX_COURSES = 200;

/** Split on line boundaries where possible so course rows are not cut in half. */
function chunkExtractionText(text: string): string[] {
  const chunks: string[] = [];
  let current = '';

  for (const line of text.split(/\r?\n/)) {
    if (line.length > EXTRACTION_CHUNK_SIZE) {
      if (current.trim()) {
        chunks.push(current.trim());
        current = '';
      }
      for (let offset = 0; offset < line.length; offset += EXTRACTION_CHUNK_SIZE) {
        chunks.push(line.slice(offset, offset + EXTRACTION_CHUNK_SIZE).trim());
      }
      continue;
    }

    if (current && current.length + line.length + 1 > EXTRACTION_CHUNK_SIZE) {
      chunks.push(current.trim());
      current = line;
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }

  if (current.trim()) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

export interface ExtractedCourse {
  code: string;
  title: string;
  units?: number;
  outline?: string;
  topics: string[];
}

export interface CurriculumResult {
  courses: ExtractedCourse[];
  privatePass: PrivatePassResult;
  source: 'on_device' | 'in_cloud' | 'unknown';
  pageCount: number;
  usedPageImages: number;
}

export interface PdfExtraction {
  text: string;
  images: HybridImage[];
  pageCount: number;
}

/** Accepts only pasted public Google Drive links; no OAuth or API key. */
export function parseGoogleDriveFileId(input: string): string | null {
  const value = input.trim();
  if (!/^https?:\/\/(drive|docs)\.google\.com\//i.test(value)) return null;

  const patterns = [/\/file\/d\/([^/?#]+)/i, /\/d\/([^/?#]+)/i, /[?&]id=([^&?#]+)/i];

  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match?.[1]) return decodeURIComponent(match[1]);
  }
  return null;
}

/** Browser-side PDF text extraction. Scanned pages become on-device images. */
export async function extractPdf(
  file: File,
  options?: { maxPages?: number; maxChars?: number }
): Promise<PdfExtraction> {
  if (!browser) throw new Error('PDFs are read in the browser only.');
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Choose a PDF prospectus or curriculum.');
  }

  logStage('pdf:import');
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  logStage('pdf:open');
  const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
  const pdfDocument = await loadingTask.promise;
  logStage('pdf:opened', { pages: pdfDocument.numPages });

  try {
    const texts: string[] = [];
    const images: HybridImage[] = [];
    const pageLimit = Math.min(Math.max(options?.maxPages ?? 12, 1), 100);
    const charLimit = Math.min(Math.max(options?.maxChars ?? 40_000, 5_000), 120_000);
    const pageCount = Math.min(pdfDocument.numPages, pageLimit);

    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      logStage('pdf:page', { page: pageNumber, of: pageCount });
      const page = await pdfDocument.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      texts.push(pageText);

      // Scanned prospectuses have little text layer. Keep only a few pages so
      // the on-device multimodal call stays small.
      if (pageText.length < 80 && images.length < 3) {
        logStage('pdf:render-scanned', { page: pageNumber });
        const viewport = page.getViewport({ scale: 1.2 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const context = canvas.getContext('2d');
        if (context) {
          await page.render({ canvasContext: context, canvas, viewport }).promise;
          const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
          images.push({
            mimeType: 'image/jpeg',
            data: dataUrl.slice(dataUrl.indexOf(',') + 1),
          });
          logStage('pdf:rendered', { page: pageNumber, images: images.length });
        }
      }

      logStage('pdf:page-done', { page: pageNumber, textChars: pageText.length });
    }

    const extraction = {
      text: texts.join('\n\n').slice(0, charLimit),
      images,
      pageCount: pdfDocument.numPages,
    };
    logStage('pdf:extracted', {
      pages: extraction.pageCount,
      images: extraction.images.length,
      textChars: extraction.text.length,
    });
    return extraction;
  } finally {
    // pdf.js v6 exposes destroy() on the loading task, not the document proxy.
    // Its Terminate message can hang, so cleanup is fire-and-forget.
    logStage('pdf:destroy:start');
    void Promise.race([
      Promise.resolve()
        .then(() => loadingTask.destroy())
        .then(() => logStage('pdf:destroy:done'))
        .catch((error) => console.warn('[hybrid:curriculum] pdf:destroy:error', error)),
      new Promise<void>((_resolve) =>
        setTimeout(() => logStage('pdf:destroy:timeout-ignored'), 1_500)
      ),
    ]);
  }
}

export async function fetchGoogleDriveText(link: string): Promise<PdfExtraction> {
  const id = parseGoogleDriveFileId(link);
  if (!id) {
    throw new Error(
      'Paste a public Google Drive file link, e.g. drive.google.com/file/d/<id>/view'
    );
  }

  logStage('drive:download');
  const response = await fetch(
    `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}&confirm=t`
  );
  if (!response.ok) {
    throw new Error(
      'Could not download that file. Check that it is shared with anyone with the link.'
    );
  }
  logStage('drive:downloaded', { status: response.status });

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('pdf')) {
    logStage('drive:pdf');
    const blob = await response.blob();
    return extractPdf(new File([blob], 'drive-curriculum.pdf', { type: 'application/pdf' }));
  }

  logStage('drive:text');
  return { text: (await response.text()).slice(0, 40_000), images: [], pageCount: 0 };
}

function normaliseCourses(value: unknown): ExtractedCourse[] {
  const raw = (value as { courses?: unknown } | undefined)?.courses;
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item) => {
      const topics = Array.isArray(item.topics)
        ? item.topics.filter((topic): topic is string => typeof topic === 'string')
        : [];
      const outline = typeof item.outline === 'string' ? item.outline.trim() : '';
      return {
        code: String(item.code ?? '')
          .trim()
          .toUpperCase()
          .slice(0, 20),
        title: String(item.title ?? '').trim(),
        units: typeof item.units === 'number' ? Math.round(item.units) : undefined,
        outline,
        topics:
          topics.length > 0
            ? topics
            : outline
                .split(/[,;]/)
                .map((t) => t.trim())
                .filter(Boolean),
      };
    })
    .filter((course) => course.code && course.title)
    .slice(0, MAX_COURSES);
}

export async function extractCurriculum(input: {
  text: string;
  images?: HybridImage[];
  pageCount?: number;
}): Promise<CurriculumResult> {
  logStage('extract:start', {
    textChars: input.text.trim().length,
    images: input.images?.length ?? 0,
  });

  let workingText = input.text.trim();
  const images = input.images ?? [];
  let usedPageImages = 0;

  // Scanned pages are transcribed on device and the original page images are
  // discarded before any cloud extraction. This keeps Private Pass honest:
  // only sanitised text is ever eligible to leave the browser.
  if (images.length > 0) {
    logStage('transcribe:start', { images: images.length });
    try {
      const transcription = await generateWithFirebaseAI({
        mode: 'private',
        systemInstruction:
          'You transcribe scanned course documents. Keep course codes and topic names exact.',
        prompt: 'Transcribe every course code, title and topic you can read in these pages.',
        images,
      });
      workingText = `${workingText}\n${transcription.text}`.trim();
      usedPageImages = images.length;
      recordInference(transcription.inferenceSource, 180_000 * images.length);
      logStage('transcribe:done', { source: transcription.inferenceSource });
    } catch (error) {
      logStage('transcribe:failed');
      if (!workingText) {
        throw new Error(
          'Scanned pages need the on-device model to transcribe privately. Prepare the model or paste the curriculum text.'
        );
      }
      console.info('Skipping scanned pages because on-device transcription is unavailable.', error);
    }
  }

  if (!workingText) {
    throw new Error('No readable text found. Paste the curriculum text or add a page image.');
  }

  logStage('private-pass:start', { textChars: workingText.length });
  let privatePass: PrivatePassResult;
  try {
    privatePass = await runPrivatePass(workingText);
    recordInference(privatePass.inferenceSource, 1_200);
    logStage('private-pass:done', {
      source: privatePass.inferenceSource,
      fallback: privatePass.fallback,
    });
  } catch {
    logStage('private-pass:regex-fallback');
    const masked = maskObviousIdentifiers(workingText);
    privatePass = {
      safeText: masked.masked,
      keptLocal: masked.total,
      regexCounts: masked.counts,
      contextualRedactions: 0,
      inferenceSource: 'unknown',
      fallback: true,
    };
  }

  const safeText = privatePass.safeText.slice(0, MAX_EXTRACTION_TEXT_CHARS);
  const chunks = chunkExtractionText(safeText);
  logStage('cloud-extract:start', {
    textChars: safeText.length,
    chunks: chunks.length,
    truncated: privatePass.safeText.length > MAX_EXTRACTION_TEXT_CHARS,
  });

  const byCode = new Map<string, ExtractedCourse>();
  let source: CurriculumResult['source'] = 'unknown';
  let failedChunks = 0;

  for (const [index, chunk] of chunks.entries()) {
    logStage('cloud-extract:chunk-start', {
      chunk: index + 1,
      of: chunks.length,
      chars: chunk.length,
    });

    try {
      const result = await generateWithFirebaseAI({
        mode: 'balanced',
        systemInstruction:
          'You extract university course structures from prospectuses. Use only information in the provided text. Never invent course codes. Return every course you can find, even if the list is long. Do not summarise, sample, or cap the list.',
        prompt: `Extract every course from this curriculum text. For each, return code, title, units, outline and topics.\n\n${chunk}`,
        responseJsonSchema: COURSE_EXTRACTION_SCHEMA,
        maxOutputTokens: 32_768,
      });

      logStage('cloud-extract:chunk-done', {
        chunk: index + 1,
        source: result.inferenceSource,
        chars: result.text.length,
      });
      if (source === 'unknown' || result.inferenceSource === 'in_cloud') {
        source = result.inferenceSource;
      }

      for (const course of normaliseCourses(result.json)) {
        const key = course.code.toUpperCase();
        const existing = byCode.get(key);
        if (!existing) {
          byCode.set(key, course);
          continue;
        }
        existing.topics = [...new Set([...existing.topics, ...course.topics])].slice(0, 20);
        if (!existing.outline && course.outline) existing.outline = course.outline;
        if (!existing.units && course.units) existing.units = course.units;
      }
    } catch (error) {
      failedChunks += 1;
      logStage('cloud-extract:chunk-failed', { chunk: index + 1 });
      console.warn('[hybrid:curriculum] chunk failed', error);
    }
  }

  const courses = [...byCode.values()].slice(0, MAX_COURSES);
  logStage('cloud-extract:done', {
    courses: courses.length,
    chunks: chunks.length,
    failedChunks,
    source,
  });
  logStage('normalise:done', { courses: courses.length });

  if (courses.length === 0) {
    throw new Error('No courses were found. Add more of the prospectus text and try again.');
  }

  recordInference(source, 3_200 * courses.length);

  return {
    courses,
    privatePass,
    source,
    pageCount: input.pageCount ?? 0,
    usedPageImages,
  };
}
