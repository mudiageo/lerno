import { command, getRequestEvent, query } from '$app/server';
import { db } from '@lerno/db';
import { posts, userCourses } from '@lerno/db/schema';
import { and, asc, desc, eq, or, sql } from '@lerno/db/drizzle';
import * as v from 'valibot';

const RevisionCardSchema = v.object({
  front: v.string(),
  back: v.string(),
  hint: v.optional(v.string()),
  topicTags: v.optional(v.array(v.string())),
});

function requireUserId(): string {
  const userId = getRequestEvent().locals?.user?.id;
  if (!userId) throw new Error('Sign in required.');
  return userId;
}

async function findCourseId(userId: string, courseCode: string): Promise<string | null> {
  const code = courseCode.trim().toUpperCase();
  if (!code) return null;
  const [course] = await (db as any)
    .select({ id: userCourses.id })
    .from(userCourses)
    .where(and(eq(userCourses.userId as any, userId), eq(userCourses.code as any, code)))
    .limit(1);
  return course?.id ?? null;
}

/** Lightweight course list for AI tool pickers; avoids the dashboard's N+1 stats. */
export const listCourseOptions = query(v.object({}), async () => {
  const userId = requireUserId();
  const rows = await (db as any)
    .select({ code: userCourses.code, title: userCourses.title })
    .from(userCourses)
    .where(and(eq(userCourses.userId as any, userId), eq(userCourses.active as any, true)))
    .orderBy(asc(userCourses.code));

  return rows.map((row: { code: string; title: string }) => ({
    code: row.code,
    title: row.title,
  }));
});

const RevisionPackSchema = v.object({
  id: v.string(),
  courseCode: v.string(),
  topic: v.string(),
  cards: v.array(RevisionCardSchema),
  source: v.optional(v.string()),
});

const SyncRevisionPacksSchema = v.object({
  visibility: v.picklist(['private', 'shared']),
  packs: v.array(RevisionPackSchema),
});

/**
 * Queued packs are reviewed and saved explicitly. Private is the default:
 * cards stay attached to the account but hidden from shared study surfaces until
 * the user deliberately chooses to share them.
 */
export const syncRevisionPacks = command(SyncRevisionPacksSchema, async ({ visibility, packs }) => {
  const userId = requireUserId();

  let synced = 0;
  for (const pack of packs) {
    const courseId = await findCourseId(userId, pack.courseCode);
    const source = pack.source || 'unknown';

    for (const card of pack.cards) {
      if (!card.front.trim() || !card.back.trim()) continue;
      await (db as any).insert(posts).values({
        authorId: userId,
        courseId,
        postType: 'flashcard',
        content: {
          kind: 'revision-pack',
          body: `${pack.courseCode.trim().toUpperCase()} · ${pack.topic.trim() || 'Revision pack'}`,
          cards: pack.cards.slice(0, 20),
          front: card.front.trim().slice(0, 500),
          back: card.back.trim().slice(0, 1_000),
          hint: card.hint?.trim().slice(0, 200) || undefined,
          source,
          visibility,
        },
        topicTags: [pack.topic.trim().slice(0, 60)],
        aiGenerated: true,
        isVisible: visibility === 'shared',
      });
      synced += 1;
    }
  }

  return { synced };
});

const SemesterSchema = v.optional(
  v.picklist(['first', 'second', 'summer', 'trimester_1', 'trimester_2', 'trimester_3'])
);

const ExtractedCourseSchema = v.object({
  code: v.pipe(v.string(), v.minLength(2), v.maxLength(20)),
  title: v.pipe(v.string(), v.minLength(2)),
  units: v.optional(v.number()),
  outline: v.optional(v.string()),
  topics: v.array(v.string()),
  semester: SemesterSchema,
});

/** Shared by onboarding and settings after the user approves the preview. */
export const saveCurriculumCourses = command(
  v.object({ courses: v.array(ExtractedCourseSchema) }),
  async ({ courses }) => {
    const userId = requireUserId();

    const existing = await (db as any)
      .select({ code: userCourses.code })
      .from(userCourses)
      .where(eq(userCourses.userId as any, userId));
    const existingCodes = new Set<string>(existing.map((row: { code: string }) => row.code));

    const rows = courses
      .map((course) => ({
        userId,
        code: course.code.trim().toUpperCase(),
        title: course.title.trim(),
        description: course.outline?.trim() || null,
        creditUnits: course.units ?? null,
        semester: course.semester ?? 'first',
        active: true,
      }))
      .filter((row, index, all) => {
        const first = all.findIndex((candidate) => candidate.code === row.code) === index;
        return first && !existingCodes.has(row.code);
      });

    if (rows.length > 0) {
      await (db as any).insert(userCourses).values(rows);
    }

    return {
      saved: rows.length,
      skipped: courses.length - rows.length,
    };
  }
);

const TutorExchangeSchema = v.object({
  question: v.pipe(v.string(), v.maxLength(2_000)),
  courseCode: v.string(),
  topic: v.string(),
  instant: v.pipe(v.string(), v.maxLength(8_000)),
  enhanced: v.pipe(v.string(), v.maxLength(8_000)),
  instantSource: v.string(),
  enhancedSource: v.string(),
});

const MarkingResultSchema = v.object({
  courseCode: v.string(),
  extractedQuestion: v.pipe(v.string(), v.maxLength(2_000)),
  extractedAnswer: v.pipe(v.string(), v.maxLength(2_000)),
  verdict: v.pipe(v.string(), v.maxLength(500)),
  feedback: v.pipe(v.string(), v.maxLength(8_000)),
  score: v.optional(v.number()),
  source: v.string(),
  escalatedToCloud: v.boolean(),
});

/** Signed-in tutoring sessions become private study-history posts. */
export const saveTutorExchange = command(TutorExchangeSchema, async (input) => {
  const userId = requireUserId();
  const courseId = await findCourseId(userId, input.courseCode);

  await (db as any).insert(posts).values({
    authorId: userId,
    courseId,
    postType: 'text',
    content: {
      kind: 'tutor-exchange',
      body: input.enhanced.slice(0, 2_000),
      question: input.question,
      instant: input.instant,
      instantSource: input.instantSource,
      enhancedSource: input.enhancedSource,
      source: input.enhancedSource,
      visibility: 'private',
    },
    topicTags: [input.topic.trim().slice(0, 60) || 'Tutoring'],
    aiGenerated: true,
    isVisible: false,
  });

  return { saved: true };
});

/** Snap-and-Mark results are attached to the user's course without the image. */
export const saveMarkingResult = command(MarkingResultSchema, async (input) => {
  const userId = requireUserId();
  const courseId = await findCourseId(userId, input.courseCode);

  await (db as any).insert(posts).values({
    authorId: userId,
    courseId,
    postType: 'text',
    content: {
      kind: 'snap-and-mark',
      body: `${input.verdict}\n\n${input.feedback}`.slice(0, 2_000),
      question: input.extractedQuestion,
      answer: input.extractedAnswer,
      ...(input.score !== undefined ? { score: input.score } : {}),
      source: input.source,
      escalatedToCloud: input.escalatedToCloud,
      visibility: 'private',
    },
    topicTags: ['Snap-and-Mark'],
    aiGenerated: true,
    isVisible: false,
  });

  return { saved: true };
});

const HistoryKindSchema = v.picklist(['all', 'tutor-exchange', 'snap-and-mark', 'revision-pack']);

/**
 * Saved AI results are author-scoped here. Tutor/mark posts stay hidden from
 * the feed; revision packs are included in either visibility so the history can
 * show what was kept private and what was deliberately shared.
 */
export const getPrivateStudyHistory = query(
  v.object({
    limit: v.optional(v.number()),
    kind: v.optional(HistoryKindSchema),
    courseCode: v.optional(v.string()),
  }),
  async ({ limit, kind = 'all', courseCode }) => {
    const userId = requireUserId();
    const take = Math.min(Math.max(Math.trunc(limit ?? 30), 1), 50);
    const code = courseCode?.trim().toUpperCase() ?? '';

    const conditions = [
      eq(posts.authorId as any, userId),
      sql`${posts.content}->>'kind' in ('tutor-exchange', 'snap-and-mark', 'revision-pack')`,
      or(eq(posts.isVisible as any, false), sql`${posts.content}->>'kind' = 'revision-pack'`),
    ];
    if (kind !== 'all') {
      conditions.push(sql`${posts.content}->>'kind' = ${kind}`);
    }
    if (code) {
      conditions.push(eq(userCourses.code as any, code));
    }

    const rows = await (db as any)
      .select({
        id: posts.id,
        content: posts.content,
        topicTags: posts.topicTags,
        createdAt: posts.createdAt,
        courseCode: userCourses.code,
      })
      .from(posts)
      .leftJoin(userCourses, eq(posts.courseId as any, userCourses.id as any))
      .where(and(...conditions))
      .orderBy(desc(posts.createdAt))
      .limit(take);

    return rows.map((row: any) => {
      const content = row.content ?? {};
      const storedKind = content.kind;
      const resolvedKind =
        storedKind === 'snap-and-mark' || storedKind === 'revision-pack'
          ? storedKind
          : 'tutor-exchange';
      const source =
        typeof content.source === 'string'
          ? content.source
          : typeof content.enhancedSource === 'string'
            ? content.enhancedSource
            : typeof content.instantSource === 'string'
              ? content.instantSource
              : '';

      return {
        id: row.id,
        kind: resolvedKind,
        question: String(content.question ?? ''),
        body: String(content.body ?? ''),
        source,
        visibility: typeof content.visibility === 'string' ? content.visibility : 'private',
        cardCount: Array.isArray(content.cards) ? content.cards.length : undefined,
        escalatedToCloud: content.escalatedToCloud === true,
        courseCode: row.courseCode ?? '',
        topic: Array.isArray(row.topicTags) ? String(row.topicTags[0] ?? '') : '',
        createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
      };
    });
  }
);

const GeneratedQuizSchema = v.object({
  question: v.pipe(v.string(), v.minLength(3)),
  options: v.pipe(v.array(v.string()), v.minLength(2)),
  correctIndex: v.number(),
  explanation: v.optional(v.string()),
  difficulty: v.optional(v.picklist(['easy', 'medium', 'hard'])),
  topicTags: v.optional(v.array(v.string())),
});

export const saveGeneratedQuizzes = command(
  v.object({
    courseCode: v.string(),
    topic: v.string(),
    visibility: v.picklist(['private', 'shared']),
    kind: v.optional(v.picklist(['quiz', 'mock-exam'])),
    source: v.optional(v.string()),
    questions: v.array(GeneratedQuizSchema),
  }),
  async ({ courseCode, topic, visibility, kind = 'quiz', source = 'unknown', questions }) => {
    const userId = requireUserId();
    const courseId = await findCourseId(userId, courseCode);
    const optionIds = ['a', 'b', 'c', 'd', 'e', 'f'];

    let saved = 0;
    for (const q of questions) {
      const cleanOptions = q.options
        .map((opt, idx) => ({
          id: optionIds[idx] ?? String(idx + 1),
          text: opt.trim(),
        }))
        .filter((opt) => opt.text.length > 0);
      if (!q.question.trim() || cleanOptions.length < 2) continue;

      const safeIdx = Math.min(Math.max(Math.trunc(q.correctIndex), 0), cleanOptions.length - 1);
      const correctOptionId = cleanOptions[safeIdx].id;

      await (db as any).insert(posts).values({
        authorId: userId,
        courseId,
        postType: 'quiz',
        content: {
          kind,
          question: q.question.trim().slice(0, 600),
          options: cleanOptions,
          correctOptionId,
          explanation: q.explanation?.trim().slice(0, 1_000) || '',
          difficulty: q.difficulty ?? 'medium',
          source,
          visibility,
        },
        topicTags: q.topicTags?.length ? q.topicTags.slice(0, 5) : [topic.trim().slice(0, 60)],
        aiGenerated: true,
        isVisible: visibility === 'shared',
      });
      saved += 1;
    }

    return { saved };
  }
);
