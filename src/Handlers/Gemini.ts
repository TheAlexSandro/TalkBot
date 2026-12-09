import { randomUUID } from "node:crypto";

const API_URL = String(process.env["ANDARAZ_AI"]);

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const sessions = new Map<string, string>();

export const geminiSession = (chatId: number, role: string): string => {
  const key = `${chatId}:${role}`;
  let id = sessions.get(key);
  if (!id) {
    id = randomUUID();
    sessions.set(key, id);
  }
  return id;
};

export const clearGeminiSessions = (chatId: number) => {
  for (const key of sessions.keys()) {
    if (key.startsWith(`${chatId}:`)) sessions.delete(key);
  }
};

const extractText = (json: unknown): string => {
  const keys = [
    "data",
    "result",
    "response",
    "text",
    "answer",
    "content",
    "reply",
    "output",
    "message",
  ];
  const scan = (o: any, depth = 0): string | undefined => {
    if (typeof o === "string") return o;
    if (!o || typeof o !== "object" || depth > 3) return undefined;
    for (const k of keys) {
      const v = scan(o[k], depth + 1);
      if (v) return v;
    }
    return undefined;
  };
  const text = scan(json);
  if (!text) {
    throw new Error(
      `Format respons API tidak dikenali: ${JSON.stringify(json).slice(0, 200)}`,
    );
  }
  return text;
};

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const done = () => {
      clearTimeout(t);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const t = setTimeout(done, ms);
    signal.addEventListener("abort", done);
  });

export async function askGemini(
  prompt: string,
  sessionId: string,
  signal: AbortSignal,
  onStart?: () => void,
): Promise<string> {
  const apikey = process.env["ANDARAZ_KEY"];
  if (!apikey) throw new Error("ANDARAZ_KEY belum diset di .env");

  onStart?.();

  const tries = 4;
  let raw = "";
  for (let n = 1; ; n++) {
    try {
      const url = new URL(API_URL);
      url.searchParams.set("apikey", apikey);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, session_id: sessionId }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(120000)]),
      });
      if (!res.ok) {
        const body = (await res.text().catch(() => "")).slice(0, 200);
        throw new HttpError(res.status, `API error ${res.status}: ${body}`);
      }
      raw = await res.text();
      break;
    } catch (e) {
      const retryable =
        !(e instanceof HttpError) || e.status >= 500 || e.status === 429;
      if (!retryable || n >= tries || signal.aborted) throw e;
      const wait = Math.min(10000, 1500 * 2 ** (n - 1)) + Math.random() * 500;
      console.warn(
        `[Gemini] retry ${n}/${tries - 1} dalam ${Math.round(wait)}ms:`,
        (e as Error).message,
      );
      await sleep(wait, signal);
    }
  }

  let json: unknown = raw;
  try {
    json = JSON.parse(raw);
  } catch {}
  return extractText(json);
}
