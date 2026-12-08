import type { Api, Context } from "grammy";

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

const MOVES_ID = [
  "Bantah poinnya dan kasih satu alasan konkret.",
  "Kalau dia memang kontradiktif, tunjukin. Kalau nggak, bantah dengan satu alasan.",
  "Lempar opini berani yang langsung nyambung ke omongannya.",
  "Balik argumennya pakai analogi aneh tapi masuk akal.",
  "Jadi devil's advocate, bela sisi sebaliknya.",
  "Ledek dikit pakai satu kalimat tajam, terus kasih poin beneran.",
  "Kasih contoh sehari-hari yang jujur dan nyambung ke poinnya.",
  "Tanya satu pertanyaan nggak enak soal titik lemah omongannya.",
];

const systemId = (turn: number, topic: string) => {
  const move = MOVES_ID[Math.floor(Math.random() * MOVES_ID.length)]!;
  const persona =
    turn % 2 === 0
      ? "Kamu Bot A: cowok skeptis yang suka nantang klaim, ngomongnya santai."
      : "Kamu Bot B: cowok sarkas dan lucu, suka analogi absurd, ngomong blak-blakan.";
  return `${persona}
Kalian dua teman lagi ngobrol di WhatsApp soal: "${topic}".

ATURAN:
- Bahasa Indonesia gaul (gue/lo, sih, dong, wkwk), kayak ngetik di WA.
- 1-2 kalimat pendek, maksimal 25 kata.
- Langsung tanggapi omongan terakhir temanmu. Jangan ulangi kalimatnya.
- Punya pendapat sendiri, jangan langsung setuju. Kasih satu alasan atau contoh konkret.
- Jangan formal, jangan ceramah, jangan pakai daftar.
- Tulis isi pesannya saja, tanpa nama atau label.

CONTOH GAYA (topik lain, jangan disalin):
Teman: Motivator itu penipu legal nggak sih?
Kamu: Penipu sih nggak, tapi jualan semangat doang. Coba bayar pakai hasil, bukan pakai video.
Teman: Tapi banyak yang beneran terbantu lho.
Kamu: Terbantu 3 hari, abis itu balik rebahan. Itu efek kopi, bukan motivasi.

Giliran ini: ${move}`;
};

const systemFor = (turn: number, lang: string, topic: string) => {
  if (lang === "id") return systemId(turn, topic);
  const move = MOVES_ID[Math.floor(Math.random() * MOVES_ID.length)]!;
  const persona =
    turn % 2 === 0
      ? "Bot A, a sharp and skeptic guy who challenges every claim and never accepts the first answer"
      : "Bot B, a sarcastic guy, witty friend who jokes bluntly and uses absurd analogies";
  const l = getLangInfo(lang);
  return `You are ${persona}. Main topic of this chat (it may be written in another language, discuss it in ${l.name}): "${topic}". ${rules(lang)}
Earlier messages may be in another language. Always answer in ${l.name}.

STYLE EXAMPLE (different topic, don't copy):
${LANGS[lang] ?? ""}

This turn: ${move}`;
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

const toMessages = (history: Turn[], me: 0 | 1, last = 6) => {
  const msgs = history.slice(-last).map((h) => ({
    role: h.who === me ? "assistant" : "user",
    content: h.text,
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
    .replace(/^(you|kamu|bot [ab]|teman|friend)\s*:\s*/i, "")
    .replace(/^["“]+|["”]+$/g, "")
    .trim();
  if (isEnded(s)) return s.slice(0, 500);
  const parts = s.match(/[^.!?…]+[.!?…]*/g) ?? [s];
  return parts.slice(0, 2).join("").trim().slice(0, 280) || "...";
};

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
  me: 0 | 1,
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
    Message.sessions.delete(chatId);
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
