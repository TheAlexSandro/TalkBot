import "dotenv/config";

import { Bot, type Context } from "grammy";
import express from "express";
import { Message } from "./Handlers/Message.js";
import { LANGS } from "./Data/data.js";

const bot1 = new Bot(String(process.env["BOT_1"]));
const bot2 = new Bot(String(process.env["BOT_2"]));
const bot3 = new Bot(String(process.env["BOT_3"]));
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
bot1.use(async (ctx, next) => {
  if (isAdmin(ctx)) return next();
});

bot2.use(async (ctx, next) => {
  if (isAdmin(ctx)) return next();
});

bot3.use(async (ctx, next) => {
  if (isAdmin(ctx)) return next();
});

const pending = new Map<
  string,
  { ctx1: Context | null; ctx2: Context | null; ctx3: Context | null }
>();

function register(slot: "ctx1" | "ctx2" | "ctx3", ctx: Context) {
  try {
    ctx.deleteMessage();
  } catch {}
  if (!ctx.chat || !ctx.message) return;
  const key = `${ctx.chat.id}:${ctx.message.message_id}`;

  const entry = pending.get(key) ?? { ctx1: null, ctx2: null, ctx3: null };
  entry[slot] = ctx;
  pending.set(key, entry);

  if (entry.ctx1 && entry.ctx2 && (!bot3 || entry.ctx3)) {
    pending.delete(key);
    new Message(entry.ctx1, entry.ctx2, entry.ctx3).handle();
  } else {
    setTimeout(() => pending.delete(key), 10_000);
  }
}

bot1.command("chat", (ctx) => register("ctx1", ctx));
bot2.command("chat", (ctx) => register("ctx2", ctx));
bot3.command("chat", (ctx) => register("ctx3", ctx));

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
      `Kode bahasa "${code}" tidak dikenal. Ketik /lang untuk melihat daftar.`,
    );
    return;
  }
  await ctx.reply(`Bahasa diganti ke <b>${LANGS[code]!.label}</b>.`, {
    parse_mode: "HTML",
  });
});

bot1.catch((e) => console.error("bot1:", e));
bot2.catch((e) => console.error("bot2:", e));
bot3.catch((e) => console.error("bot3:", e));

bot1.start();
bot2.start();
bot3.start();

app.get("/", (_req, res) => res.send("OK"));
app.listen(3000, () => {
  console.log("OK");
});
