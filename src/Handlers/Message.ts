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
} from "../Data/data.js";

type Role = "a" | "b" | "c";
type Turn = { who: Role; text: string };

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
) => {
  const l = getLangInfo(lang);
  const others = roles
    .filter((r) => r !== role)
    .map((r) => r.toUpperCase())
    .join(" and ");
  const mood =
    role === "a" ? `Your mood right now: ${MOOD[moodIdx(turn)]}.\n` : "";
  const peace =
    roles.includes("c") && role !== "c"
      ? `\nC is the peacemaker of the group and keeps trying to calm everyone down. ${role === "a" ? "You can snap at C or grudgingly listen." : "You like C."}`
      : "";
  const tone =
    role === "c"
      ? `- Stay calm, warm and kind. No swearing, no insults. Sound like a chill friend who just wants everyone to get along.`
      : `- Swearing (${l.swear}), flirting, teasing, getting annoyed or angry are all allowed. Show emotions the way real people text.
- Aim swearing at the idea or the situation. No slurs about race, religion, family or body, and no threats.`;

  return `${PERSONAS[role]}
You are in a WhatsApp group chat with ${others}, talking about: "${topic}" (the topic may be written in another language; discuss it in ${l.name}).${peace}
${mood}
RULES:
- Write ONLY in ${l.name}, even if earlier messages are in another language.
- Casual WhatsApp style: ${l.slang}.
- 1-2 short sentences, under 25 words.
${tone}
- Messages from others appear as "[A] text", "[B] text" or "[C] text". "You" = your own earlier messages. Never confuse who said what, and never write the [X] label yourself.
- React to what was ACTUALLY said in the last message. Don't repeat their sentence.
- No formal tone, lectures, lists, or headings. Don't explain your thinking.
- Output only the chat message itself, no name or label.

STYLE EXAMPLE (in English only to show the tone; different topic, don't copy; write yours in ${l.name}):
${EXAMPLES[role]}

This turn: ${pick(MOVES[role])}
Remember: reply in ${l.name} only.`;
};

const toMessages = (history: Turn[], me: Role, last = 8) => {
  const msgs = history.slice(-last).map((h) => ({
    role: h.who === me ? "assistant" : "user",
    content: h.who === me ? h.text : `[${h.who.toUpperCase()}] ${h.text}`,
  }));
  if (msgs[0]?.role === "assistant") {
    msgs.unshift({ role: "user", content: "(mulai ngobrol)" });
  }
  return msgs;
};

const isEnded = (t: string) => /\bchat ended\b/i.test(t);
const endRule = (langName: string, urgent = false) =>
  urgent
    ? `This conversation is wrapping up now. Reply with a very short casual goodbye in ${langName}, followed by the exact words "${END_TOKEN}" at the end.`
    : `If the conversation has run its course (topic exhausted, going in circles, or someone said goodbye), reply with a very short casual goodbye in ${langName}, followed by the exact words "${END_TOKEN}" at the end. Otherwise keep chatting normally.`;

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

const tidy = (t: string) => {
  let s = t.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  s = s
    .replace(/^\[(?:bot\s*)?[abc]\]\s*:?\s*/i, "")
    .replace(/^(you|kamu|bot [abc]|teman|friend)\s*:\s*/i, "")
    .replace(/^["“]+|["”]+$/g, "")
    .trim();
  if (isEnded(s)) return s.slice(0, 500);
  const parts = s.match(/[^.!?…]+[.!?…]*/g) ?? [s];
  return parts.slice(0, 2).join("").trim().slice(0, 280) || "...";
};

const topicSystem = (lang: string, angle: string, recent: string[]) => {
  const l = getLangInfo(lang);
  const avoid = recent
    .slice(-8)
    .map((t) => `- ${t}`)
    .join("\n");
  return `You are Bot B, a slightly dim, chaotic friend in a WhatsApp chat who blurts out random weird topics.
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

async function sendMd(
  api: Api,
  chatId: number,
  text: string,
  replyTo?: number,
) {
  const reply_parameters = replyTo ? { message_id: replyTo } : undefined;
  try {
    return await api.sendMessage(chatId, mdToHtml(text), {
      parse_mode: "HTML",
      reply_parameters,
      link_preview_options: {
        is_disabled: true,
      },
      disable_notification: true,
    });
  } catch {
    return await api.sendMessage(chatId, text, { reply_parameters });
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

async function askOllama(
  messages: { role: string; content: string }[],
  system: string,
  temperature: number,
  signal: AbortSignal,
): Promise<string> {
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
            num_predict: 90,
            num_ctx: 2048,
            stop: ["\n\n"],
          },
        }),
      },
    }),
    signal,
  );
  const json: any = await res.json();
  return tidy(String(json?.message?.content ?? ""));
}

async function askChat(
  history: Turn[],
  me: Role,
  system: string,
  lang: string,
  allowEnd: boolean,
  urgent: boolean,
  signal: AbortSignal,
): Promise<string | null> {
  const l = getLangInfo(lang);
  const messages = toMessages(history, me);
  const lastFriend = history[history.length - 1]?.text ?? "";

  for (let attempt = 0; attempt < 3 && !signal.aborted; attempt++) {
    const sys =
      allowEnd && attempt < 2
        ? `${system}\n\n${endRule(l.name, urgent)}`
        : system;
    const temp = 0.75 + attempt * 0.12;

    const a = await askOllama(messages, sys, temp, signal);
    const bad =
      a === "..." || REFUSAL_RE.test(a) || similar(a, lastFriend) > 0.7;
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

    const topicMsg = await sendMd(ctx2.api, chatId, topic);
    const history: Turn[] = [{ who: "b", text: topic }];
    let replyTo = topicMsg.message_id;
    const maxTurns = envNum("MAX_TURNS", 10);
    const minTurns = envNum("MIN_TURNS_BEFORE_END", 4);

    let errors = 0;
    let prevLang = Message.getLang(chatId);

    for (let i = 0; i < maxTurns && !signal.aborted; i++) {
      const me = roles[i % roles.length]!;
      const speaker = ctxs[me]!;

      await abortableSleep(randomDelay(), signal);
      if (signal.aborted) break;

      const lang = Message.getLang(chatId);
      if (lang !== prevLang) {
        history.splice(0, Math.max(0, history.length - 1));
        prevLang = lang;
        console.log(`Bahasa berganti ke ${lang}, riwayat direset`);
      }
      const system = systemFor(i, me, roles, lang, topic);
      const allowEnd = i >= minTurns;
      const urgent = i >= maxTurns - 2;

      const stopTyping = startTyping(speaker.api, chatId);
      try {
        const answer = await askChat(
          history,
          me,
          system,
          lang,
          allowEnd,
          urgent,
          signal,
        );
        if (signal.aborted) break;

        if (answer === null) {
          console.error("API terus menolak, ronde dilewati.");
          return "failed";
        }

        if (allowEnd && isEnded(answer)) {
          const farewell = answer
            .replace(/(?:⛔\uFE0F?\s*)?chat ended[.!]*/gi, "")
            .trim();

          const text =
            farewell && !REFUSAL_RE.test(farewell)
              ? `${farewell}\n\n${END_TOKEN}`
              : END_TOKEN;

          await sendMd(speaker.api, chatId, text, replyTo);
          return "ended";
        }

        const sent = await sendMd(speaker.api, chatId, answer, replyTo);
        history.push({ who: me, text: answer });
        replyTo = sent.message_id;
        errors = 0;
      } catch (err) {
        if (signal.aborted) break;
        stopTyping();
        errors++;
        const wait = retryDelay(err, errors);
        console.error(
          `Error giliran ${i + 1} (percobaan ${errors}), coba lagi ${Math.round(wait / 1000)} detik lagi:`,
          err,
        );
        await abortableSleep(wait, signal);
        i--;
      } finally {
        stopTyping();
      }
    }
    if (signal.aborted) return "stopped";
    await sendMd(ctx1.api, chatId, END_TOKEN, replyTo);
    return "max";
  }
}
