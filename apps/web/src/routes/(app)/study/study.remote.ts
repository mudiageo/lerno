import { command, query, getRequestEvent } from '$app/server';
import { db } from '@lerno/db';
import { posts, users, userCourses, topicMastery, xpEvents } from '@lerno/db/schema';
import { eq, and, desc, sql, lte, isNull, or } from '@lerno/db/drizzle';
import * as v from 'valibot';

export const getStudyDeck = query(
  v.object({ courseId: v.optional(v.string()) }),
  async ({ courseId }) => {
    const event = getRequestEvent();
    const userId = event.locals?.user?.id;
    if (!userId) throw new Error('Not authenticated');

    const now = new Date();
    const dueTopics = await (db as any)
      .select({ topic: topicMastery.topic, courseId: topicMastery.courseId })
      .from(topicMastery)
      .where(
        and(
          eq(topicMastery.userId as any, userId),
          courseId ? eq(topicMastery.courseId as any, courseId) : undefined,
          or(lte(topicMastery.fsrsDue as any, now), isNull(topicMastery.fsrsDue as any))
        )
      )
      .limit(30);

    const flashcards = await (db as any)
      .select({
        id: posts.id,
        postType: posts.postType,
        content: posts.content,
        topicTags: posts.topicTags,
        courseId: posts.courseId,
        createdAt: posts.createdAt,
        authorName: users.displayName,
        authorUsername: users.username,
      })
      .from(posts)
      .leftJoin(users, eq(posts.authorId as any, users.id as any))
      .where(
        and(
          eq(posts.postType as any, 'flashcard'),
          or(eq(posts.isVisible as any, true), eq(posts.authorId as any, userId)),
          courseId ? eq(posts.courseId as any, courseId) : undefined
        )
      )
      .orderBy(sql`RANDOM()`)
      .limit(20);

    return flashcards.map((c: any) => ({
      ...c,
      createdAt: c.createdAt?.toISOString() ?? new Date().toISOString(),
    }));
  }
);

export const getQuizSession = query(
  v.object({ courseId: v.optional(v.string()), courseCode: v.optional(v.string()) }),
  async ({ courseId, courseCode }) => {
    const event = getRequestEvent();
    const userId = event.locals?.user?.id;
    if (!userId) throw new Error('Not authenticated');

    let resolvedCourseId = courseId;
    if (!resolvedCourseId && courseCode) {
      const [course] = await (db as any)
        .select({ id: userCourses.id })
        .from(userCourses)
        .where(
          and(
            eq(userCourses.userId as any, userId),
            eq(userCourses.code as any, courseCode.trim().toUpperCase())
          )
        )
        .limit(1);
      resolvedCourseId = course?.id;
    }

    const quizPosts = await (db as any)
      .select({
        id: posts.id,
        content: posts.content,
        topicTags: posts.topicTags,
        courseCode: userCourses.code,
        createdAt: posts.createdAt,
        authorName: users.displayName,
      })
      .from(posts)
      .leftJoin(users, eq(posts.authorId as any, users.id as any))
      .leftJoin(userCourses, eq(posts.courseId as any, userCourses.id as any))
      .where(
        and(
          eq(posts.postType as any, 'quiz'),
          or(eq(posts.isVisible as any, true), eq(posts.authorId as any, userId)),
          resolvedCourseId ? eq(posts.courseId as any, resolvedCourseId) : undefined
        )
      )
      .orderBy(sql`RANDOM()`)
      .limit(10);

    return quizPosts.map((q: any) => ({
      ...q,
      createdAt: q.createdAt?.toISOString() ?? new Date().toISOString(),
    }));
  }
);

export const recordStudySession = command(
  v.object({
    kind: v.picklist(['flashcard', 'quiz', 'mock_exam']),
    courseId: v.optional(v.string()),
    courseCode: v.optional(v.string()),
    score: v.number(),
    total: v.number(),
  }),
  async ({ kind, courseId, courseCode, score, total }) => {
    const event = getRequestEvent();
    const userId = event.locals?.user?.id;
    if (!userId) throw new Error('Not authenticated');

    let resolvedCourseId = courseId ?? null;
    if (!resolvedCourseId && courseCode) {
      const [course] = await (db as any)
        .select({ id: userCourses.id })
        .from(userCourses)
        .where(
          and(
            eq(userCourses.userId as any, userId),
            eq(userCourses.code as any, courseCode.trim().toUpperCase())
          )
        )
        .limit(1);
      resolvedCourseId = course?.id ?? null;
    }

    const safeTotal = Math.max(Math.trunc(total), 1);
    const safeScore = Math.min(Math.max(Math.trunc(score), 0), safeTotal);
    const xpMultiplier = kind === 'mock_exam' ? 15 : kind === 'quiz' ? 10 : 5;
    const xpAwarded = Math.max(safeScore * xpMultiplier, 10);

    await (db as any).insert(xpEvents).values({
      userId,
      courseId: resolvedCourseId,
      eventType: `study_${kind}`,
      xpAwarded,
      metadata: { score: safeScore, total: safeTotal },
    });

    if (resolvedCourseId) {
      const pct = Math.round((safeScore / safeTotal) * 100);
      const nextHours = pct >= 70 ? 24 : 4;
      const nextDue = new Date(Date.now() + nextHours * 3600_000);

      await (db as any)
        .insert(topicMastery)
        .values({
          userId,
          courseId: resolvedCourseId,
          topic: 'General',
          score: pct,
          attempts: safeTotal,
          correct: safeScore,
          fsrsReps: 1,
          fsrsDue: nextDue,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [topicMastery.userId, topicMastery.courseId, topicMastery.topic],
          set: {
            attempts: sql`COALESCE(${topicMastery.attempts}, 0) + ${safeTotal}`,
            correct: sql`COALESCE(${topicMastery.correct}, 0) + ${safeScore}`,
            score: sql`ROUND((COALESCE(${topicMastery.score}, 50) + ${pct}) / 2.0)`,
            fsrsReps: sql`COALESCE(${topicMastery.fsrsReps}, 0) + 1`,
            fsrsDue: nextDue,
            updatedAt: new Date(),
          },
        });
    }

    return { xpAwarded };
  }
);

export const getStudyHistory = query(
  v.object({
    courseCode: v.optional(v.string()),
    limit: v.optional(v.number()),
  }),
  async ({ courseCode, limit }) => {
    const event = getRequestEvent();
    const userId = event.locals?.user?.id;
    if (!userId) throw new Error('Not authenticated');

    const take = Math.min(Math.max(Math.trunc(limit ?? 20), 1), 50);
    let resolvedCourseId: string | undefined;
    if (courseCode) {
      const [course] = await (db as any)
        .select({ id: userCourses.id })
        .from(userCourses)
        .where(
          and(
            eq(userCourses.userId as any, userId),
            eq(userCourses.code as any, courseCode.trim().toUpperCase())
          )
        )
        .limit(1);
      resolvedCourseId = course?.id;
      if (!resolvedCourseId) return [];
    }

    const rows = await (db as any)
      .select({
        id: xpEvents.id,
        eventType: xpEvents.eventType,
        xpAwarded: xpEvents.xpAwarded,
        metadata: xpEvents.metadata,
        createdAt: xpEvents.createdAt,
        courseCode: userCourses.code,
        courseTitle: userCourses.title,
      })
      .from(xpEvents)
      .leftJoin(userCourses, eq(xpEvents.courseId as any, userCourses.id as any))
      .where(
        and(
          eq(xpEvents.userId as any, userId),
          sql`${xpEvents.eventType} in ('study_mock_exam', 'study_quiz', 'study_flashcard')`,
          resolvedCourseId ? eq(xpEvents.courseId as any, resolvedCourseId) : undefined
        )
      )
      .orderBy(desc(xpEvents.createdAt))
      .limit(take);

    return rows.map((r: any) => {
      const meta = (r.metadata ?? {}) as { score?: number; total?: number };
      const score = typeof meta.score === 'number' ? meta.score : 0;
      const total = typeof meta.total === 'number' && meta.total > 0 ? meta.total : 1;
      return {
        id: r.id,
        kind: r.eventType.replace('study_', '') as 'mock_exam' | 'quiz' | 'flashcard',
        score,
        total,
        pct: Math.round((score / total) * 100),
        xpAwarded: r.xpAwarded,
        courseCode: r.courseCode ?? null,
        courseTitle: r.courseTitle ?? null,
        createdAt: r.createdAt?.toISOString() ?? new Date().toISOString(),
      };
    });
  }
);
