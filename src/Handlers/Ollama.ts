import { envNum, fetchWithRetry } from "../Utils/Utils.js";
import { onOllamaFailure, onOllamaSuccess } from "./Vm.js";

type OllamaEndpoint = { name: string; url: string };

let llmActive = 0;
let activeEndpoint = 0;
const llmWaiters: (() => void)[] = [];

const acquireLlm = (signal: AbortSignal): Promise<void> => {
  if (signal.aborted) return Promise.reject(new Error("aborted"));
  if (llmActive < Math.max(1, envNum("LLM_CONCURRENCY", 1))) {
    llmActive++;
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    const grant = () => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    };
    const onAbort = () => {
      const i = llmWaiters.indexOf(grant);
      if (i >= 0) llmWaiters.splice(i, 1);
      reject(new Error("aborted"));
    };
    llmWaiters.push(grant);
    signal.addEventListener("abort", onAbort, { once: true });
  });
};

const releaseLlm = () => {
  const next = llmWaiters.shift();
  if (next) next();
  else llmActive--;
};

const getOllamaEndpoints = (): OllamaEndpoint[] => {
  const list: OllamaEndpoint[] = [];
  for (const name of ["OLLAMA_URL", "OLLAMA_URL_2"]) {
    const url = process.env[name];
    if (url) list.push({ name, url });
  }
  return list;
};

const endpointDownUntil = new Map<string, number>();
const COOLDOWN_MS = 60_000;

async function readOllamaStream(
  res: Response,
): Promise<{ text: string; stats: any }> {
  if (!res.body) throw new Error("respons Ollama tanpa body");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let text = "";
  let stats: any = {};

  const handle = (line: string) => {
    if (!line.trim()) return;
    const j = JSON.parse(line);
    if (j.error) throw new Error(`Ollama: ${j.error}`);
    text += j.message?.content ?? "";
    if (j.done) stats = j;
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      handle(buf.slice(0, nl));
      buf = buf.slice(nl + 1);
    }
  }
  handle(buf);
  return { text, stats };
}

async function fetchOllamaChat(
  body: string,
  signal: AbortSignal,
): Promise<Response> {
  const endpoints = getOllamaEndpoints();
  if (endpoints.length === 0) {
    throw new Error("OLLAMA_URL belum di-set");
  }

  const now = Date.now();
  const order = endpoints.map(
    (_, n) => (activeEndpoint + n) % endpoints.length,
  );
  const ready = order.filter(
    (i) => (endpointDownUntil.get(endpoints[i]!.name) ?? 0) <= now,
  );
  const tryList = ready.length > 0 ? ready : order;

  let lastErr: unknown;
  for (const idx of tryList) {
    const ep = endpoints[idx]!;
    try {
      const res = await fetchWithRetry(
        () => ({
          url: new URL("/api/chat", ep.url),
          init: {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env["OLLAMA_API_KEY"]}`,
            },
            body,
          },
        }),
        signal,
      );
      endpointDownUntil.delete(ep.name);
      if (idx !== activeEndpoint) {
        console.warn(`[LLM] pindah ke ${ep.name}`);
        activeEndpoint = idx;
      }
      return res;
    } catch (err) {
      if (signal.aborted) throw err;
      lastErr = err;
      endpointDownUntil.set(ep.name, Date.now() + COOLDOWN_MS);
      console.warn(`[LLM] ${ep.name} gagal: ${String(err)}`);
    }
  }
  throw lastErr;
}

export async function askOllama(
  messages: { role: string; content: string }[],
  system: string,
  temperature: number,
  signal: AbortSignal,
  onStart?: () => void,
): Promise<string> {
  const tq = Date.now();
  await acquireLlm(signal);
  onStart?.();
  const t0 = Date.now();
  try {
    const numThread = envNum("LLM_NUM_THREAD", 0);
    const body = JSON.stringify({
      model: process.env["OLLAMA_MODEL"],
      stream: true,
      think: false,
      keep_alive: "30m",
      messages: [{ role: "system", content: system }, ...messages],
      options: {
        temperature,
        top_p: 0.9,
        top_k: 40,
        repeat_penalty: 1.08,
        num_predict: envNum("LLM_NUM_PREDICT", 70),
        num_ctx: 2048,
        ...(numThread > 0 ? { num_thread: numThread } : {}),
        stop: [
          "\n\n",
          "\nthe angry friend",
          "\nthe dim friend",
          "\nthe calm friend",
          "\nthe friend",
          "\nYou (",
          "\nYou:",
        ],
      },
    });
    let res: Response;
    try {
      res = await fetchOllamaChat(body, signal);
    } catch (err) {
      if (!signal.aborted) onOllamaFailure();
      throw err;
    }
    onOllamaSuccess();
    const { text, stats: json } = await readOllamaStream(res);

    const ms = (ns: unknown) => Math.round(Number(ns ?? 0) / 1e6);
    const genTok = Number(json?.eval_count ?? 0);
    const genMs = ms(json?.eval_duration);
    console.log(
      `[LLM] queue=${t0 - tq}ms wall=${Date.now() - t0}ms | ollama total=${ms(json?.total_duration)}ms load=${ms(json?.load_duration)}ms ` +
        `prompt=${json?.prompt_eval_count ?? "?"}tok/${ms(json?.prompt_eval_duration)}ms ` +
        `gen=${genTok}tok/${genMs}ms (${genMs ? ((genTok / genMs) * 1000).toFixed(1) : "?"} tok/s)`,
    );
    return text;
  } finally {
    releaseLlm();
  }
}
