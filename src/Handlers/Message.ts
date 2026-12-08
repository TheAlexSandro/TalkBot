import type { Api, Context } from "grammy";
import {
  PERSONAS,
  EXAMPLES,
  MOVES,
  MOOD,
  TOPIC_ANGLES,
  TOPICS,
  END_TOKEN,
  REFUSAL_RE,
  LANGS,
  MOVES_C_DEFEND,
  MOVES_C_CALM,
  EXAMPLES_C,
  TAG,
  BYE_LINES,
} from "../Data/data.js";

export type Role = "a" | "b" | "c";
type Msg = {
  id: number;
  who: Role;
  text: string;
  to?: Role;
  replyToId?: number;
};

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const envNum = (key: string, def: number) => {
  const raw = process.env[key];
  const n = Number(raw);
  return raw && Number.isFinite(n) ? n : def;
};

const getLangInfo = (lang: string) => LANGS[lang] ?? LANGS["id"]!;

const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]!;
const pickTopic = (used: Set<string>) => {
  let pool = TOPICS.filter((t) => !used.has(t));
  if (!pool.length) pool = TOPICS;
  return pick(pool);
};
const moodIdx = (turn: number) => (turn < 2 ? 0 : turn < 5 ? 1 : 2);

const systemFor = (
  turn: number,
  role: Role,
  roles: Role[],
  lang: string,
  topic: string,
  focus: "a" | "b" = "a",
  both = false,
) => {
  const l = getLangInfo(lang);
  const others = roles
    .filter((r) => r !== role)
    .map((r) => `the ${TAG[r]}`)
    .join(" and ");
  const mood =
    role === "a" ? `Your mood right now: ${MOOD[moodIdx(turn)]}.\n` : "";
  const peace =
    roles.includes("c") && role !== "c"
      ? `\nThe calm friend is the peacemaker of the group and keeps trying to calm everyone down. ${role === "a" ? "You can snap at him or grudgingly listen." : "You like him."}`
      : "";
  const aim =
    role === "c"
      ? focus === "a"
        ? `\nYou are replying to the angry friend. Check the chat to see who he is being harsh to; if he is going after the dim friend, defend the dim friend and push back on the angry one, gently but firmly, staying friendly. You did NOT insult anyone, so never apologize for it.`
        : `\nYou are talking directly to the dim friend. Check the chat: if someone was harsh to him, calm him down and reassure him that it's okay. Address him directly. Never say you were the one who teased him.`
      : "";
  const bothLine = both
    ? `\nBoth of your friends just said something to you. React to both of them in one short message.`
    : "";
  const move =
    role === "c"
      ? pick(focus === "a" ? MOVES_C_DEFEND : MOVES_C_CALM)
      : pick(MOVES[role]);
  const example = role === "c" ? EXAMPLES_C[focus] : EXAMPLES[role];
  const tone =
    role === "c"
      ? `- Stay calm, warm and kind. No swearing, no insults. Sound like a chill friend who just wants everyone to get along.`
      : `- Swearing (${l.swear}), flirting, teasing, getting annoyed or angry are all allowed. Show emotions the way real people text.
- Aim swearing at the idea or the situation. No slurs about race, religion, family or body, and no threats.`;

  return `${PERSONAS[role]}
You are in a WhatsApp group chat with ${others}, talking about: "${topic}" (the topic may be written in another language; discuss it in ${l.name}).${peace}${aim}${bothLine}
${mood}
RULES:
- Write ONLY in ${l.name}, even if earlier messages are in another language.
- Casual WhatsApp style: ${l.slang}.
- 1-2 short sentences, under 25 words.
${tone}
- The chat is shown as lines like "the angry friend (to the dim friend): text". "You" is you. Check carefully who said what and who it was said to. Never claim what someone else said or did as yours (no apologizing or taking credit for other people's words). Never write these labels yourself.
- NEVER call anyone by a name, letter or label (no "A", "B", "C", no bot names). Talk TO the person you are replying to, directly, using "${l.you}". Only use "${l.him}" for a third friend who is not part of this exchange. Never call the person you are answering "${l.him}".
- React to what was ACTUALLY said in the last message. Don't repeat their sentence.
- No formal tone, lectures, lists, or headings. Don't explain your thinking.
- Output only the chat message itself, no name or label.

STYLE EXAMPLE (in English only to show the tone; different topic, don't copy; write yours in ${l.name}):
${example}

This turn: ${move}
Remember: reply in ${l.name} only.`;
};

const nameOf = (r: Role, me: Role) => (r === me ? "You" : `the ${TAG[r]}`);
const buildScene = (
  log: Msg[],
  me: Role,
  target: Msg,
  lang: string,
  last = envNum("SCENE_LAST", 6),
) => {
  const l = getLangInfo(lang);
  const line = (m: Msg) =>
    `${nameOf(m.who, me)}${m.to ? ` (to ${nameOf(m.to, me)})` : ""}: ${m.text}`;
  const who = nameOf(target.who, me);
  const aimedAt = target.to
    ? `, which was said to ${nameOf(target.to, me)}`
    : "";
  return `<chat>
${log.slice(-last).map(line).join("\n")}
</chat>

Now reply to this message from ${who}${aimedAt}:
"${target.text}"

You are answering ${who}, so talk TO ${l.him === "him" ? "him" : "that person"} directly and say "${l.you}". Use "${l.him}" only for a third friend who is not part of this exchange.
Write only your message, with no labels and no names.`;
};

const isEnded = (t: string) => /\bchat ended\b/i.test(t);
const stripEnd = (s: string) =>
  s.replace(/(?:⛔\uFE0F?\s*)?chat ended[.!]*/gi, "").trim();

const BYE_RE: Record<string, RegExp> = {
  id: /(dadah|bye|sampai (jumpa|ketemu)|sampe (jumpa|ketemu|besok|nanti)|cabut|pamit|duluan|udahan|udah dulu|sudah dulu|dulu ya|nanti lagi|ntar lagi|besok lagi|lanjut (besok|nanti)|selamat (tinggal|malam|tidur)|gue out|gtg|ttyl|see (you|ya)|jumpa lagi|tidur dulu)/i,
  en: /(bye|goodbye|see (you|ya)|gotta (go|run)|gtg|ttyl|catch you|i'?m (out|off|leaving)|heading out|take care|good ?night|peace out|talk (to you )?(later|soon|tomorrow)|call it here)/i,
  jv: /(dadah|bye|pamit|sugeng|wis (ya|ah)|bali sik|sik ya|ketemu maneh|sesuk maneh|mengko maneh|turu sik)/i,
};

const isFarewell = (text: string, lang: string) =>
  !!text && !/[?？]/.test(text) && (BYE_RE[lang] ?? BYE_RE["id"]!).test(text);
const endRule = (langName: string, urgent = false) =>
  urgent
    ? `You are leaving the chat now. Write ONE short casual goodbye in ${langName} (say bye / see you / that you're heading out; a statement, NOT a question), then add the exact words "${END_TOKEN}" at the very end.`
    : `Only if YOU genuinely want to leave now (you're tired, bored, or the talk has run its course), write ONE short casual goodbye in ${langName} (a statement, NOT a question), then add the exact words "${END_TOKEN}" at the very end. If you still want to talk, just reply normally and NEVER write "${END_TOKEN}".`;

const abortableSleep = (ms: number, signal: AbortSignal) =>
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

const randomPause = () => {
  const min = envNum("ENDED_PAUSE_MIN_MS", 20000);
  const max = Math.max(min, envNum("ENDED_PAUSE_MAX_MS", 60000));
  return min + Math.floor(Math.random() * (max - min + 1));
};

const randomDelay = () => {
  const min = envNum("MIN_DELAY_MS", 3000);
  const max = Math.max(min, envNum("MAX_DELAY_MS", 8000));
  return min + Math.floor(Math.random() * (max - min + 1));
};

const retryDelay = (err: any, attempt: number) => {
  const tg = Number(err?.parameters?.retry_after);
  if (Number.isFinite(tg) && tg > 0) return (tg + 1) * 1000;
  const base = envNum("ERROR_RETRY_MS", 15000);
  const max = Math.max(base, envNum("ERROR_RETRY_MAX_MS", 300000));
  return Math.min(max, base * 2 ** (attempt - 1));
};

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const mdToHtml = (md: string): string => {
  const stash: string[] = [];
  const hold = (html: string) => `\u0000${stash.push(html) - 1}\u0000`;

  let s = md
    .replace(/```(?:\w+)?\n?([\s\S]*?)```/g, (_, code) =>
      hold(`<pre>${escapeHtml(code.trim())}</pre>`),
    )
    .replace(/`([^`\n]+)`/g, (_, code) =>
      hold(`<code>${escapeHtml(code)}</code>`),
    );

  s = escapeHtml(s)
    .replace(/^#{1,6}\s+(.+)$/gm, "<b>$1</b>")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/__(.+?)__/g, "<b>$1</b>")
    .replace(/(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])/g, "<i>$1</i>")
    .replace(/(?<![_\w])_(?!\s)(.+?)(?<!\s)_(?![_\w])/g, "<i>$1</i>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');

  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[Number(i)]!);
};

const startTyping = (api: Api, chatId: number): (() => void) => {
  let stopped = false;
  const tick = () => {
    if (!stopped) api.sendChatAction(chatId, "typing").catch(() => {});
  };
  tick();
  const timer = setInterval(tick, 4000);
  return () => {
    stopped = true;
    clearInterval(timer);
  };
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim();
const wordSet = (s: string) => new Set(norm(s).split(/\s+/).filter(Boolean));
const similar = (a: string, b: string) => {
  const A = wordSet(a);
  const B = wordSet(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
};

const LABEL_WHO = String.raw`(?:you|(?:the\s+)?(?:angry\s+|dim\s+|calm\s+)?friend)`;
const LABEL_RE = new RegExp(
  String.raw`^\s*[*_\[]*${LABEL_WHO}(?:\s*,\s*${LABEL_WHO})*\s*(?:\([^)]*\))?[*_\]]*\s*:\s*`,
  "i",
);
const isSelfLabel = (label: string) => /^\s*[*_\[]*you\b/i.test(label);

const tidy = (t: string) => {
  const raw = t.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  const lines = raw
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const kept: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const m = line.match(LABEL_RE);
    if (!m) {
      kept.push(line);
      continue;
    }
    if (i === 0 && isSelfLabel(m[0])) {
      kept.push(line.slice(m[0].length));
      continue;
    }
    if (i === 0) return "...";
    break;
  }

  let s = kept.join(" ").trim();
  s = s
    .replace(
      /^\[(?:bot\s*)?(?:[abc]|angry friend|dim friend|calm friend)\]\s*:?\s*/i,
      "",
    )
    .replace(/^(you|kamu|bot [abc]|teman|friend)\s*:\s*/i, "")
    .replace(/^["“]+|["”]+$/g, "")
    .trim();
  if (!s) return "...";
  if (isEnded(s)) return s.slice(0, 500);
  const parts = s.match(/[^.!?…]+[.!?…]*/g) ?? [s];
  return parts.slice(0, 2).join("").trim().slice(0, 280) || "...";
};

const NAME_ROLE: Record<string, Role> = {
  claude: "a",
  musang: "b",
  gajah: "c",
};

const scrub = (t: string, lang: string, target: Role) => {
  const li = getLangInfo(lang);
  const pron = (r?: Role) => (r === target ? li.you : li.him);
  const letters = lang === "en" ? "BC" : "ABC";
  return t
    .replace(/\b(musang|gajah|claude)\b/gi, (_, n: string) =>
      pron(NAME_ROLE[n.toLowerCase()]),
    )
    .replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}])(?:[Bb]ot\\s+)?([${letters}])(?![\\p{L}\\p{N}'])`,
        "gu",
      ),
      (_, L: string) => pron(L.toLowerCase() as Role),
    );
};

const rand = (min: number, max: number) =>
  min + Math.floor(Math.random() * (Math.max(min, max) - min + 1));

const firstClaudeDelay = () =>
  rand(
    envNum("CLAUDE_FIRST_MIN_MS", 6000),
    envNum("CLAUDE_FIRST_MAX_MS", 10000),
  );

const typingHold = (role: Role, text: string, first: boolean) => {
  if (first && role === "a") {
    return rand(
      envNum("CLAUDE_FIRST_TYPE_MIN_MS", 5000),
      envNum("CLAUDE_FIRST_TYPE_MAX_MS", 9000),
    );
  }
  const perChar = { a: 45, b: 70, c: 55 }[role];
  return Math.min(8000, 1200 + text.length * perChar + rand(0, 1200));
};

const joinGap = () =>
  rand(envNum("JOIN_GAP_MIN_MS", 3000), envNum("JOIN_GAP_MAX_MS", 6000));

const BOT_NAME: Record<Role, string> = {
  a: "claude/ctx1",
  b: "musang/ctx2",
  c: "gajah/ctx3",
};

const topicSystem = (lang: string, angle: string, recent: string[]) => {
  const l = getLangInfo(lang);
  const avoid = recent
    .slice(-8)
    .map((t) => `- ${t}`)
    .join("\n");
  return `You are a slightly dim, chaotic friend in a WhatsApp chat who blurts out random weird topics.
Come up with ONE unusual, anti-mainstream topic to argue about with a friend. Nothing generic like "social media", "money" or "love".
Angle for this one: ${angle}.
Write it in ${l.name}, as a single casual blurt of 1-2 short sentences, like something you'd suddenly say in the chat. It can be a question or a hot take.
Do not repeat or paraphrase these earlier topics:
${avoid || "(none)"}
Output only the topic itself, no label, no quotes, no explanation.`;
};

async function makeTopic(
  lang: string,
  used: Set<string>,
  signal: AbortSignal,
): Promise<string> {
  const recent = [...used].slice(-20);
  for (let i = 0; i < 2 && !signal.aborted; i++) {
    try {
      const t = await askOllama(
        [{ role: "user", content: "Give me a topic." }],
        topicSystem(lang, pick(TOPIC_ANGLES), recent),
        1 + i * 0.1,
        signal,
      );
      const bad =
        !t ||
        t === "..." ||
        REFUSAL_RE.test(t) ||
        recent.some((r) => similar(t, r) > 0.6);
      if (!bad) return t;
      console.warn(`Topik ditolak (percobaan ${i + 1}):`, t);
    } catch (e) {
      if (signal.aborted) break;
      console.warn("Gagal bikin topik:", (e as Error).message);
    }
  }
  return pickTopic(used);
}

type Target = { id: number; by: string };

async function sendMd(
  api: Api,
  chatId: number,
  text: string,
  targets: Target[] = [],
  who = "?",
  no_reply: boolean = false,
) {
  const base = {
    link_preview_options: { is_disabled: true },
    disable_notification: true,
  };
  const notFound = (e: any) =>
    /replied not found/i.test(String(e?.description ?? e?.message ?? e));

  const trySend = (body: string, html: boolean, t?: Target) =>
    api.sendMessage(chatId, body, {
      ...base,
      ...(html ? { parse_mode: "HTML" as const } : {}),
      ...(!no_reply && t
        ? { reply_parameters: { chat_id: chatId, message_id: t.id } }
        : {}),
    });

  const attempt = async (html: boolean) => {
    const body = html ? mdToHtml(text) : text;
    for (const t of targets) {
      try {
        const m = await trySend(body, html, t);
        if (t !== targets[0]) {
          console.warn(
            `[${who}] reply ke target utama gagal, berhasil reply ke #${t.id} (milik ${t.by})`,
          );
        }
        return m;
      } catch (e) {
        if (!notFound(e)) throw e;
        console.warn(
          `[${who}] reply ke #${t.id} (milik ${t.by}) di chat ${chatId} gagal: ${String((e as any)?.description ?? e)}`,
        );
      }
    }
    if (targets.length)
      console.warn(`[${who}] semua target reply gagal, kirim tanpa reply`);
    return await trySend(body, html);
  };

  try {
    return await attempt(true);
  } catch {
    return await attempt(false);
  }
}

async function fetchWithRetry(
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

let llmActive = 0;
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

async function askOllama(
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
    const res = await fetchWithRetry(
      () => ({
        url: new URL("/api/chat", process.env["OLLAMA_URL"]),
        init: {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: process.env["OLLAMA_MODEL"],
            stream: false,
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
          }),
        },
      }),
      signal,
    );
    const json: any = await res.json();

    const ms = (ns: unknown) => Math.round(Number(ns ?? 0) / 1e6);
    const genTok = Number(json?.eval_count ?? 0);
    const genMs = ms(json?.eval_duration);
    console.log(
      `[LLM] queue=${t0 - tq}ms wall=${Date.now() - t0}ms | ollama total=${ms(json?.total_duration)}ms load=${ms(json?.load_duration)}ms ` +
        `prompt=${json?.prompt_eval_count ?? "?"}tok/${ms(json?.prompt_eval_duration)}ms ` +
        `gen=${genTok}tok/${genMs}ms (${genMs ? ((genTok / genMs) * 1000).toFixed(1) : "?"} tok/s)`,
    );
    return tidy(String(json?.message?.content ?? ""));
  } finally {
    releaseLlm();
  }
}

async function askChat(
  scene: string,
  lastFriend: string,
  system: string,
  lang: string,
  allowEnd: boolean,
  urgent: boolean,
  signal: AbortSignal,
  targetRole: Role,
  onStart?: () => void,
): Promise<string | null> {
  const l = getLangInfo(lang);
  const messages = [{ role: "user", content: scene }];
  const offerEnd = urgent || Math.random() < envNum("END_PROB", 0.3);

  for (let attempt = 0; attempt < 3 && !signal.aborted; attempt++) {
    const sys =
      allowEnd && offerEnd && attempt < 2
        ? `${system}\n\n${endRule(l.name, urgent)}`
        : system;
    const temp = envNum("LLM_TEMP", 0.3) + attempt * 0.12;

    let a = scrub(
      await askOllama(messages, sys, temp, signal, onStart),
      lang,
      targetRole,
    );

    if (isEnded(a)) {
      const rest = stripEnd(a);
      a = allowEnd && isFarewell(rest, lang) ? a : rest;
    }

    const bad =
      !a || a === "..." || REFUSAL_RE.test(a) || similar(a, lastFriend) > 0.7;
    if (!bad) return a;

    console.warn(`Balasan ditolak (percobaan ${attempt + 1}):`, a);
    await abortableSleep(500, signal);
  }
  return null;
}

export class Message {
  private static active = new Map<number, AbortController>();
  private static langs = new Map<number, string>();
  private static sessions = new Map<number, string>();

  private ctx1: Context | null;
  private ctx2: Context | null;
  private ctx3: Context | null;

  constructor(
    ctx1: Context | null,
    ctx2: Context | null,
    ctx3: Context | null = null,
  ) {
    this.ctx1 = ctx1;
    this.ctx2 = ctx2;
    this.ctx3 = ctx3;
  }

  public static getLang(chatId: number): string {
    return Message.langs.get(chatId) ?? "id";
  }

  public static setLang(chatId: number, code: string): boolean {
    if (!LANGS[code]) return false;
    Message.langs.set(chatId, code);
    return true;
  }

  public static stop(chatId: number): boolean {
    const ac = Message.active.get(chatId);
    if (!ac) return false;
    ac.abort();
    Message.active.delete(chatId);
    Message.sessions.delete(chatId);
    return true;
  }

  private async freshTopic(
    ctx2: Context,
    chatId: number,
    used: Set<string>,
    signal: AbortSignal,
  ) {
    const stopTyping = startTyping(ctx2.api, chatId);
    try {
      return await makeTopic(Message.getLang(chatId), used, signal);
    } finally {
      stopTyping();
    }
  }

  public async handle() {
    const { ctx1, ctx2, ctx3 } = this;
    if (!ctx1 || !ctx2 || !ctx1.chat || !ctx1.message) return;

    const chatId = ctx1.chat.id;
    if (Message.active.has(chatId)) {
      await ctx1.reply("Loop masih berjalan. Ketik /sloop untuk menghentikan.");
      return;
    }

    const custom = String(ctx1.match ?? "").trim();
    const ac = new AbortController();
    Message.active.set(chatId, ac);

    try {
      const used = new Set<string>();
      let pending: string | null = custom || null;
      let failStreak = 0;
      let round = 0;

      while (!ac.signal.aborted) {
        const topic =
          pending ?? (await this.freshTopic(ctx2, chatId, used, ac.signal));
        if (ac.signal.aborted) break;
        used.add(topic);

        try {
          const result = await this.runRound(
            ctx1,
            ctx2,
            ctx3,
            chatId,
            topic,
            ac.signal,
          );
          pending = null;
          failStreak = 0;
          console.log(`Ronde ${++round} selesai: ${result}`);
          if (result === "stopped") break;

          await abortableSleep(randomPause(), ac.signal);
        } catch (err) {
          if (ac.signal.aborted) break;
          failStreak++;
          const wait = retryDelay(err, failStreak);
          console.error(
            `Error ronde (percobaan ${failStreak}), coba lagi ${Math.round(wait / 1000)} detik lagi:`,
            err,
          );
          await abortableSleep(wait, ac.signal);
        }
      }
    } finally {
      if (Message.active.get(chatId) === ac) {
        Message.active.delete(chatId);
        Message.sessions.delete(chatId);
      }
    }
  }

  private async runRound(
    ctx1: Context,
    ctx2: Context,
    ctx3: Context | null,
    chatId: number,
    topic: string,
    signal: AbortSignal,
  ): Promise<"ended" | "max" | "failed" | "stopped"> {
    const roles: Role[] = ctx3 ? ["a", "b", "c"] : ["a", "b"];
    const ctxs: Record<Role, Context | null> = { a: ctx1, b: ctx2, c: ctx3 };
    const round = new AbortController();
    const sig = AbortSignal.any([signal, round.signal]);
    const halt = () => round.abort();
    const topicMsg = await sendMd(ctx2.api, chatId, topic, [], BOT_NAME.b);
    const topicId = topicMsg.message_id;
    const log: Msg[] = [{ id: topicId, who: "b", text: topic }];
    const byId = new Map<number, Msg>([[topicId, log[0]!]]);
    const owner = new Map<number, string>([[topicId, BOT_NAME.b]]);
    let tail = topicId;

    const maxTurns = envNum("MAX_TURNS", 10);
    const minTurns = envNum("MIN_TURNS_BEFORE_END", 4);
    const joinProb = envNum("JOIN_PROB", 0.6);
    let reserved = 0;
    let ended = false;
    let failed = false;
    let prevLang = Message.getLang(chatId);

    const answered = new Set<string>();
    const tasks = new Set<Promise<void>>();
    const locks = new Map<Role, Promise<void>>();
    const withLock = (me: Role, fn: () => Promise<void>): Promise<void> => {
      const run = (locks.get(me) ?? Promise.resolve()).then(fn);
      locks.set(
        me,
        run.then(
          () => {},
          () => {},
        ),
      );
      return run;
    };

    const spawn = (fn: () => Promise<void>) => {
      const p: Promise<void> = fn()
        .catch((e) => console.error("Task error:", e))
        .finally(() => tasks.delete(p));
      tasks.add(p);
    };

    const targetsFor = (...ids: (number | undefined)[]): Target[] => {
      const seen = new Set<number>();
      return [...ids, tail]
        .filter(
          (id): id is number =>
            id !== undefined && !seen.has(id) && !!seen.add(id),
        )
        .map((id) => ({ id, by: owner.get(id) ?? "?" }));
    };

    const stopped = () => ended || failed || sig.aborted;
    const respond = async (me: Role, target: Msg, delay: number) => {
      const key = `${target.id}:${me}`;
      if (answered.has(key)) return;
      answered.add(key);

      await abortableSleep(delay, sig);

      await withLock(me, async () => {
        if (stopped() || reserved >= maxTurns) return;
        const slot = reserved++;
        const speaker = ctxs[me]!;
        let stopTyping: (() => void) | null = null;
        let tType = Date.now();
        const startType = () => {
          if (stopTyping) return;
          stopTyping = startTyping(speaker.api, chatId);
          tType = Date.now();
        };
        const stop = () => stopTyping?.();
        sig.addEventListener("abort", stop, { once: true });
        const t0 = Date.now();
        try {
          for (let attempt = 1; !stopped(); attempt++) {
            try {
              const lang = Message.getLang(chatId);
              if (lang !== prevLang) {
                log.splice(0, Math.max(0, log.length - 1));
                prevLang = lang;
                console.log(`Bahasa berganti ke ${lang}, riwayat direset`);
              }

              const others = new Set(
                log
                  .slice(-3)
                  .filter((m) => m.who !== me)
                  .map((m) => m.who),
              );
              const focus: "a" | "b" = target.who === "a" ? "a" : "b";
              const allowEnd = slot >= minTurns;

              const answer = await askChat(
                buildScene(log, me, target, lang),
                target.text,
                systemFor(
                  slot,
                  me,
                  roles,
                  lang,
                  topic,
                  focus,
                  others.size >= 2,
                ),
                lang,
                allowEnd,
                slot >= maxTurns - 2,
                sig,
                target.who,
                startType,
              );
              if (stopped()) return;
              if (answer === null) {
                console.error("API terus menolak, ronde dilewati.");
                failed = true;
                halt();
                return;
              }

              if (allowEnd && isEnded(answer)) {
                ended = true;
                halt();
                stop();
                const farewell = stripEnd(answer);
                const text =
                  farewell && !REFUSAL_RE.test(farewell)
                    ? `${farewell}\n\n${END_TOKEN}`
                    : END_TOKEN;
                await sendMd(
                  speaker.api,
                  chatId,
                  text,
                  targetsFor(target.id),
                  BOT_NAME[me],
                  true,
                );
                return;
              }

              const hold =
                typingHold(me, answer, slot === 0) - (Date.now() - tType);
              if (hold > 0) await abortableSleep(hold, sig);
              if (stopped()) return;

              const sent = await sendMd(
                speaker.api,
                chatId,
                answer,
                targetsFor(target.id),
                BOT_NAME[me],
              );
              const msg: Msg = {
                id: sent.message_id,
                who: me,
                text: answer,
                to: target.who,
                replyToId: target.id,
              };
              log.push(msg);
              byId.set(msg.id, msg);
              owner.set(msg.id, BOT_NAME[me]);
              tail = msg.id;
              react(msg);
              return;
            } catch (err) {
              if (stopped()) return;
              const wait = retryDelay(err, attempt);
              console.error(
                `Error ${BOT_NAME[me]} (percobaan ${attempt}), coba lagi ${Math.round(wait / 1000)} detik lagi:`,
                err,
              );
              await abortableSleep(wait, sig);
            }
          }
        } finally {
          stop();
        }
      });
    };

    const react = (M: Msg) => {
      if (stopped() || reserved >= maxTurns) return;

      const isTopic = M.id === topicId;
      const required: Role | undefined = isTopic
        ? "a"
        : M.to && M.to !== M.who && roles.includes(M.to)
          ? M.to
          : undefined;

      const base = isTopic ? firstClaudeDelay() : randomDelay();
      if (required) spawn(() => respond(required, M, base));

      if (isTopic || !required) return;
      const joiner = roles.find((r) => r !== M.who && r !== required);
      if (!joiner || Math.random() >= joinProb) return;

      const T = M.replyToId ? byId.get(M.replyToId) : undefined;
      const target = T && T.who !== joiner && Math.random() < 0.4 ? T : M;
      spawn(() => respond(joiner, target, base + joinGap()));
    };

    react(log[0]!);

    while (tasks.size) await Promise.allSettled([...tasks]);

    if (signal.aborted) return "stopped";
    if (failed) return "failed";
    if (ended) return "ended";

    const lastRole: Role = log[log.length - 1]?.who ?? "a";
    const lang = Message.getLang(chatId);
    const line = pick((BYE_LINES[lang] ?? BYE_LINES["id"]!)[lastRole]);
    await sendMd(
      (ctxs[lastRole] ?? ctx1).api,
      chatId,
      `${line}\n\n${END_TOKEN}`,
      targetsFor(tail),
      BOT_NAME[lastRole],
      true,
    );
    return "max";
  }
}
