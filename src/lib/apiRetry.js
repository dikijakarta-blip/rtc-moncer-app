// Ulangi permintaan data yang ditolak karena limit platform (rate limit),
// dengan jeda bertingkat + sedikit acak agar pengulangan tidak bertabrakan.
const RATE_LIMIT = /rate limit|too many requests|\b429\b/i;

export const isRateLimitError = (err) => RATE_LIMIT.test(err?.message || '');

export async function withRetry(fn, { retries = 2, delay = 900 } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= retries || !isRateLimitError(err)) throw err;
      const wait = delay * 2 ** attempt * (0.75 + Math.random() * 0.5);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
}