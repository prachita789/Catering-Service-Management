import api from "./axios";

// Waiting times between retry attempts
const delays = [2000, 5000, 10000, 15000, 20000];

// Stop waiting if the component is unmounted
function wait(ms, signal) {
  return new Promise((resolve) => {
    const timer = setTimeout(done, ms);

    function done() {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    }

    signal.addEventListener("abort", done, { once: true });
  });
}

// Retry selected GET requests after temporary failures
export async function getWithRetry(url, options) {
  const { signal } = options;

  for (let i = 0; ; i++) {
    signal.throwIfAborted();

    try {
      return await api.get(url, {
        timeout: 12000,
        ...options,
      });
    } catch (error) {
      const temporary =
        ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"].includes(
          error.code
        ) ||
        [502, 503, 504].includes(error.response?.status);

      if (
        signal.aborted ||
        !temporary ||
        i >= delays.length
      ) {
        throw error;
      }

      await wait(delays[i], signal);
    }
  }
}