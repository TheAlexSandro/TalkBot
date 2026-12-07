import type { Api, Context } from "grammy";

const envNum = (key: string, def: number) => {
  const raw = process.env[key];
  const n = Number(raw);
  return raw && Number.isFinite(n) ? n : def;
};

export const LANGS: Record<
  string,
  { name: string; label: string; slang: string; maxChars: number }
> = {
  id: {
    name: "Indonesian",
    label: "Indonesia",
    slang: `Indonesian slang (gue/lo or aku/kamu, "sih", "dong", "wkwk" are fine)`,
    maxChars: 160,
  },
  en: {
    name: "English",
    label: "English",
    slang: `casual English slang ("lol", "tbh", "gonna", "kinda" are fine)`,
    maxChars: 160,
  },
  jv: {
    name: "Javanese",
    label: "Jawa",
    slang: `casual Javanese ngoko (e.g. "iyo", "lho", "kok", "wkwk")`,
    maxChars: 160,
  },
  ja: {
    name: "Japanese",
    label: "日本語",
    slang: `casual Japanese like chatting with a close friend (plain form, no keigo, "w" is fine)`,
    maxChars: 80,
  },
  es: {
    name: "Spanish",
    label: "Español",
    slang: `casual Spanish slang ("jaja", "oye", "tío" are fine)`,
    maxChars: 160,
  },
};

const getLangInfo = (lang: string) => LANGS[lang] ?? LANGS["id"]!;

const rules = (lang: string) => {
  const l = getLangInfo(lang);
  return `
MANDATORY RULES:
- Reply ONLY in ${l.name}. Never switch language, even if the other person writes in another one.
- Maximum 1-2 short sentences, under 25 words total.
- Style: WhatsApp chat between friends, casual, ${l.slang}.
- NO formal openings, long explanations, lists, bullet points, or headings.
- Do NOT explain your thinking.
- Don't always ask a question back. Sometimes just react, sometimes ask something short.
- Output only the chat message itself, no name or label.
`.trim();
};

const systemFor = (turn: number, lang: string) =>
  `You are ${
    turn % 2 === 0
      ? "Bot A, a calm and friendly chat buddy"
      : "Bot B, a relaxed chat buddy who loves joking"
  }. ${rules(lang)}`;

const TOPICS = [
  "Apa makna hidup?",
  "Apakah manusia benar-benar punya kehendak bebas?",
  "Apa arti kebahagiaan yang sebenarnya?",
  "Apakah AI bisa punya kesadaran?",
  "Kalau bisa kembali ke masa lalu, apa yang akan diubah?",
  "Apakah uang bisa membeli kebahagiaan?",
  "Apa yang terjadi setelah kita mati?",
  "Apakah waktu itu nyata atau hanya ilusi?",
  "Mana yang lebih penting: kebebasan atau keamanan?",
  "Apakah ada kehidupan di planet lain?",
  "Apakah kita hidup dalam simulasi?",
  "Apa arti kesuksesan bagi kalian?",
  "Apakah manusia pada dasarnya baik atau jahat?",
  "Bagaimana dunia 100 tahun lagi?",
  "Apakah teknologi membuat manusia lebih dekat atau lebih jauh?",
  "Apa yang membuat sebuah karya seni dianggap indah?",
  "Mana lebih baik: jadi orang pintar atau orang bijak?",
  "Apakah takdir itu ada, atau semuanya pilihan kita sendiri?",
];

const END_TOKEN = "⛔️ Chat Ended";
const REFUSAL_RE =
  /(hard time fulfilling|something else instead|can i help you with|i can'?t (help|assist|fulfill)|i cannot (help|assist|fulfill)|as an ai\b)/i;
const END_RULE = `If the conversation has run its course (topic exhausted, going in circles, or someone said goodbye), reply with EXACTLY "${END_TOKEN}" and nothing else, in English, regardless of the chat language. Otherwise keep chatting normally.`;

const pickTopic = (used: Set<string>) => {
  let pool = TOPICS.filter((t) => !used.has(t));
  if (!pool.length) {
    used.clear();
    pool = TOPICS;
  }
  return pool[Math.floor(Math.random() * pool.length)]!;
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

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function mdToHtml(md: string): string {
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
    });
  } catch {
    return await api.sendMessage(chatId, text, { reply_parameters });
  }
}

function startTyping(api: Api, chatId: number): () => void {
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
}

async function askAI(
  prompt: string,
  system: string,
  lang: string,
  raw = false,
  allowEnd = false,
  sessionKey = "",
  urgent = false,
): Promise<string> {
  const l = getLangInfo(lang);
  const url = new URL(String(process.env["API_URL"]));

  const body = raw
    ? `${system}\n\nAnswer this: ${prompt}`
    : [
        system,
        `The other person said: "${prompt}"`,
        `Reply in ${l.name}, short casual chat style.`,
        allowEnd ? endRule(l.name, urgent) : "",
      ]
        .filter(Boolean)
        .join("\n\n");

  url.searchParams.set("prompt", body);
  url.searchParams.set("apikey", String(process.env["API_KEY"]));
  url.searchParams.set(
    "session_id",
    `${process.env["SESSION_ID"]}${sessionKey ? `-${sessionKey}` : ""}`,
  );
  //url.searchParams.set("system", system);
  //url.searchParams.set("temperature", raw ? "0.2" : "0.7");

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) throw new Error(`API error ${res.status}`);

  const json: any = await res.json();
  let text: any = json?.data ?? json;
  if (typeof text !== "string") {
    text = text?.result
      ? (text?.result?.response ??
        text?.result?.result ??
        json?.result ??
        json?.response ??
        "")
      : (text?.response ??
        text?.result ??
        json?.result ??
        json?.response ??
        "");
  }

  const clean =
    String(text)
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .trim() || "...";
  return clean.slice(0, 500);
}

async function askChat(
  prompt: string,
  system: string,
  lang: string,
  allowEnd: boolean,
  sessionKey: string,
  signal: AbortSignal,
  urgent = false,
): Promise<string | null> {
  for (let attempt = 0; attempt < 3 && !signal.aborted; attempt++) {
    const withEnd = allowEnd && attempt < 2;
    const a = await askAI(
      prompt,
      system,
      lang,
      false,
      withEnd,
      sessionKey,
      urgent,
    );
    if (!REFUSAL_RE.test(a)) return a;
    console.warn(`Refusal dari API (percobaan ${attempt + 1}):`, a);
    await abortableSleep(1500, signal);
  }
  return null;
}

export class Message {
  private static active = new Map<number, AbortController>();
  private static langs = new Map<number, string>();

  private ctx1: Context | null;
  private ctx2: Context | null;

  constructor(ctx1: Context | null, ctx2: Context | null) {
    this.ctx1 = ctx1;
    this.ctx2 = ctx2;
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
    return true;
  }

  public async handle() {
    const { ctx1, ctx2 } = this;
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
      const maxRounds = envNum("MAX_ROUNDS", 5);

      for (let round = 0; round < maxRounds && !ac.signal.aborted; round++) {
        const topic = round === 0 && custom ? custom : pickTopic(used);
        used.add(topic);

        const result = await this.runRound(
          ctx1,
          ctx2,
          chatId,
          topic,
          ac.signal,
        );
        console.log(`Ronde ${round + 1} selesai: ${result}`);
        if (result === "stopped") break;

        await abortableSleep(randomPause(), ac.signal);
      }
    } catch (err) {
      console.error("Loop error:", err);
      await ctx1.api
        .sendMessage(chatId, "Terjadi error, loop dihentikan.")
        .catch(() => {});
    } finally {
      Message.active.delete(chatId);
    }
  }

  private async runRound(
    ctx1: Context,
    ctx2: Context,
    chatId: number,
    topic: string,
    signal: AbortSignal,
  ): Promise<"ended" | "max" | "failed" | "stopped"> {
    const topicMsg = await sendMd(ctx2.api, chatId, topic);
    let lastText = topic;
    let replyTo = topicMsg.message_id;
    const maxTurns = envNum("MAX_TURNS", 10);
    const minTurns = envNum("MIN_TURNS_BEFORE_END", 4);

    for (let i = 0; i < maxTurns && !signal.aborted; i++) {
      const speaker = i % 2 === 0 ? ctx1 : ctx2;

      await abortableSleep(randomDelay(), signal);
      if (signal.aborted) break;

      const lang = Message.getLang(chatId);
      const system = systemFor(i, lang);
      const allowEnd = i >= minTurns;
      const urgent = i >= maxTurns - 2;

      const stopTyping = startTyping(speaker.api, chatId);
      try {
        const sessionKey = `${chatId}-${i % 2 === 0 ? "a" : "b"}`;
        const answer = await askChat(
          lastText,
          system,
          lang,
          allowEnd,
          sessionKey,
          signal,
          urgent,
        );
        if (signal.aborted) break;

        if (answer === null) {
          console.error("API terus menolak, ronde dilewati.");
          return "failed";
        }

        if (allowEnd && isEnded(answer)) {
          await sendMd(speaker.api, chatId, END_TOKEN, replyTo);
          return "ended";
        }

        const sent = await sendMd(speaker.api, chatId, answer, replyTo);
        lastText = answer;
        replyTo = sent.message_id;
      } finally {
        stopTyping();
      }
    }
    if (signal.aborted) return "stopped";
    await sendMd(ctx1.api, chatId, END_TOKEN, replyTo);
    return "max";
  }
}
