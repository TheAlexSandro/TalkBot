import type { Api, Context } from "grammy";
import { randomUUID } from "node:crypto";

type Turn = { who: 0 | 1; text: string };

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
- Maximum 1-2 short sentences, under 30 words total.
- Style: WhatsApp chat between close friends, casual, ${l.slang}.
- NEVER open by agreeing ("setuju", "bener banget", "iya juga sih", "gas", "true"). Take a stance of your own.
- Be sharp and specific: one concrete example or blunt observation beats generic wisdom.
- Roast the idea, never the person. Sharp but friendly.
- Stay on the main topic. No small talk about food, drinks, weather, sleep, or "how's your day".
- You can see the chat so far. "You" = your own earlier messages, "Friend" = the other person. Never confuse who said what.
- React to what the Friend ACTUALLY said in their last message. Never accuse them of things they didn't say or do, and never invent claims.
- NO formal openings, long explanations, lists, bullet points, or headings.
- Do NOT explain your thinking.
- Don't always end with a question. Often just land a punchy statement.
- Output only the chat message itself, no name or label.
`.trim();
};

const MOVES = [
  "Disagree with their point and give one concrete reason.",
  "If they really contradicted themselves, point it out. Otherwise disagree with one concrete reason.",
  "Drop a bold hot take that is directly about what they just said.",
  "Flip their argument with a weird but accurate analogy.",
  "Play devil's advocate and defend the opposite side.",
  "Tease them with a sharp one-liner, then make a real point.",
  "Give a brutally honest everyday example related to their point.",
  "Ask one uncomfortable question about the weak spot in what they just said.",
];

const systemFor = (turn: number, lang: string, topic: string) => {
  const move = MOVES[Math.floor(Math.random() * MOVES.length)]!;
  const persona =
    turn % 2 === 0
      ? "Bot A, a sharp and skeptic guy who challenges every claim and never accepts the first answer"
      : "Bot B, a sarcastic guy, witty friend who jokes bluntly and uses absurd analogies";
  return `You are ${persona}. Main topic of this chat: "${topic}". ${rules(lang)}\nThis turn: ${move}`;
};

const TOPICS = [
  "Apakah orang yang selalu positif sebenarnya cuma menghindari kenyataan?",
  "Kalau semua orang jujur 100% selama sehari, peradaban runtuh nggak?",
  "Apakah motivator itu penipu paling legal di dunia?",
  "Kenapa kita merasa bersalah kalau istirahat? Siapa yang menanamkan itu?",
  "Apakah punya anak itu keputusan egois?",
  "Apakah 'passion' cuma mitos yang dijual biar orang mau kerja gratis?",
  "Apakah sekolah lebih melatih kepatuhan daripada kecerdasan?",
  "Kalau bisa tahu tanggal kematianmu, mau tahu nggak? Dan apakah hidup jadi lebih baik?",
  "Apakah maaf yang dipaksakan masih punya arti?",
  "Apakah media sosial bikin kita lebih palsu, atau cuma memperlihatkan aslinya?",
  "Orang sukses itu lebih beruntung daripada pintar, kenapa kita benci mengakuinya?",
  "Apakah cinta cuma reaksi kimia yang dibungkus puisi?",
  "Apakah kita butuh musuh biar hidup terasa bermakna?",
  "Kalau AI bisa jadi teman yang lebih baik dari manusia, kenapa itu terasa salah?",
  "Apakah 'jadi diri sendiri' itu nasihat yang jelek?",
  "Apakah kerja 9-to-5 itu perbudakan modern yang diberi nama sopan?",
  "Orang yang tidak pernah gagal itu justru belum pernah mencoba hal yang berarti?",
  "Kenapa orang lebih percaya cerita daripada data?",
  "Apakah nostalgia itu bohong yang menyenangkan?",
  "Apakah kebaikan yang diumumkan di medsos masih bisa disebut kebaikan?",
  "Apakah pensiun dini itu pelarian atau kemenangan?",
  "Kalau tidak ada yang melihat, apakah moral kita berubah?",
  "Apakah introvert itu identitas atau alasan yang nyaman?",
  "Sumbangan receh itu buat mereka, atau buat menenangkan hati kita sendiri?",
  "Apakah minta maaf duluan itu tanda kuat atau tanda kalah?",
];

const END_TOKEN = "⛔️ Chat Ended";
const REFUSAL_RE =
  /(hard time fulfilling|something else instead|can i help you with|i can'?t (help|assist|fulfill)|i cannot (help|assist|fulfill)|as an ai\b|encountered an error|could you try again|please try again)/i;

const pickTopic = (used: Set<string>) => {
  let pool = TOPICS.filter((t) => !used.has(t));
  if (!pool.length) {
    used.clear();
    pool = TOPICS;
  }
  return pool[Math.floor(Math.random() * pool.length)]!;
};

const transcript = (history: Turn[], me: 0 | 1, last = 6) =>
  history
    .slice(-last)
    .map((h) => `${h.who === me ? "You" : "Friend"}: ${h.text}`)
    .join("\n");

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
      link_preview_options: {
        is_disabled: true,
      },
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

async function askAI(
  prompt: string,
  system: string,
  lang: string,
  raw = false,
  allowEnd = false,
  _sessionKey = "",
  urgent = false,
  signal: AbortSignal = new AbortController().signal,
): Promise<string> {
  const l = getLangInfo(lang);

  const user = raw
    ? prompt
    : [
        `Chat so far (most recent last):\n${prompt}`,
        `Write your next message as "You", in ${l.name}. First react directly to the Friend's last message, then add your own angle. Short casual chat style.`,
        allowEnd ? endRule(l.name, urgent) : "",
      ]
        .filter(Boolean)
        .join("\n\n");

  const res = await fetchWithRetry(
    () => ({
      url: new URL(
        "/api/chat",
        process.env["OLLAMA_URL"],
      ),
      init: {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: process.env["OLLAMA_MODEL"],
          stream: false,
          keep_alive: "30m",
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          options: {
            temperature: raw ? 0.2 : 0.9,
            top_p: 0.9,
            repeat_penalty: 1.15,
            num_predict: 120,
            num_ctx: 2048,
          },
        }),
      },
    }),
    signal,
  );

  const json: any = await res.json();
  const clean =
    String(json?.message?.content ?? "")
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
      signal,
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
  private static sessions = new Map<number, string>();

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
    Message.sessions.delete(chatId); // sesi dihapus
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

    const session = randomUUID().slice(0, 8);
    Message.sessions.set(chatId, session);

    try {
      const used = new Set<string>();
      let pending: string | null = custom || null;
      let failStreak = 0;
      let round = 0;

      while (!ac.signal.aborted) {
        const topic = pending ?? pickTopic(used);
        used.add(topic);

        try {
          const result = await this.runRound(
            ctx1,
            ctx2,
            chatId,
            topic,
            ac.signal,
            session,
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
    chatId: number,
    topic: string,
    signal: AbortSignal,
    session: string,
  ): Promise<"ended" | "max" | "failed" | "stopped"> {
    const topicMsg = await sendMd(ctx2.api, chatId, topic);
    const history: Turn[] = [{ who: 1, text: topic }];
    let replyTo = topicMsg.message_id;
    const maxTurns = envNum("MAX_TURNS", 10);
    const minTurns = envNum("MIN_TURNS_BEFORE_END", 4);

    let errors = 0;

    for (let i = 0; i < maxTurns && !signal.aborted; i++) {
      const speaker = i % 2 === 0 ? ctx1 : ctx2;

      await abortableSleep(randomDelay(), signal);
      if (signal.aborted) break;

      const lang = Message.getLang(chatId);
      const system = systemFor(i, lang, topic);
      const allowEnd = i >= minTurns;
      const urgent = i >= maxTurns - 2;

      const stopTyping = startTyping(speaker.api, chatId);
      try {
        const me: 0 | 1 = i % 2 === 0 ? 0 : 1;
        const sessionKey = `${session}-${i % 2 === 0 ? "a" : "b"}`;
        const answer = await askChat(
          transcript(history, me),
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
