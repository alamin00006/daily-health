import { banglaClock } from '../formatting/bangla-clock.js';
import { toBanglaDigits } from '../formatting/bangla-digits.js';
import { dhakaDate, dhakaTimeOfDay } from '../time/dhaka-time.js';
import { SERVER_EN } from './server-en.js';

/**
 * Push, SMS and email go out in the recipient's app language (owner's decision,
 * 2026-11-28; `auth.User.language`, or the `X-App-Language` header of the request
 * before an account exists). As in the app, the Bangla text is the key:
 * `tr(lang, 'ওষুধ নেওয়া বাকি')` is itself in Bangla and is looked up in
 * `SERVER_EN` in English. Values go in as {{name}}.
 */
export type Lang = 'bn' | 'en';

/** A text that is built for each recipient's language (see `localize`). */
export type LocalText = string | ((lang: Lang) => string);

export function langOf(value: unknown): Lang {
  return typeof value === 'string' && value.toLowerCase().startsWith('en') ? 'en' : 'bn';
}

export function tr(lang: Lang, key: string, params: Record<string, string | number> = {}): string {
  const template = lang === 'en' ? (SERVER_EN[key] ?? key) : key;
  return template.replace(/\{\{(\w+)\}\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

/** Plain strings are dictionary keys too, so fixed texts need no function. */
export function localize(text: LocalText, lang: Lang): string {
  return typeof text === 'function' ? text(lang) : tr(lang, text);
}

/** Bangla digits in Bangla, Latin digits in English. */
export function localDigits(lang: Lang, value: string | number): string {
  return lang === 'en' ? String(value) : toBanglaDigits(value);
}

/** "21:00" → "রাত ৯:০০" / "9:00 PM". */
export function localClock(lang: Lang, hhmm: string): string {
  if (lang === 'bn') return banglaClock(hhmm);
  const [hourText, minute] = hhmm.split(':') as [string, string];
  const hour = Number(hourText);
  return `${hour % 12 === 0 ? 12 : hour % 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** "আজ রাত ৭:৩০" / "today 7:30 PM", "আগামীকাল …" / "tomorrow …", else "১৫/১১ …" / "15/11 …". */
export function localWhen(lang: Lang, instant: Date, now = new Date()): string {
  const date = dhakaDate(instant);
  const today = dhakaDate(now);
  const tomorrow = dhakaDate(new Date(now.getTime() + 24 * 60 * 60_000));
  const clock = localClock(lang, dhakaTimeOfDay(instant));
  if (date === today) return `${tr(lang, 'আজ')} ${clock}`;
  if (date === tomorrow) return `${tr(lang, 'আগামীকাল')} ${clock}`;
  const [, month, day] = date.split('-');
  return `${localDigits(lang, `${Number(day)}/${Number(month)}`)} ${clock}`;
}

/** "ডা. ফারহানা" / "Dr. Farhana" for doctors; other providers by name. */
export function providerTitle(lang: Lang, provider: { type: string; displayName: string }): string {
  if (provider.type !== 'DOCTOR') return provider.displayName;
  return `${lang === 'en' ? 'Dr.' : 'ডা.'} ${provider.displayName}`;
}
