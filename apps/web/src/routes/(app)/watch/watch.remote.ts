import { query, command, form, getRequestEvent } from '$app/server';
import { db } from '@lerno/db';
import { posts, users, userCourses, youtubeCache } from '@lerno/db/schema';
import { eq, desc, and } from '@lerno/db/drizzle';
import * as v from 'valibot';
import { storage } from '@lerno/storage';
import { redirect } from '@sveltejs/kit';

export const getVideos = query(v.object({}), async () => {
  const event = getRequestEvent();
  const userId = event.locals?.user?.id;
  if (!userId) throw new Error('Not authenticated');

  const rows = await (db as any)
    .select({
      id: posts.id,
      postType: posts.postType,
      content: posts.content,
      likeCount: posts.likeCount,
      viewCount: posts.viewCount,
      createdAt: posts.createdAt,
      authorName: users.displayName,
      authorUsername: users.username,
      authorImage: users.avatarUrl,
      courseCode: userCourses.code,
    })
    .from(posts)
    .leftJoin(users, eq(posts.authorId as any, users.id as any))
    .leftJoin(userCourses, eq(posts.courseId as any, userCourses.id as any))
    .where(and(eq(posts.postType as any, 'video'), eq(posts.isVisible as any, true)))
    .orderBy(desc(posts.createdAt as any))
    .limit(20);

  return rows.map((r: any) => ({
    ...r,
    createdAt: r.createdAt?.toISOString() ?? new Date().toISOString(),
  }));
});

export const getShorts = query(v.object({}), async () => {
  const event = getRequestEvent();
  const userId = event.locals?.user?.id;
  if (!userId) throw new Error('Not authenticated');

  const rows = await (db as any)
    .select({
      id: posts.id,
      postType: posts.postType,
      content: posts.content,
      likeCount: posts.likeCount,
      viewCount: posts.viewCount,
      createdAt: posts.createdAt,
      authorName: users.displayName,
      authorUsername: users.username,
      authorImage: users.avatarUrl,
      courseCode: userCourses.code,
    })
    .from(posts)
    .leftJoin(users, eq(posts.authorId as any, users.id as any))
    .leftJoin(userCourses, eq(posts.courseId as any, userCourses.id as any))
    .where(and(eq(posts.postType as any, 'short'), eq(posts.isVisible as any, true)))
    .orderBy(desc(posts.createdAt as any))
    .limit(20);

  return rows.map((r: any) => ({
    ...r,
    createdAt: r.createdAt?.toISOString() ?? new Date().toISOString(),
  }));
});

export const uploadVideo = form(
  v.object({
    postType: v.union([v.literal('video'), v.literal('short')]),
    title: v.string(),
    description: v.optional(v.string()),
    videoUrl: v.optional(v.string()),
    mediaContent: v.optional(v.file()), // Accepts the multipart File object
    courseId: v.optional(v.string()),
  }),
  async ({ postType, title, description, videoUrl, mediaContent, courseId }) => {
    const event = getRequestEvent();
    const userId = event.locals?.user?.id;
    if (!userId) throw new Error('Not authenticated');

    let finalUrl = videoUrl;

    // Handle Native File Upload
    if (mediaContent && mediaContent instanceof Blob && mediaContent.size > 0) {
      const buffer = Buffer.from(await mediaContent.arrayBuffer());
      const format = mediaContent.type || 'video/mp4';
      const key = `videos/${crypto.randomUUID()}.${format.split('/')[1] || 'mp4'}`;
      finalUrl = await storage.upload(key, buffer, format);
    }

    if (!finalUrl) {
      throw new Error('You must provide either a URL or upload a video file.');
    }

    const [post] = await (db as any)
      .insert(posts)
      .values({
        authorId: userId,
        courseId: courseId ?? null,
        postType,
        isVisible: true,
        content: {
          title,
          body: description ?? '',
          videoUrl: finalUrl,
          thumbnailUrl: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80',
        },
      })
      .returning({ id: posts.id });

    // The remote form function runs as an action, so we must redirect manually
    if (postType === 'short') {
      redirect(303, '/watch/shorts');
    } else {
      redirect(303, '/watch');
    }
  }
);

export const fetchYouTubeForCourses = command(
  v.object({ courseCode: v.optional(v.string()) }),
  async ({ courseCode }) => {
    const event = getRequestEvent();
    const userId = event.locals?.user?.id;
    if (!userId) throw new Error('Not authenticated');

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      throw new Error('YOUTUBE_API_KEY is not configured in the environment.');
    }

    const targetCourses = courseCode
      ? await db
          .select({ id: userCourses.id, code: userCourses.code, title: userCourses.title })
          .from(userCourses)
          .where(
            and(
              eq(userCourses.userId, userId),
              eq(userCourses.code, courseCode.trim().toUpperCase())
            )
          )
          .limit(1)
      : await db
          .select({ id: userCourses.id, code: userCourses.code, title: userCourses.title })
          .from(userCourses)
          .where(and(eq(userCourses.userId, userId), eq(userCourses.active, true)))
          .limit(3);

    if (targetCourses.length === 0) {
      throw new Error('No enrolled courses found to fetch videos for.');
    }

    let added = 0;
    for (const course of targetCourses) {
      const q = `${course.code} ${course.title ?? ''} lecture tutorial`.trim();
      const url = new URL('https://www.googleapis.com/youtube/v3/search');
      url.searchParams.set('part', 'snippet');
      url.searchParams.set('q', q);
      url.searchParams.set('type', 'video');
      url.searchParams.set('videoEmbeddable', 'true');
      url.searchParams.set('maxResults', '6');
      url.searchParams.set('key', apiKey);

      const res = await fetch(url);
      if (!res.ok) continue;
      const data = (await res.json()) as { items?: any[] };
      const results = (data.items ?? [])
        .filter((item) => item?.id?.videoId)
        .map((item) => ({
          videoId: String(item.id.videoId),
          title: String(item.snippet?.title ?? ''),
          description: String(item.snippet?.description ?? ''),
          thumbnailUrl:
            item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url || '',
          channelTitle: String(item.snippet?.channelTitle ?? ''),
          publishedAt: String(item.snippet?.publishedAt ?? new Date().toISOString()),
        }));

      if (results.length === 0) continue;

      const cacheKey = `yt:${course.code}:${new Date().toISOString().slice(0, 10)}`;
      await db
        .insert(youtubeCache)
        .values({ cacheKey, results })
        .onConflictDoUpdate({
          target: youtubeCache.cacheKey,
          set: { results, createdAt: new Date() },
        });

      for (const vid of results.slice(0, 4)) {
        await (db as any).insert(posts).values({
          authorId: userId,
          courseId: course.id,
          postType: 'video',
          isVisible: true,
          aiGenerated: false,
          content: {
            title: vid.title,
            body: vid.description.slice(0, 300),
            videoId: vid.videoId,
            videoUrl: `https://www.youtube.com/watch?v=${vid.videoId}`,
            thumbnailUrl: vid.thumbnailUrl,
            channelName: vid.channelTitle,
          },
        });
        added += 1;
      }
    }

    await getVideos({}).refresh();
    return { added };
  }
);
