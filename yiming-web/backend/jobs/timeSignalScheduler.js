const { getPool } = require('../db');

const invalidateExpiredTimeSignals = async (now = Date.now()) => {
  const result = await getPool().query("UPDATE time_signals SET status='invalidated', updated_at=$1 WHERE status='active' AND ends_at <= $1", [now]);
  return result.rowCount;
};

const startTimeSignalScheduler = ({ intervalMs = 60 * 60 * 1000, onError = console.error } = {}) => {
  const run = () => invalidateExpiredTimeSignals().catch(onError);
  void run();
  const timer = setInterval(run, intervalMs);
  timer.unref?.();
  return () => clearInterval(timer);
};

module.exports = { invalidateExpiredTimeSignals, startTimeSignalScheduler };
