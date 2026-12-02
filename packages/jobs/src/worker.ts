import { startJobsWorker } from './index';

startJobsWorker().catch((err) => {
  console.error('Failed to start pg-boss worker:', err);
  process.exit(1);
});
