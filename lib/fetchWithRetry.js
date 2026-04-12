/**
 * Fetches a URL and retries on 5xx or network errors.
 * @param {string} url
 * @param {RequestInit} options
 * @param {number} retries  - number of additional attempts after the first
 * @param {number} delay    - initial delay in ms (doubles each retry)
 */
export async function fetchWithRetry(url, options = {}, retries = 2, delay = 400) {
  let lastError;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) {
      await new Promise((r) => setTimeout(r, delay * 2 ** (attempt - 1)));
    }

    try {
      const res = await fetch(url, options);

      // Only retry on server errors; auth / not-found errors are final
      if (res.status >= 500 && attempt < retries) {
        lastError = new Error(`Server error ${res.status}`);
        continue;
      }

      return res;
    } catch (err) {
      // Network-level failure (no response at all)
      lastError = err;
    }
  }

  throw lastError;
}
