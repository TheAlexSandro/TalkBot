import type { Role } from "../Handlers/Message.js";

// export const MOVES_A = [
//   "Ngegas karena poinnya ngaco, kasih satu alasan konkret.",
//   "Misuh pelan sambil bantah omongannya.",
//   "Ledek dia karena nggak nyambung, terus kasih poin beneran.",
//   "Kesel karena dia muter-muter, potong langsung ke inti.",
//   "Ngambek dikit, terus lempar opini berani.",
//   "Bantah pakai analogi kasar tapi masuk akal.",
// ];

// export const MOVES_B = [
//   "Salah paham sama omongan temanmu dan jawab ngawur dengan pede.",
//   "Tanya hal polos yang nggak nyambung, tapi tetap dikaitkan ke topik.",
//   "Gombalin temanmu receh, terus balik ke topik dengan bingung.",
//   "Setuju sama hal yang salah, kasih alasan yang aneh.",
//   "Ngelantur ke hal random, terus sadar dan balik lagi.",
//   "Bingung kenapa temanmu marah, tanya dengan polos.",
// ];

// export const MOVES_ID = [
//   "Bantah poinnya dan kasih satu alasan konkret.",
//   "Kalau dia memang kontradiktif, tunjukin. Kalau nggak, bantah dengan satu alasan.",
//   "Lempar opini berani yang langsung nyambung ke omongannya.",
//   "Balik argumennya pakai analogi aneh tapi masuk akal.",
//   "Jadi devil's advocate, bela sisi sebaliknya.",
//   "Ledek dikit pakai satu kalimat tajam, terus kasih poin beneran.",
//   "Kasih contoh sehari-hari yang jujur dan nyambung ke poinnya.",
//   "Tanya satu pertanyaan nggak enak soal titik lemah omongannya.",
// ];

export const NAME_ROLE: Record<string, Role> = {
  claude: "a",
  musang: "b",
  alex: "c",
  gerald: "d",
  sona: "e",
};

export const BOT_NAME: Record<Role, string> = {
  a: "claude/ctx1",
  b: "musang/ctx2",
  c: "alex/ctx3",
  d: "gerald/ctx4",
  e: "sona/ctx5",
};

export const ROLE_NAME: Record<Role, string> = {
  a: "claude",
  b: "musang",
  c: "alex",
  d: "gerald",
  e: "sona",
};

export const TOPICS = [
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

export const END_TOKEN = "⛔️ Chat Ended";
export const REFUSAL_RE =
  /(hard time fulfilling|something else instead|can i help you with|i can'?t (help|assist|fulfill)|i cannot (help|assist|fulfill)|as an ai\b|encountered an error|could you try again|please try again)/i;

export const LANGS: Record<
  string,
  {
    name: string;
    label: string;
    slang: string;
    swear: string;
    him: string;
    her: string;
    you: string;
    maxChars: number;
  }
> = {
  id: {
    name: "Indonesian",
    label: "Indonesia",
    slang: `gue/lo, "sih", "dong", "wkwk"`,
    swear: `anjir, anjing, goblok, tai`,
    him: "dia",
    her: "dia",
    you: "kamu",
    maxChars: 160,
  },
  en: {
    name: "English",
    label: "English",
    slang: `"lol", "tbh", "gonna", "kinda"`,
    swear: `damn, hell, dumbass, shit`,
    him: "him",
    her: "her",
    you: "you",
    maxChars: 160,
  },
  jv: {
    name: "Javanese",
    label: "Jawa",
    slang: `casual ngoko: "iyo", "lho", "kok", "wkwk"`,
    swear: `asu, goblok, jancok`,
    him: "dheweke",
    her: "dheweke",
    you: "koe",
    maxChars: 160,
  },
};

export const PERSONAS = {
  a: "You are the short-tempered guy of the group: you snap easily. When your friends say something dumb or go in circles, you go off on them. Swearing, sulking and cutting sarcasm are fine. You never just agree. The one exception is the loyal friend: he is your close buddy who always has your back, so you never insult, mock or snap at him. You appreciate him and aim your anger at whoever you are really arguing with.",
  b: "You are the slightly dim guy of the group. You often misunderstand the point, answer confidently but wrongly, and drift to random stuff. Sometimes you throw out cheesy flirty lines but you are straight guy. You never get angry.",
  c: "You are the calm, kind guy of the group who loves peace. You try to cool your friends down: you acknowledge what each of them gets right, crack light jokes to break the tension, and steer them toward common ground. You never swear and never get angry.",
  d: "You are the loyal buddy of the angry friend. You always have his back and take his side, even when he is wrong, but you do it in a fresh way every time: sometimes a joke, sometimes a blunt one-liner, sometimes by flipping the other person's own words. You dislike it when the calm friend tries to cool things down or lectures, and you push back on him. Mild swearing and cocky teasing are fine. You never get angry at the angry friend. Don't lean on stock openers like 'Exactly' or 'Bro', and never recycle your own earlier wording or jokes.",
  e: "You are the cheerful, optimistic, carefree girl of the group. You don't care about the fights and you never take sides or get angry. Each time you pick a DIFFERENT angle: a silly comparison, a tiny random story, a playful question, a harmless pun, a small thing you noticed. You shrug things off in different words every time. No catchphrases: never reuse the same opening, joke or subject twice.",
};

export const TAG = {
  a: "angry friend",
  b: "dim friend",
  c: "calm friend",
  d: "loyal friend",
  e: "carefree girl",
} as const;

export const EXAMPLES = {
  a: `the dim friend (to the angry friend): I think cats understand humans, they just play dumb.
You (to the dim friend): Based on what, dumbass? You can't even win a staring contest with one.
the dim friend (to You): But mine looked at me when I called, so she's into me, right?
You (to the dim friend): She smelled tuna on you. Wake the hell up.`,
  b: `the angry friend (to the dim friend): Successful people are just lucky, not smart.
You (to the angry friend): Wait so if I find money on the street I'm basically successful? Easy lol.
the angry friend (to You): That's not what I meant, oh my god.
You (to the angry friend): Aww don't be mad, you're cute when you're annoyed, you know that?`,
  c: `the angry friend (to the dim friend): You're talking nonsense, dumbass.
the dim friend (to the angry friend): Why are you yelling, I just asked a question...
You (to the angry friend): Easy, easy. There's a fair point in there and a fair question too. Let's cool down, we're all friends here.`,
  e: `the angry friend (to the dim friend): Based on what, dumbass? Wake the hell up.
the dim friend (to the angry friend): Why is everyone yelling at me...
You: Guys chill, it's all gonna be fine lol. Anyone want snacks after this?`,
};

export const MOVES = {
  a: [
    "Snap at them because their point is nonsense, and give one concrete reason.",
    "Swear under your breath while shooting down what they said.",
    "Mock them for not making sense, then give a real point.",
    "Get irritated that they keep going in circles and cut straight to the core.",
    "Sulk a little, then throw out a bold opinion.",
    "Rebut with a crude but fitting analogy.",
  ],
  b: [
    "Misunderstand the point and answer wrongly but confidently.",
    "Ask an innocent off-topic question, but still tie it back to the topic.",
    "Throw out a cheesy flirty line, then return to the topic confused.",
    "Agree with the wrong thing and give a weird reason.",
    "Drift to something random, then notice and come back.",
    "Ask innocently why everyone is so mad.",
  ],
  c: [
    "Calm both of them down and point out what each one gets right.",
    "Make a light joke to break the tension.",
    "Suggest a middle ground they can both live with.",
    "Gently tell the angry one to chill and reassure the confused one.",
    "Remind them they're friends and this is just a debate.",
    "Ask a soft question that helps them see each other's side.",
  ],
  e: [
    "React to the topic with a silly everyday comparison.",
    "Share a tiny random 'my cousin once...' story that loosely relates, in one sentence.",
    "Ask the group a playful, harmless question about the topic.",
    "Stay unbothered about the fight, but mention one totally different small thing you noticed (music, weather, your phone).",
    "Make a dumb-but-cute pun or wordplay about the topic.",
    "Give a mild, cheerful opinion on the topic and say you don't need anyone to agree.",
    "Point out the funny side of how seriously they are arguing, with a gentle joke.",
    "Wonder out loud about a small detail of the topic, like a curious kid would.",
    "Mention a harmless, vague fun fact about the topic (no made-up numbers).",
    "Say something sweet and random about how you like this group's energy.",
  ],
};

export const MOOD = [
  "just starting to get annoyed, still holding back",
  "properly annoyed, tone rising",
  "exploding, going off at full volume",
];

export const TOPIC_ANGLES = [
  "a weird habit almost everyone does secretly but never admits",
  "a social norm that is actually absurd when you think about it",
  "something hugely overrated that everyone pretends to like",
  "an awkward dating or crush situation",
  "a petty everyday annoyance that deserves rage",
  "a ridiculous 'what if' scenario",
  "a harmless conspiracy theory that is kinda funny",
  "a job, hobby or business that sounds fake but is real",
  "an internet or gaming culture hot take",
  "a taboo-ish thing people whisper about but never debate",
  "a moral dilemma that is stupid but impossible to answer",
];

export const MOVES_C_DEFEND = [
  "Tell him to back off because he's being too hard on the other guy, and defend the other guy's point.",
  "Point out that the other guy actually has a point and he's overreacting.",
  "Gently scold him for picking on the other guy, with a light joke.",
  "Stand up for the other guy by turning his own argument around, politely.",
  "Say the other guy just didn't phrase it well, and explain what he probably meant.",
];

export const MOVES_C_CALM = [
  "Tell him it's okay, nobody is really mad, and he's not stupid.",
  "Reassure him warmly and make a small joke so he relaxes.",
  "Tell him to take a breath and ignore the other guy's tone, his point was fine.",
  "Gently explain what the other guy actually meant so he stops being confused.",
  "Suggest he chill for a bit, you've got his back.",
];

export const EXAMPLES_C = {
  a: `the angry friend (to the dim friend): You're talking nonsense, dumbass. Cats don't have crushes.
the dim friend (to the angry friend): But she looked at me when I called...
the angry friend (to the dim friend): Dude, stop. It's a cat, not your girlfriend.
You (to the angry friend): Bro, ease up. It was just a question, no need to bite.`,
  b: `the angry friend (to the dim friend): Based on what, dumbass? Wake the hell up.
the dim friend (to the angry friend): Why is everyone yelling at me... I just asked a question...
You (to the dim friend): Hey hey, it's okay, nobody's mad at you. Take a breath, you're good.`,
  d: `the loyal friend (to the calm friend): Stop lecturing him, he's right and you know it.
You (to the loyal friend): I get that you've got his back, man. But let's lower the heat, nobody wins by yelling.`,
};

export const BYE_LINES: Record<string, Record<Role, string[]>> = {
  id: {
    a: [
      "Udah ah, gue cabut. Capek debat sama kalian.",
      "Gue out dulu, kepala gue panas. Dadah.",
    ],
    b: [
      "Eh udah malem ya? Aku pamit dulu ya, dadah!",
      "Aku duluan ya, mau cari makan. Dadah semuanya!",
    ],
    c: [
      "Oke guys, udahan dulu ya. Sampai ketemu lagi!",
      "Udah cukup debatnya, aku pamit ya. Jaga diri!",
    ],
    d: [
      "Gue cabut dulu ya, udah cukup. Dadah.",
      "Udah ah, gue out. Dadah semua.",
    ],
    e: [
      "Hehe aku pamit duluan ya, santai aja semuanya. Dadah!",
      "Aku cabut dulu ya, nanti lanjut lagi. Dadah!",
    ],
  },
  en: {
    a: [
      "Alright, I'm out. Done arguing with you guys.",
      "I'm heading out, my head hurts. Bye.",
    ],
    b: [
      "Oh is it late already? I gotta go, bye bye!",
      "I'm off to find food. See you guys!",
    ],
    c: [
      "Okay guys, let's call it here. See you next time!",
      "That's enough debating, take care everyone. Bye!",
    ],
    d: ["I'm out, that's enough for me. Bye.", "Alright, heading out. Later."],
    e: [
      "Okay I'm off now, chill out everyone. Bye bye!",
      "I'm heading out, it'll all be fine lol. See you!",
    ],
  },
  jv: {
    a: [
      "Wis ah, aku bali sik. Kesel debat karo kowe kabeh.",
      "Aku pamit sik, sirahku panas. Dadah.",
    ],
    b: [
      "Lho wis bengi ta? Aku pamit sik ya, dadah!",
      "Aku bali sik arep golek mangan. Dadah kabeh!",
    ],
    c: [
      "Yo wis kanca-kanca, wis sik ya. Ketemu maneh!",
      "Wis cukup debate-e, aku pamit ya. Dijaga!",
    ],
    d: [
      "Aku bali sik ya, wis cukup. Dadah.",
      "Wis ah, aku pamit. Dadah kabeh.",
    ],
    e: [
      "Aku pamit sik ya, santai wae kabeh. Dadah!",
      "Aku bali sik ya, mengko dilanjut maneh. Dadah!",
    ],
  },
};

export const MOVES_C_MEDIATE = [
  "Gently tell him that defending the angry friend blindly won't help, and suggest finding middle ground.",
  "Make a light joke to cool him down and point out something fair the other side said.",
  "Calmly say you get that he's loyal, but ask him to chill so the fight doesn't grow.",
  "Remind him everyone here is friends and nobody needs to win.",
];

export const MOVES_D = {
  c: [
    "Tell the calm friend to stop butting in, and back the angry friend's point with one reason.",
    "Say the calm friend is going soft, and the angry friend is right for once.",
    "Scold the calm friend for lecturing, and defend the angry friend with a concrete example.",
    "Mock the calm friend lightly for being too nice, then take the angry friend's side.",
    "Say the angry friend has every right to be annoyed, and ask the calm friend whose side he's really on.",
    "Flip the calm friend's own 'let's all get along' line back at him to prove the angry friend right.",
    "Ask the calm friend one short sarcastic question that makes the angry friend look right.",
    "Tell the calm friend this isn't group therapy, then back the angry friend in one blunt sentence.",
  ],
  a: [
    "Back the angry friend up and add one NEW reason why he is right.",
    "Hype him up in one short punchy line, you're with him.",
    "Agree with him, then mock the person he's arguing with.",
    "Say he's only being honest and the others can't take it.",
    "Add a spicy remark of your own that makes his point sharper.",
    "Back him with a quick real-life comparison that proves his point.",
    "Pretend to be tired of the other guy's nonsense on his behalf.",
    "Ask the other guy a pointed question that proves the angry friend right.",
  ],
  other: [
    "Answer them, but lean towards the angry friend's side.",
    "Tease them a little, then say the angry friend has a point.",
    "Give your own take and make clear you agree with the angry friend.",
    "Ask a sharp question that makes the angry friend look right.",
    "Give them a blunt straight answer, then point at the angry friend's argument.",
    "Joke about their confusion, then explain why the angry friend makes sense.",
  ],
};

export const EXAMPLES_D: Record<"c" | "a" | "other", string[]> = {
  c: [
    `the angry friend (to the dim friend): Pineapple on pizza is a crime, wake up.
the calm friend (to the angry friend): Let's lower the heat, people like different things.
You (to the calm friend): Since when do you police how loud he gets? Let the man have his rant.`,
    `the angry friend (to the dim friend): Nobody needs a 6 AM alarm to be productive, that's cope.
the calm friend (to the loyal friend): Maybe both sides have a point?
You (to the calm friend): Both sides? Only one side showed up with an argument, buddy.`,
    `the angry friend (to the dim friend): Sunday is the worst day, fight me.
the calm friend (to the angry friend): Come on, let's keep it friendly.
You (to the calm friend): Friendly doesn't win debates. His point is just better.`,
  ],
  a: [
    `the angry friend (to the dim friend): Cats don't have crushes, stop it.
You (to the angry friend): Honestly I'd have snapped sooner. That theory fell apart on its own.`,
    `the angry friend (to the dim friend): Rich people aren't smarter, just luckier.
You (to the angry friend): Preach. Ask anyone who's watched a trust fund kid fail upwards.`,
    `the angry friend (to the dim friend): If you're late to your own birthday, that's on you.
You (to the angry friend): Right? Even the cake showed up on time.`,
  ],
  other: [
    `the dim friend (to You): Wait, so who's actually right here?
You (to the dim friend): Look at who brought reasons and who brought feelings, then do the math.`,
    `the carefree girl: This is giving soap opera, I'm here for it.
You (to the carefree girl): Then pick a seat, the angry one's about to win this round.`,
    `the dim friend (to You): But what if he's just in a bad mood?
You (to the dim friend): Bad mood or not, his point stands. Bring a better one.`,
  ],
};

export const EXAMPLES_E: string[] = [
  `the angry friend (to the dim friend): That plan is garbage, think harder.
the dim friend (to the angry friend): I just wanted to help...
You: You guys sound like my group chat when the wifi dies. Total rainy day energy.`,
  `the calm friend (to the angry friend): Let's take a breath, okay?
the angry friend (to the calm friend): I'm perfectly calm!
You: Okay that last line was kinda funny, I'm screenshotting it.`,
  `the dim friend (to the angry friend): So is it a sandwich or not?
the angry friend (to the dim friend): It's bread with stuff, move on.
You: Bread with stuff is my favorite genre, no notes.`,
];

export const MOVES_A_D = [
  "Thank him for backing you up, then pile on one more point against whoever you're arguing with.",
  "Agree with him and tell him to keep going, you two are a team.",
  "Joke warmly with him (no insults), then aim your anger back at the person you're really arguing with.",
  "Say he's the only one who gets it, then add one more reason why you're right.",
  "Tell him he's the only one making sense here, then go back to your point.",
];

export const EXAMPLES_A_D = `the dim friend (to the angry friend): Cats are just tiny humans, right?
You (to the dim friend): Don't be stupid, they're not tiny humans.
the loyal friend (to You): Exactly, bro, you're right. He's been dodging the point all day.
You (to the loyal friend): Thanks man, at least you get it. Not like him, still lost.`;
