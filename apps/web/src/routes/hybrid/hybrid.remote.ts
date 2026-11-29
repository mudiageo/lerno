import { command, getRequestEvent, query } from '$app/server';
import { db } from '@lerno/db';
import { posts, userCourses } from '@lerno/db/schema';
import { and, asc, desc, eq, sql } from '@lerno/db/drizzle';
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
});

/**
 * Queued offline packs sync into the existing study deck only after reconnect.
 * The client removes them from the local queue on success.
 */
export const syncRevisionPacks = command(v.array(RevisionPackSchema), async (packs) => {
  const userId = requireUserId();

  let synced = 0;
  for (const pack of packs) {
    const courseId = await findCourseId(userId, pack.courseCode);

    for (const card of pack.cards) {
      if (!card.front.trim() || !card.back.trim()) continue;
      await (db as any).insert(posts).values({
        authorId: userId,
        courseId,
        postType: 'flashcard',
        content: {
          front: card.front.trim().slice(0, 500),
          back: card.back.trim().slice(0, 1_000),
          hint: card.hint?.trim().slice(0, 200) || undefined,
        },
        topicTags: [pack.topic.trim().slice(0, 60)],
        aiGenerated: true,
        isVisible: true,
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
    },
    topicTags: ['Snap-and-Mark'],
    aiGenerated: true,
    isVisible: false,
  });

  return { saved: true };
});

/**
 * Private tutor/mark results are stored as hidden text posts. This read path is
 * author-scoped so the app can show a useful history without exposing them to
 * the global feed.
 */
export const getPrivateStudyHistory = query(
  v.object({ limit: v.optional(v.number()) }),
  async ({ limit }) => {
    const userId = requireUserId();
    const take = Math.min(Math.max(Math.trunc(limit ?? 30), 1), 50);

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
      .where(
        and(
          eq(posts.authorId as any, userId),
          eq(posts.isVisible as any, false),
          sql`${posts.content}->>'kind' in ('tutor-exchange', 'snap-and-mark')`
        )
      )
      .orderBy(desc(posts.createdAt))
      .limit(take);

    return rows.map((row: any) => ({
      id: row.id,
      kind: row.content?.kind === 'snap-and-mark' ? 'snap-and-mark' : 'tutor-exchange',
      question: String(row.content?.question ?? ''),
      body: String(row.content?.body ?? ''),
      source: typeof row.content?.source === 'string' ? row.content.source : '',
      escalatedToCloud: row.content?.escalatedToCloud === true,
      courseCode: row.courseCode ?? '',
      topic: Array.isArray(row.topicTags) ? String(row.topicTags[0] ?? '') : '',
      createdAt: row.createdAt?.toISOString?.() ?? new Date().toISOString(),
    }));
  }
);
