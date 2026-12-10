import { askGemini } from "./Gemini.js";

const BASE_URL = String(process.env["OTHER_AI_API"]);
const MAX_PROMPT = 3998;

const FALLBACKS = [
  { name: "deepseek", path: "deepseekr1" },
  { name: "gptoss", path: "gptoss120b" },
  { name: "glm", path: "glm47flash" },
] as const;

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Error("aborted"));
    const onAbort = () => {
      clearTimeout(t);
      reject(new Error("aborted"));
    };
    const t = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });

const extractText = (json: unknown): string => {
  const keys = [
    "data",
    "result",
    "response",
    "text",
    "answer",
    "content",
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
      `Format respons tidak dikenali: ${JSON.stringify(json).slice(0, 200)}`,
    );
  }
  return text;
};

const fitTail = (s: string, max = MAX_PROMPT) =>
  s.length <= max ? s : s.slice(s.length - max);

const fitSystem = (s: string, max = MAX_PROMPT) =>
  s.length <= max ? s : s.slice(0, max - 800) + "\n...\n" + s.slice(-700);

async function askOther(
  path: string,
  prompt: string,
  system: string,
  temperature: number,
  signal: AbortSignal,
): Promise<string> {
  const res = await fetch(`${BASE_URL}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: fitTail(prompt),
      system: fitSystem(system),
      temperature: String(temperature),
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(60_000)]),
  });
  if (!res.ok) {
    const body = (await res.text().catch(() => "")).slice(0, 200);
    throw new Error(`API error ${res.status}: ${body}`);
  }

  const raw = await res.text();
  let json: unknown = raw;
  try {
    json = JSON.parse(raw);
  } catch {}

  const text = extractText(json)
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .trim();
  if (!text) throw new Error("respons kosong");
  return text;
}

export async function askAi(
  scene: string,
  system: string,
  temperature: number,
  sessionId: string,
  signal: AbortSignal,
  onStart?: () => void,
): Promise<string> {
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    onStart?.();
  };

  for (let round = 1; ; round++) {
    for (const fb of FALLBACKS) {
      if (signal.aborted) throw new Error("aborted");

      try {
        return await askGemini(
          `${system}\n\n${scene}`,
          sessionId,
          signal,
          start,
        );
      } catch (err) {
        if (signal.aborted) throw err;
        console.warn(`[AI] gemini gagal, coba ${fb.name}: ${String(err)}`);
      }

      try {
        start();
        const text = await askOther(
          fb.path,
          scene,
          system,
          temperature,
          signal,
        );
        console.log(`[AI] berhasil lewat ${fb.name} (ronde ${round})`);
        return text;
      } catch (err) {
        if (signal.aborted) throw err;
        console.warn(`[AI] ${fb.name} gagal: ${String(err)}`);
      }
    }

    const wait = Math.min(30_000, 2_000 * round);
    console.warn(`[AI] ronde ${round} gagal semua, ulang dalam ${wait}ms`);
    await sleep(wait, signal);
  }
}
