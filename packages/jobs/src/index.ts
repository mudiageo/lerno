import PgBoss from 'pg-boss';
import { generateContentJob, generateVideosJob } from './jobs/generate-content';
import { sendEmailJob } from './jobs/send-email';
import { sendPushJob } from './jobs/send-push';
import { processUploadJob } from './jobs/process-upload';
import { sendExamReminders } from './jobs/exam-reminders';
import { fetchYouTubeVideosJob } from './jobs/youtube';
import { downgradeUserJob } from './jobs/downgrade-expired-subs';
import { registerCronJobs } from './cron';

let bossPromise: Promise<PgBoss> | null = null;

/**
 * Starts the pg-boss background worker once per process.
 * Safe to call from standalone worker.ts or opt-in embedded SvelteKit hooks.
 */
export function startJobsWorker(databaseUrl = process.env.DATABASE_URL): Promise<PgBoss> {
  if (bossPromise) return bossPromise;
  if (!databaseUrl) {
    return Promise.reject(new Error('DATABASE_URL is required to start the jobs worker.'));
  }

  bossPromise = (async () => {
    const boss = new PgBoss(databaseUrl);
    boss.on('error', console.error);

    await boss.start();

    const queues = [
      'generate-content',
      'generate-videos',
      'send-email',
      'send-push',
      'process-upload',
      'fetch-youtube-videos',
      'send-exam-reminders',
      'downgrade-expired-subs',
    ];
    for (const q of queues) {
      await boss.createQueue(q);
    }

    await boss.work('generate-content', generateContentJob as any);
    await boss.work('generate-videos', generateVideosJob as any);
    await boss.work('send-email', sendEmailJob as any);
    await boss.work('send-push', sendPushJob as any);
    await boss.work('process-upload', processUploadJob as any);
    await boss.work('send-exam-reminders', sendExamReminders as any);
    await boss.work('fetch-youtube-videos', fetchYouTubeVideosJob as any);
    await boss.work('downgrade-expired-subs', downgradeUserJob as any);

    await registerCronJobs(boss);
    console.log('pg-boss worker started');
    return boss;
  })().catch((err) => {
    bossPromise = null;
    throw err;
  });

  return bossPromise;
}
