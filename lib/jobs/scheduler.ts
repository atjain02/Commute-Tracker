import cron from 'node-cron';
import { checkAllWatches } from '../watcher';

let started = false;

export function startScheduler() {
  if (started) return;
  started = true;

  cron.schedule('*/10 * * * *', async () => {
    console.log(`[scheduler] Running fare check at ${new Date().toISOString()}`);
    try {
      await checkAllWatches();
    } catch (err) {
      console.error('[scheduler] Error during check:', err);
    }
  });

  console.log('[scheduler] Started — checking every 10 minutes.');
}
