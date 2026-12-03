/**
 * Demo articles for the women's health topic pages (owner's request, 2026-12-03):
 * published WOMEN health tips with a `womensTopic`, written by the demo admin and
 * credited to demo doctors. Called from seed-demo-data.ts, and on its own by
 * seed-womens-topics.ts (adds them without touching other demo data). Never run
 * against production (both scripts refuse).
 *
 * The text is general health education in plain Bangla; every article sends people
 * to a doctor for their own case.
 */
import type { PrismaService } from '../../src/core/prisma/prisma.service.js';
import type { WomensTopic } from '../../src/shared-contracts/content.contract.js';
import { PROVIDER_DEMO_EMAILS } from './seed-doctors-demo.js';

interface TopicTip {
  topic: WomensTopic;
  title: string;
  body: string;
  byDoctor?: string;
  daysAgo: number;
}

const GYNAE = PROVIDER_DEMO_EMAILS.sabrina;
const NUTRITIONIST = PROVIDER_DEMO_EMAILS.shirin;
const MEDICINE = PROVIDER_DEMO_EMAILS.farhana;

export const WOMENS_TOPIC_TIPS: TopicTip[] = [
  // পিরিয়ড ও হরমোন
  {
    topic: 'PERIOD',
    title: 'পিরিয়ডের সময় পরিচ্ছন্নতা',
    body:
      'প্যাড বা কাপড় অন্তত ৪–৬ ঘণ্টা পরপর বদলান, রক্তপাত বেশি হলে আরও আগে। কাপড় ব্যবহার করলে সাবান দিয়ে ধুয়ে রোদে শুকিয়ে নিন; স্যাঁতসেঁতে কাপড় থেকে সংক্রমণ হতে পারে। প্রতিদিন গোসল করুন আর পরিষ্কার পানি দিয়ে বাইরের অংশ ধুয়ে নিন; ভেতরে সাবান বা স্প্রে দেবেন না। চুলকানি, দুর্গন্ধ বা অস্বাভাবিক স্রাব হলে ডাক্তার দেখান।',
    byDoctor: GYNAE,
    daysAgo: 2,
  },
  {
    topic: 'PERIOD',
    title: 'PCOS: লক্ষণগুলো চিনে নিন',
    body:
      'PCOS (পলিসিস্টিক ওভারি সিনড্রোম) একটি সাধারণ হরমোনের সমস্যা। অনিয়মিত বা অনেক দিন পরপর পিরিয়ড, মুখে বা শরীরে বাড়তি লোম, ব্রণ, ওজন বেড়ে যাওয়া আর গর্ভধারণে দেরি এর লক্ষণ হতে পারে। নিয়মিত হাঁটা, চিনি ও ভাজাপোড়া কমানো আর ওজন নিয়ন্ত্রণে রাখলে অনেকটা উপকার পাওয়া যায়। নিশ্চিত হতে আর চিকিৎসার জন্য স্ত্রীরোগ বা হরমোন বিশেষজ্ঞ দেখান।',
    byDoctor: MEDICINE,
    daysAgo: 9,
  },

  // প্রজনন স্বাস্থ্য
  {
    topic: 'REPRODUCTIVE',
    title: 'গর্ভধারণের পরিকল্পনা: আগে থেকে প্রস্তুতি',
    body:
      'সন্তান নেওয়ার কথা ভাবলে অন্তত তিন মাস আগে থেকে প্রতিদিন ফলিক অ্যাসিড খাওয়া শুরু করুন; এতে শিশুর মস্তিষ্ক ও মেরুদণ্ডের জন্মগত ত্রুটির ঝুঁকি কমে। রক্তশূন্যতা, ডায়াবেটিস, থাইরয়েড বা উচ্চ রক্তচাপ থাকলে আগে নিয়ন্ত্রণে আনুন। ধূমপান আর জর্দা-তামাক বাদ দিন। কোন ওষুধ চালিয়ে যাওয়া নিরাপদ, তা ডাক্তারের সাথে আলাপ করে নিন।',
    byDoctor: GYNAE,
    daysAgo: 1,
  },
  {
    topic: 'REPRODUCTIVE',
    title: 'গর্ভাবস্থার চেকআপ কেন জরুরি',
    body:
      'গর্ভাবস্থায় অন্তত ৪ বার, সম্ভব হলে আরও বেশিবার চেকআপ করান। প্রথম তিন মাসের মধ্যে প্রথমবার যান। প্রতিবার রক্তচাপ, ওজন আর শিশুর বৃদ্ধি দেখা হয়। মাথাব্যথা সহ চোখে ঝাপসা দেখা, রক্তপাত, খিঁচুনি, পানি ভাঙা বা শিশুর নড়াচড়া কমে গেলে দেরি না করে হাসপাতালে যান। আয়রন ও ক্যালসিয়াম ডাক্তারের পরামর্শমতো খান।',
    byDoctor: GYNAE,
    daysAgo: 6,
  },
  {
    topic: 'REPRODUCTIVE',
    title: 'জন্মনিয়ন্ত্রণ: নিজের জন্য ঠিক পদ্ধতি',
    body:
      'খাওয়ার বড়ি, ইনজেকশন, কনডম, আইইউডি (কপার-টি) আর ইমপ্ল্যান্ট, প্রতিটার সুবিধা-অসুবিধা আলাদা। বয়স, স্বাস্থ্য, বুকের দুধ খাওয়াচ্ছেন কি না আর কত দিন পর সন্তান চান, এসব দেখে পদ্ধতি বেছে নিতে হয়। সরকারি পরিবার পরিকল্পনা কেন্দ্রে অনেক পদ্ধতি বিনামূল্যে পাওয়া যায়। যৌনবাহিত রোগ থেকে বাঁচাতে পারে শুধু কনডম।',
    byDoctor: GYNAE,
    daysAgo: 13,
  },

  // পুষ্টি ও ফিটনেস
  {
    topic: 'NUTRITION_FITNESS',
    title: 'রক্তশূন্যতা দূর করতে কী খাবেন',
    body:
      'আমাদের দেশে অনেক মেয়ে ও মা রক্তশূন্যতায় ভোগেন। কলিজা, মাংস, ডিম, ছোট মাছ, ডাল, কচু শাক, লাল শাক আর পালং শাক আয়রনের ভালো উৎস। খাবারের সাথে লেবু, আমলকী বা পেয়ারা খেলে আয়রন ভালো শোষণ হয়; খাবারের ঠিক পরে চা-কফি এড়িয়ে চলুন। খুব ক্লান্তি, মাথা ঘোরা বা বুক ধড়ফড় করলে রক্ত পরীক্ষা করান।',
    byDoctor: NUTRITIONIST,
    daysAgo: 3,
  },
  {
    topic: 'NUTRITION_FITNESS',
    title: 'ঘরে বসে ২০ মিনিটের ব্যায়াম',
    body:
      'জিমে না গিয়েও সচল থাকা যায়। দিনে ২০–৩০ মিনিট দ্রুত হাঁটা, সিঁড়ি ভাঙা, স্কোয়াট আর দেয়ালে ভর দিয়ে পুশ-আপ শুরুর জন্য যথেষ্ট। সপ্তাহে অন্তত ৫ দিন করুন। শুরুতে ধীরে করুন, তারপর সময় বাড়ান। গর্ভাবস্থায়, হৃদরোগ বা জয়েন্টের সমস্যা থাকলে আগে ডাক্তারের সাথে কথা বলে নিন।',
    byDoctor: NUTRITIONIST,
    daysAgo: 8,
  },
  {
    topic: 'NUTRITION_FITNESS',
    title: 'হাড় মজবুত রাখুন: ক্যালসিয়াম ও ভিটামিন ডি',
    body:
      'নারীদের হাড় বয়সের সাথে, বিশেষ করে মেনোপজের পরে দ্রুত দুর্বল হয়। দুধ, দই, ছোট মাছ কাঁটাসহ, তিল আর সবুজ শাক ক্যালসিয়াম দেয়। সকালের রোদে প্রতিদিন কিছুক্ষণ থাকলে শরীর ভিটামিন ডি তৈরি করে। নিয়মিত হাঁটা আর ওজন বহন করা ব্যায়াম হাড় শক্ত রাখে। সাপ্লিমেন্ট লাগবে কি না, ডাক্তার ঠিক করবেন।',
    byDoctor: NUTRITIONIST,
    daysAgo: 15,
  },

  // রোগ প্রতিরোধ
  {
    topic: 'PREVENTION',
    title: 'জরায়ুমুখ ক্যান্সার: ভায়া টেস্ট করান',
    body:
      'জরায়ুমুখ ক্যান্সার আগে ধরা পড়লে সেরে ওঠা যায়। ৩০ বছর বয়সের পর নিয়মিত ভায়া (VIA) টেস্ট করান; সরকারি অনেক হাসপাতাল ও স্বাস্থ্যকেন্দ্রে এটা বিনামূল্যে হয়, কয়েক মিনিটেই শেষ। সহবাসের পর রক্তপাত, দুর্গন্ধযুক্ত স্রাব বা মেনোপজের পর রক্ত গেলে অপেক্ষা না করে ডাক্তার দেখান।',
    byDoctor: GYNAE,
    daysAgo: 4,
  },
  {
    topic: 'PREVENTION',
    title: 'স্তন নিজে পরীক্ষা করুন, প্রতি মাসে',
    body:
      'পিরিয়ড শেষ হওয়ার কয়েক দিন পর আয়নার সামনে দাঁড়িয়ে আর শুয়ে, আঙুলের চ্যাপ্টা অংশ দিয়ে পুরো স্তন আর বগল ঘুরিয়ে ঘুরিয়ে দেখুন। চাকা বা গোটা, চামড়া কুঁচকে যাওয়া, বোঁটা ভেতরে ঢুকে যাওয়া বা বোঁটা থেকে রস বের হলে দেরি না করে ডাক্তার দেখান। বেশির ভাগ চাকা ক্যান্সার নয়, তবে পরীক্ষা করে নিশ্চিত হওয়া জরুরি।',
    byDoctor: MEDICINE,
    daysAgo: 11,
  },
  {
    topic: 'PREVENTION',
    title: 'নারীদের টিকা: টিডি আর এইচপিভি',
    body:
      '১৫ থেকে ৪৯ বছরের নারীদের টিডি (টিটেনাস-ডিপথেরিয়া) টিকার পুরো ডোজ নেওয়া দরকার; এতে মা ও নবজাতক টিটেনাস থেকে বাঁচে। সরকারি ইপিআই কেন্দ্রে এটা বিনামূল্যে দেওয়া হয়। কিশোরীদের এইচপিভি টিকা জরায়ুমুখ ক্যান্সারের ঝুঁকি অনেক কমায়। টিকা কার্ড যত্ন করে রাখুন।',
    byDoctor: GYNAE,
    daysAgo: 18,
  },

  // মানসিক স্বাস্থ্য
  {
    topic: 'MIND',
    title: 'প্রসবের পর মন খারাপ: অবহেলা করবেন না',
    body:
      'সন্তান জন্মের পর প্রথম দুই সপ্তাহে কান্না পাওয়া বা মেজাজ ওঠানামা অনেকেরই হয়। কিন্তু দুই সপ্তাহের বেশি গভীর মন খারাপ, ঘুম না হওয়া, শিশুর প্রতি আগ্রহ না থাকা বা নিজের ক্ষতির চিন্তা এলে তা প্রসব-পরবর্তী বিষণ্ণতা হতে পারে। পরিবারকে জানান আর দেরি না করে ডাক্তারের সাহায্য নিন; এর চিকিৎসা আছে।',
    byDoctor: GYNAE,
    daysAgo: 5,
  },
  {
    topic: 'MIND',
    title: 'প্রতিদিনের স্ট্রেস সামলানোর ৫টি উপায়',
    body:
      'এক, প্রতিদিন একই সময়ে ঘুমান আর উঠুন। দুই, ধীরে গভীর শ্বাস নিন: চার গুনে নিন, চার গুনে ছাড়ুন, কয়েকবার। তিন, দিনে অন্তত ২০ মিনিট হাঁটুন। চার, বিশ্বাসের কারো সাথে মনের কথা বলুন। পাঁচ, রাতে ঘুমানোর আগে মোবাইল কম দেখুন। দুশ্চিন্তা দিনের পর দিন কাজ ও ঘুম নষ্ট করলে বিশেষজ্ঞের সাহায্য নিন।',
    daysAgo: 10,
  },
  {
    topic: 'MIND',
    title: 'PMS আর মেজাজের ওঠানামা',
    body:
      'পিরিয়ডের আগের কয়েক দিন খিটখিটে মেজাজ, কান্না পাওয়া, স্তনে ব্যথা বা পেট ফাঁপা লাগা সাধারণ ব্যাপার। লবণ, চিনি আর ক্যাফেইন কমান, নিয়মিত হাঁটুন আর পর্যাপ্ত ঘুমান। অ্যাপের পিরিয়ড ট্র্যাকারে মেজাজ লিখে রাখলে প্যাটার্ন বুঝতে পারবেন। মন খারাপ যদি কাজ বা সম্পর্কে বড় প্রভাব ফেলে, ডাক্তারকে জানান।',
    byDoctor: MEDICINE,
    daysAgo: 16,
  },

  // জীবনের প্রতিটি ধাপ
  {
    topic: 'LIFE_STAGES',
    title: 'কিশোরীর প্রথম পিরিয়ড: মায়েদের জন্য',
    body:
      'সাধারণত ১০ থেকে ১৫ বছর বয়সের মধ্যে প্রথম পিরিয়ড হয়। আগে থেকেই মেয়ের সাথে সহজ ভাষায় কথা বলুন, যাতে সে ভয় না পায়। প্যাড কীভাবে ব্যবহার আর বদলাতে হয় দেখিয়ে দিন। শুরুর এক-দুই বছর পিরিয়ড অনিয়মিত হতে পারে। ১৫ বছরেও পিরিয়ড শুরু না হলে বা খুব বেশি রক্ত গেলে ডাক্তার দেখান।',
    byDoctor: GYNAE,
    daysAgo: 7,
  },
  {
    topic: 'LIFE_STAGES',
    title: 'মেনোপজ: কী বদলায়, কীভাবে মানিয়ে নেবেন',
    body:
      'সাধারণত ৪৫ থেকে ৫৫ বছরের মধ্যে টানা ১২ মাস পিরিয়ড না হলে মেনোপজ ধরা হয়। হঠাৎ গরম লাগা, রাতে ঘাম, ঘুমের সমস্যা আর মেজাজের পরিবর্তন হতে পারে। হালকা সুতির কাপড়, নিয়মিত ব্যায়াম আর ক্যালসিয়ামসমৃদ্ধ খাবার সাহায্য করে। মেনোপজের পর আবার রক্তপাত হলে অবশ্যই ডাক্তার দেখান।',
    byDoctor: GYNAE,
    daysAgo: 12,
  },
  {
    topic: 'LIFE_STAGES',
    title: 'বুকের দুধ খাওয়ানোর সময় মায়ের যত্ন',
    body:
      'জন্মের পর প্রথম ছয় মাস শিশুকে শুধু বুকের দুধ দিন। এ সময় মায়ের বাড়তি খাবার আর পানি দরকার: প্রতিবেলায় একটু বেশি ভাত-ডাল, মাছ, ডিম, শাকসবজি আর দিনে অনেকবার পানি। পর্যাপ্ত বিশ্রাম নিন, পরিবারের সাহায্য নিন। স্তনে ব্যথা, লাল হয়ে ফুলে যাওয়া বা জ্বর হলে ডাক্তার দেখান।',
    byDoctor: NUTRITIONIST,
    daysAgo: 20,
  },
];

/**
 * Replaces the demo topic articles: removes earlier ones (by the demo admin, with a
 * topic) and adds WOMENS_TOPIC_TIPS again. Returns how many it added.
 */
export async function seedWomensTopicTips(prisma: PrismaService): Promise<number> {
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: PROVIDER_DEMO_EMAILS.admin } });
  const emails = [...new Set(WOMENS_TOPIC_TIPS.flatMap((tip) => (tip.byDoctor ? [tip.byDoctor] : [])))];
  const users = await prisma.user.findMany({ where: { email: { in: emails } }, select: { id: true, email: true } });
  const providers = await prisma.provider.findMany({
    where: { userId: { in: users.map((u) => u.id) }, verificationStatus: 'VERIFIED' },
    select: { id: true, userId: true },
  });
  const providerByEmail = new Map(users.map((u) => [u.email, providers.find((p) => p.userId === u.id)?.id ?? null]));

  await prisma.healthTip.deleteMany({
    where: { createdByUserId: admin.id, womensTopic: { not: null }, title: { in: WOMENS_TOPIC_TIPS.map((t) => t.title) } },
  });
  for (const tip of WOMENS_TOPIC_TIPS) {
    const at = new Date(Date.now() - tip.daysAgo * 86_400_000);
    await prisma.healthTip.create({
      data: {
        title: tip.title,
        body: tip.body,
        category: 'WOMEN',
        womensTopic: tip.topic,
        authorProviderId: tip.byDoctor ? (providerByEmail.get(tip.byDoctor) ?? null) : null,
        status: 'PUBLISHED',
        publishedAt: at,
        createdByUserId: admin.id,
        createdAt: at,
      },
    });
  }
  return WOMENS_TOPIC_TIPS.length;
}
