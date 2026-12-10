import "dotenv/config";

import { Bot, type Context } from "grammy";
import express from "express";
import { Message, ROLES, type Role } from "./Handlers/Message.js";
import { ROLE_NAME, LANGS } from "./Data/data.js";

const bot1 = new Bot(String(process.env["BOT_1"]));
const bot2 = new Bot(String(process.env["BOT_2"]));
const bot3 = new Bot(String(process.env["BOT_3"]));
const bot4 = new Bot(String(process.env["BOT_4"]));
const bot5 = new Bot(String(process.env["BOT_5"]));
const bots = [bot1, bot2, bot3, bot4, bot5];
const app = express();

const ADMINS = new Set(
  String(process.env["ADMIN"] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isSafeInteger(n)),
);

if (ADMINS.size === 0) {
  console.warn("ADMIN belum diset di .env, semua command akan ditolak.");
}

const isAdmin = (ctx: Context) => !!ctx.from && ADMINS.has(ctx.from.id);
for (const b of bots) {
  b.use(async (ctx, next) => {
    if (isAdmin(ctx)) return next();
  });

  b.use(async (ctx, next) => {
    if (ctx.chat?.type === "private" && ctx.message?.text?.startsWith("/start"))
      return next();
  });
}

type Slots = Record<Role, Context | null>;
const pending = new Map<string, Slots>();

function register(role: Role, ctx: Context) {
  ctx.deleteMessage().catch(() => {});
  if (!ctx.chat || !ctx.message) return;
  const key = `${ctx.chat.id}:${ctx.message.message_id}`;

  const isNew = !pending.has(key);
  const entry: Slots = pending.get(key) ?? {
    a: null,
    b: null,
    c: null,
    d: null,
    e: null,
  };
  entry[role] = ctx;
  pending.set(key, entry);

  if (ROLES.every((r) => entry[r])) {
    pending.delete(key);
    new Message(entry).handle();
    return;
  }

  if (isNew) {
    setTimeout(() => {
      if (pending.get(key) !== entry) return;
      pending.delete(key);
      const missing = ROLES.filter((r) => !entry[r]).map((r) => ROLE_NAME[r]);
      console.warn(`/chat batal, tidak diterima oleh: ${missing.join(", ")}`);
      entry.a
        ?.reply(
          `/chat batal, bot ini tidak menerima perintah: ${missing.join(", ")}. Ketik /cek untuk memeriksa.`,
        )
        .catch(() => {});
    }, 10_000);
  }
}

bot1.command("chat", (ctx) => register("a", ctx));
bot2.command("chat", (ctx) => register("b", ctx));
bot3.command("chat", (ctx) => register("c", ctx));
bot4.command("chat", (ctx) => register("d", ctx));
bot5.command("chat", (ctx) => register("e", ctx));

bot1.command("sloop", async (ctx) => {
  const ok = Message.stop(ctx.chat.id);
  await ctx.reply(ok ? "Loop dihentikan." : "Tidak ada loop yang berjalan.");
});

bot1.command("slang", async (ctx) => {
  const code = String(ctx.match ?? "")
    .trim()
    .toLowerCase();
  const current = Message.getLang(ctx.chat.id);

  if (!code) {
    const list = Object.entries(LANGS)
      .map(
        ([k, v]) =>
          `• <code>${k}</code> — ${v.label}${k === current ? " ✅" : ""}`,
      )
      .join("\n");
    await ctx.reply(
      `Bahasa saat ini: <b>${LANGS[current]!.label}</b>\n\n${list}\n\nGanti: <code>/slang en</code>`,
      {
        parse_mode: "HTML",
      },
    );
    return;
  }

  if (!Message.setLang(ctx.chat.id, code)) {
    await ctx.reply(
      `Kode bahasa "${code}" tidak dikenal. Ketik /slang untuk melihat daftar.`,
    );
    return;
  }
  await ctx.reply(`Bahasa diganti ke <b>${LANGS[code]!.label}</b>.`, {
    parse_mode: "HTML",
  });
});

const allBots = [
  { name: "claude", bot: bot1 },
  { name: "musang", bot: bot2 },
  { name: "gajah", bot: bot3 },
  { name: "gerald", bot: bot4 },
  { name: "sona", bot: bot5 },
];

for (const { bot } of allBots) {
  bot
    .chatType("private")
    .command("start", (ctx) =>
      ctx.reply(
        `Sorry, I'm not a real bot, they just made me for backward compatibility. I can't really answer any questions.`,
        { parse_mode: "HTML" },
      ),
    );
}

bot1.command("cek", async (ctx) => {
  const chatId = ctx.chat.id;
  const cmdId = ctx.message!.message_id;
  const lines: string[] = [];

  for (const { name, bot } of allBots) {
    try {
      const me = await bot.api.getMe();
      const m = await bot.api.getChatMember(chatId, me.id);
      lines.push(
        `${name} (@${me.username}): baca semua pesan = ${me.can_read_all_group_messages ? "YA" : "TIDAK (privacy mode ON)"}, status = ${m.status}`,
      );
    } catch (e) {
      lines.push(`${name}: gagal cek setting (${(e as Error).message})`);
    }
  }

  let probeId = 0;
  try {
    const probe = await bot1.api.sendMessage(
      chatId,
      "tes reply (pesan dari claude)",
    );
    probeId = probe.message_id;
  } catch (e) {
    lines.push(`claude gagal kirim pesan tes: ${(e as Error).message}`);
  }

  for (const { name, bot } of allBots) {
    const tests: [string, number][] = [["pesan manusia", cmdId]];
    if (probeId && name !== "claude") tests.push(["pesan claude", probeId]);
    for (const [label, id] of tests) {
      try {
        await bot.api.sendMessage(
          chatId,
          `tes reply dari ${name} ke ${label}`,
          {
            reply_parameters: { message_id: id },
            disable_notification: true,
          },
        );
        lines.push(`reply ${name} -> ${label}: OK`);
      } catch (e) {
        lines.push(
          `reply ${name} -> ${label}: GAGAL (${(e as Error).message})`,
        );
      }
    }
  }

  await ctx.reply(lines.join("\n"));
});

bots.forEach((b, i) => b.catch((e) => console.error(`bot${i + 1}:`, e)));
for (const b of bots) b.start();

app.get("/", (_req, res) => res.send("OK"));
app.listen(3000, () => {
  console.log("OK");
});
