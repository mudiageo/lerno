/**
 * Opt-in demo seed for #BuildHybridAI 2026 judges.
 *
 * Creates one public demo account with a few courses and sample saved AI
 * results, so judges can sign in and immediately see the integrated AI Tools
 * hub, private history filters and reviewed saves. All sample posts are
 * author-scoped; only the deliberately "shared" revision pack is visible to
 * shared study surfaces.
 *
 * Dry run by default. To write locally, pass --confirm; to write to the
 * deployed Neon database, add --prod (uses PROD_DATABASE_URL from apps/web/.env):
 *   vpx packages/auth/src/seed/judges.ts --confirm --prod
 *
 * The credential below is intentionally public and is not a secret. Do not put
 * real user data, private keys, App Check debug tokens or .env contents here.
 */

import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from 'better-auth/crypto';
import { accounts, db, posts, userCourses, users } from '@lerno/db';
import { and, eq, sql } from '@lerno/db/drizzle';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../../..');
config({ path: path.join(repoRoot, 'apps/web/.env') });
config({ path: path.join(repoRoot, 'apps/web/.env.local') });

const DEMO = {
  email: 'judge@lerno.app',
  password: 'HybridJudge2026!',
  username: 'hybrid_judge',
  displayName: 'Hybrid AI Judge',
  bio: 'Public demo account for #BuildHybridAI 2026 judges.',
} as const;

const COURSES = [
  { code: 'CPE375', title: 'Software Engineering II', semester: 'first', year: 300 },
  { code: 'MTH111', title: 'Algebra and Trigonometry', semester: 'first', year: 100 },
  { code: 'CPE301', title: 'Database Systems', semester: 'second', year: 300 },
] as const;

const confirm = process.argv.includes('--confirm');

// Local .env keeps DATABASE_URL on localhost and the deployed Neon URL in
// PROD_DATABASE_URL. Opt into the latter explicitly so this script cannot
// accidentally write to production.
if (process.argv.includes('--prod')) {
  if (!process.env.PROD_DATABASE_URL) {
    throw new Error('PROD_DATABASE_URL is not set. Load apps/web/.env before using --prod.');
  }
  process.env.DATABASE_URL = process.env.PROD_DATABASE_URL;
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Load apps/web/.env before running this seed.');
}

type CourseRow = { id: string; code: string };

async function main() {
  const passwordHash = await hashPassword(DEMO.password);

  let userId: string;
  const existingUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, DEMO.email))
    .limit(1);

  if (existingUsers.length > 0) {
    userId = existingUsers[0].id;
    console.log(`Found existing demo user ${DEMO.email} (${userId}).`);
    if (confirm) {
      await db
        .update(users)
        .set({ displayName: DEMO.displayName, bio: DEMO.bio, emailVerified: true })
        .where(eq(users.id, userId));
    }
  } else if (confirm) {
    const inserted = await db
      .insert(users)
      .values({
        email: DEMO.email,
        username: DEMO.username,
        displayName: DEMO.displayName,
        bio: DEMO.bio,
        emailVerified: true,
        plan: 'free',
        aiEnabled: true,
      })
      .returning({ id: users.id });
    userId = inserted[0].id;
    console.log(`Created demo user ${DEMO.email} (${userId}).`);
  } else {
    userId = '(would be created)';
    console.log(`Would create demo user ${DEMO.email}.`);
  }

  const credential = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.userId, userId as string), eq(accounts.providerId, 'credential')))
    .limit(1)
    .catch(() => [] as Array<{ id: string }>);

  if (confirm && userId !== '(would be created)') {
    if (credential.length > 0) {
      await db
        .update(accounts)
        .set({ password: passwordHash })
        .where(eq(accounts.id, credential[0].id));
      console.log('Reset the demo password.');
    } else {
      await db.insert(accounts).values({
        id: randomUUID(),
        userId,
        accountId: userId,
        providerId: 'credential',
        password: passwordHash,
      });
      console.log('Added credential sign-in for the demo account.');
    }
  } else {
    console.log('Would add credential sign-in for the demo account.');
  }

  const courseRows: CourseRow[] = [];
  for (const course of COURSES) {
    if (confirm && userId !== '(would be created)') {
      const found = await db
        .select({ id: userCourses.id, code: userCourses.code })
        .from(userCourses)
        .where(and(eq(userCourses.userId, userId), eq(userCourses.code, course.code)))
        .limit(1);
      if (found.length === 0) {
        await db.insert(userCourses).values({
          userId,
          code: course.code,
          title: course.title,
          semester: course.semester,
          year: course.year,
          active: true,
        });
      }
    }
    courseRows.push({ id: `(course ${course.code})`, code: course.code });
  }
  console.log(`Ensured ${COURSES.length} demo courses.`);

  if (confirm && userId !== '(would be created)') {
    const existingPosts = await db
      .select({ id: posts.id })
      .from(posts)
      .where(
        and(
          eq(posts.authorId, userId),
          sql`${posts.content}->>'kind' in ('tutor-exchange', 'snap-and-mark', 'revision-pack')`
        )
      )
      .limit(1);

    if (existingPosts.length === 0) {
      const realCourses = await db
        .select({ id: userCourses.id, code: userCourses.code })
        .from(userCourses)
        .where(eq(userCourses.userId, userId));
      const byCode = new Map(realCourses.map((row) => [row.code, row.id]));

      await db.insert(posts).values([
        {
          authorId: userId,
          courseId: byCode.get('MTH111'),
          postType: 'text',
          content: {
            kind: 'tutor-exchange',
            body: 'Binary search runs in O(log n) time because each step halves the remaining search space. Space is O(1) for the iterative version.',
            question: 'What is the time complexity of binary search?',
            instant: 'O(log n) time, O(1) space for the iterative form.',
            instantSource: 'ON_DEVICE',
            enhancedSource: 'IN_CLOUD',
            source: 'IN_CLOUD',
            visibility: 'private',
          },
          topicTags: ['Big-O notation'],
          aiGenerated: true,
          isVisible: false,
        },
        {
          authorId: userId,
          courseId: byCode.get('CPE375'),
          postType: 'text',
          content: {
            kind: 'snap-and-mark',
            body: 'Correct. The answer identifies the three-tier architecture but misses the caching layer; full credit with one noted omission.',
            question: 'Past-question photo: name the layers in a three-tier web architecture.',
            source: 'ON_DEVICE',
            escalatedToCloud: true,
            visibility: 'private',
          },
          topicTags: ['Snap-and-Mark'],
          aiGenerated: true,
          isVisible: false,
        },
        {
          authorId: userId,
          courseId: byCode.get('CPE375'),
          postType: 'flashcard',
          content: {
            kind: 'revision-pack',
            body: 'CPE375 · Software architecture',
            cards: [
              {
                front: 'What is coupling?',
                back: 'The degree of interdependence between modules.',
              },
              {
                front: 'What is cohesion?',
                back: 'How closely related the responsibilities inside one module are.',
              },
            ],
            front: 'What is coupling?',
            back: 'The degree of interdependence between modules.',
            source: 'ON_DEVICE',
            visibility: 'private',
          },
          topicTags: ['Software architecture'],
          aiGenerated: true,
          isVisible: false,
        },
        {
          authorId: userId,
          courseId: byCode.get('MTH111'),
          postType: 'flashcard',
          content: {
            kind: 'revision-pack',
            body: 'MTH111 · Big-O notation',
            cards: [
              { front: 'Binary search?', back: 'O(log n) time.' },
              { front: 'Merge sort?', back: 'O(n log n) time, O(n) space.' },
            ],
            front: 'Binary search?',
            back: 'O(log n) time.',
            source: 'ON_DEVICE',
            visibility: 'shared',
          },
          topicTags: ['Big-O notation'],
          aiGenerated: true,
          isVisible: true,
        },
      ]);
      console.log('Added 4 sample saved AI results.');
    } else {
      console.log('Sample AI results already present; skipped.');
    }
  } else {
    console.log('Would add 4 sample saved AI results.');
  }

  console.log(`\nDemo sign-in: ${DEMO.email} / ${DEMO.password}`);
  console.log(`Courses: ${courseRows.map((row) => row.code).join(', ')}`);
  console.log(
    confirm
      ? '\nDone. The demo account is ready.'
      : '\nDry run only. Re-run with --confirm to write.'
  );
}

await main();
process.exit(0);
