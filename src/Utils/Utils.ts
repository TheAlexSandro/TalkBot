export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const envNum = (key: string, def: number) => {
  const raw = process.env[key];
  const n = Number(raw);
  return raw && Number.isFinite(n) ? n : def;
};

export const abortableSleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const t = setTimeout(done, ms);
    function done() {
      clearTimeout(t);
      signal.removeEventListener("abort", done);
      resolve();
    }
    signal.addEventListener("abort", done);
  });

export async function fetchWithRetry(
  build: (attempt: number) => { url: URL; init: RequestInit },
  signal: AbortSignal,
  tries = 4,
): Promise<Response> {
  for (let n = 1; ; n++) {
    try {
      const { url, init } = build(n);
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.any([signal, AbortSignal.timeout(120000)]),
      });
      if (res.ok) return res;
      const body = (await res.text().catch(() => "")).slice(0, 200);
      throw new HttpError(res.status, `API error ${res.status}: ${body}`);
    } catch (e) {
      const retryable =
        !(e instanceof HttpError) || e.status >= 500 || e.status === 429;
      if (!retryable || n >= tries || signal.aborted) throw e;
      const wait = Math.min(10000, 1500 * 2 ** (n - 1)) + Math.random() * 500;
      console.warn(
        `Retry ${n}/${tries - 1} dalam ${Math.round(wait)}ms:`,
        (e as Error).message,
      );
      await abortableSleep(wait, signal);
    }
  }
}
