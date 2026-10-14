// Menjaga permintaan data agar tidak menumpuk sekaligus (penyebab limit platform):
// hanya beberapa permintaan berjalan bersamaan, diberi jarak waktu, dan bila
// platform menolak karena limit, seluruh antrean dijeda sebentar sebelum lanjut.
const RATE_LIMIT = /rate limit|too many requests|\b429\b/i;
const MAX_CONCURRENT = 3;
const MIN_GAP_MS = 200;
const COOLDOWN_MS = 2500;

export const isRateLimitError = (err) => RATE_LIMIT.test(err?.message || '');

let active = 0;
let lastStart = 0;
let cooldownUntil = 0;
let timer = null;
const queue = [];

const pump = () => {
  if (timer || queue.length === 0 || active >= MAX_CONCURRENT) return;
  const wait = Math.max(MIN_GAP_MS - (Date.now() - lastStart), cooldownUntil - Date.now(), 0);
  timer = setTimeout(() => {
    timer = null;
    if (queue.length === 0 || active >= MAX_CONCURRENT) return;
    const job = queue.shift();
    active += 1;
    lastStart = Date.now();
    job
      .run()
      .then(job.resolve, (err) => {
        if (isRateLimitError(err)) cooldownUntil = Date.now() + COOLDOWN_MS;
        job.reject(err);
      })
      .finally(() => {
        active -= 1;
        pump();
      });
    pump();
  }, wait);
};

const schedule = (run) =>
  new Promise((resolve, reject) => {
    queue.push({ run, resolve, reject });
    pump();
  });

export async function withRetry(fn, { retries = 1, delay = 1500 } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await schedule(fn);
    } catch (err) {
      if (attempt >= retries || !isRateLimitError(err)) throw err;
      await new Promise((resolve) => setTimeout(resolve, delay * (0.8 + Math.random() * 0.6)));
    }
  }
}