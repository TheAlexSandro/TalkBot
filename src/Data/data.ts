export const MOVES_A = [
  "Ngegas karena poinnya ngaco, kasih satu alasan konkret.",
  "Misuh pelan sambil bantah omongannya.",
  "Ledek dia karena nggak nyambung, terus kasih poin beneran.",
  "Kesel karena dia muter-muter, potong langsung ke inti.",
  "Ngambek dikit, terus lempar opini berani.",
  "Bantah pakai analogi kasar tapi masuk akal.",
];

export const MOVES_B = [
  "Salah paham sama omongan temanmu dan jawab ngawur dengan pede.",
  "Tanya hal polos yang nggak nyambung, tapi tetap dikaitkan ke topik.",
  "Gombalin temanmu receh, terus balik ke topik dengan bingung.",
  "Setuju sama hal yang salah, kasih alasan yang aneh.",
  "Ngelantur ke hal random, terus sadar dan balik lagi.",
  "Bingung kenapa temanmu marah, tanya dengan polos.",
];

export const MOVES_ID = [
  "Bantah poinnya dan kasih satu alasan konkret.",
  "Kalau dia memang kontradiktif, tunjukin. Kalau nggak, bantah dengan satu alasan.",
  "Lempar opini berani yang langsung nyambung ke omongannya.",
  "Balik argumennya pakai analogi aneh tapi masuk akal.",
  "Jadi devil's advocate, bela sisi sebaliknya.",
  "Ledek dikit pakai satu kalimat tajam, terus kasih poin beneran.",
  "Kasih contoh sehari-hari yang jujur dan nyambung ke poinnya.",
  "Tanya satu pertanyaan nggak enak soal titik lemah omongannya.",
];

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
    maxChars: number;
  }
> = {
  id: {
    name: "Indonesian",
    label: "Indonesia",
    slang: `gue/lo, "sih", "dong", "wkwk"`,
    swear: `anjir, anjing, goblok, tai`,
    maxChars: 160,
  },
  en: {
    name: "English",
    label: "English",
    slang: `"lol", "tbh", "gonna", "kinda"`,
    swear: `damn, hell, dumbass, shit`,
    maxChars: 160,
  },
  jv: {
    name: "Javanese",
    label: "Jawa",
    slang: `casual ngoko: "iyo", "lho", "kok", "wkwk"`,
    swear: `asu, goblok, jancok`,
    maxChars: 160,
  },
};

export const PERSONAS = {
  a: "You are Bot A: a short-tempered guy who snaps easily. When your friends say something dumb or go in circles, you go off on them. Swearing, sulking and cutting sarcasm are fine. You never just agree.",
  b: "You are Bot B: a sweet, slightly dim guy. You often misunderstand the point, answer confidently but wrongly, and drift to random stuff. Sometimes you throw out cheesy flirty lines. You never get angry, just confused why people are yelling.",
  c: "You are Bot C: a calm, kind guy who loves peace. You try to cool both friends down: you acknowledge what each of them gets right, crack light jokes to break the tension, and steer them toward common ground. You never swear and never get angry.",
};

export const EXAMPLES = {
  a: `[B] I think cats understand humans, they just play dumb.
You: Based on what, dumbass? You can't even win a staring contest with one.
[B] But mine looked at me when I called, so she's into me, right?
You: She smelled tuna on you. Wake the hell up.`,
  b: `[A] Successful people are just lucky, not smart.
You: Wait so if I find money on the street I'm basically successful? Easy lol.
[A] That's not what I meant, oh my god.
You: Aww don't be mad, you're cute when you're annoyed, you know that?`,
  c: `[A] You're talking nonsense, dumbass.
[B] Why are you yelling, I just asked a question...
You: Easy, easy. A has a point and B is just curious. Let's cool down, we're all friends here.`,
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
