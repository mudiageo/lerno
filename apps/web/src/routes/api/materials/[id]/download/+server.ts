import { error, type RequestHandler } from '@sveltejs/kit';
import { db } from '@lerno/db';
import { courseMaterials } from '@lerno/db/schema';
import { and, eq } from '@lerno/db/drizzle';
import { storage } from '@lerno/storage';

const MIME_BY_TYPE: Record<string, string> = {
  pdf: 'application/pdf',
  image: 'image/png',
  video: 'video/mp4',
  audio: 'audio/mpeg',
  slide: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  note: 'text/plain; charset=utf-8',
};

export const GET: RequestHandler = async ({ params, locals }) => {
  const userId = locals.user?.id;
  if (!userId) throw error(401, 'Not authenticated');

  const materialId = params.id;
  if (!materialId) throw error(400, 'Missing material id');

  const [material] = await db
    .select()
    .from(courseMaterials)
    .where(and(eq(courseMaterials.id, materialId), eq(courseMaterials.userId, userId)))
    .limit(1);

  if (!material) throw error(404, 'Material not found');

  if (material.url) {
    return Response.redirect(material.url, 302);
  }

  if (!material.storageKey) {
    throw error(404, 'Material file not found');
  }

  const buffer = await storage.download(material.storageKey);
  const filename = material.storageKey.split('/').pop() || `${material.title}.bin`;
  const ext = filename.split('.').pop()?.toLowerCase();
  const contentType =
    ext === 'pdf'
      ? 'application/pdf'
      : ext === 'txt' || ext === 'md'
        ? 'text/plain; charset=utf-8'
        : ext === 'jpg' || ext === 'jpeg'
          ? 'image/jpeg'
          : ext === 'png'
            ? 'image/png'
            : ext === 'webp'
              ? 'image/webp'
              : MIME_BY_TYPE[material.type] ?? 'application/octet-stream';

  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="${filename.replace(/"/g, '')}"`,
      'Cache-Control': 'private, max-age=300',
    },
  });
};
