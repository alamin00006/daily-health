import { localDigits, tr, type Lang } from '../../common/i18n/local-text.js';
import {
  EMAIL_BRAND_NAME,
  escapeHtml,
  wrapEmailHtml,
} from '../../core/mail/email-layout.js';
import type { OutgoingEmail } from '../../core/mail/email-sender.js';
import type { OtpPurpose } from '../../generated/prisma/client.js';

/**
 * Codes and notices for sign-up, login and password reset, in the language of the
 * app that asked for them (`X-App-Language`; Bangla by default).
 */
const PURPOSE_TEXT: Record<OtpPurpose, string> = {
  SIGNUP: 'অ্যাকাউন্ট খোলার',
  LOGIN: 'লগইনের',
  RESET_PASSWORD: 'পাসওয়ার্ড রিসেটের',
};

export function otpCodeEmail(
  to: string,
  purpose: OtpPurpose,
  code: string,
  ttlMinutes: number,
  lang: Lang = 'bn',
): OutgoingEmail {
  const brand = tr(lang, EMAIL_BRAND_NAME);
  const subject = tr(lang, '{{brand}}: আপনার যাচাই কোড', { brand });
  const lead = tr(lang, '{{purpose}} জন্য আপনার যাচাই কোড:', { purpose: tr(lang, PURPOSE_TEXT[purpose]) });
  const valid = tr(lang, 'কোডটি {{minutes}} মিনিট কাজ করবে।', { minutes: localDigits(lang, ttlMinutes) });
  const secret = tr(lang, 'কোডটি কাউকে জানাবেন না। আমাদের কর্মীরাও কখনো এই কোড চাইবেন না।');
  const ignore = tr(lang, 'আপনি অনুরোধ না করে থাকলে এই ইমেইলটি উপেক্ষা করুন।');
  const text = [`${lead} ${code}`, valid, secret, ignore].join('\n');
  const html = wrapEmailHtml(
    subject,
    `<p style="margin:0 0 12px">${escapeHtml(lead)}</p>
     <p style="font-size:32px;font-weight:700;letter-spacing:8px;color:#0f5c5a;margin:0 0 12px">${code}</p>
     <p style="margin:0 0 12px">${escapeHtml(valid)}</p>
     <p style="margin:0;color:#546b65;font-size:14px">${escapeHtml(secret)} ${escapeHtml(ignore)}</p>`,
    lang,
  );
  return { to, subject, text, html };
}

/** Sent instead of a signup code when the email already has an account. */
export function accountAlreadyExistsEmail(to: string, lang: Lang = 'bn'): OutgoingEmail {
  const subject = tr(lang, '{{brand}}: আপনার অ্যাকাউন্ট আগে থেকেই আছে', { brand: tr(lang, EMAIL_BRAND_NAME) });
  const lines = [
    tr(lang, 'এই ইমেইল দিয়ে নতুন অ্যাকাউন্ট খোলার চেষ্টা করা হয়েছে, কিন্তু আপনার অ্যাকাউন্ট আগে থেকেই আছে।'),
    tr(lang, 'অ্যাপে লগইন করুন। পাসওয়ার্ড ভুলে গেলে "পাসওয়ার্ড ভুলে গেছি" বেছে নিন।'),
    tr(lang, 'আপনি চেষ্টা না করে থাকলে এই ইমেইলটি উপেক্ষা করুন।'),
  ];
  const html = wrapEmailHtml(
    subject,
    `<p style="margin:0 0 12px">${escapeHtml(lines[0]!)}</p>
     <p style="margin:0 0 12px">${escapeHtml(lines[1]!)}</p>
     <p style="margin:0;color:#546b65;font-size:14px">${escapeHtml(lines[2]!)}</p>`,
    lang,
  );
  return { to, subject, text: lines.join('\n'), html };
}

/**
 * Kept short: a Bangla SMS is unicode, 70 characters per part. The code stays in
 * Latin digits so Android can offer to fill it in.
 */
export function otpCodeSms(purpose: OtpPurpose, code: string, ttlMinutes: number, lang: Lang = 'bn'): string {
  return tr(lang, '{{brand}}: {{purpose}} কোড {{code}}। {{minutes}} মিনিট কাজ করবে। কাউকে জানাবেন না।', {
    brand: tr(lang, EMAIL_BRAND_NAME),
    purpose: tr(lang, PURPOSE_TEXT[purpose]),
    code,
    minutes: localDigits(lang, ttlMinutes),
  });
}

/** A sign-up was asked for a number that already has an account. */
export function accountAlreadyExistsSms(lang: Lang = 'bn'): string {
  return tr(lang, '{{brand}}: এই নম্বরে আগে থেকেই অ্যাকাউন্ট আছে। অ্যাপে পাসওয়ার্ড বা কোড দিয়ে লগইন করুন।', {
    brand: tr(lang, EMAIL_BRAND_NAME),
  });
}
