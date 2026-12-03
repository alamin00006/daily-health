import { tr, type Lang } from '../../common/i18n/local-text.js';
import {
  EMAIL_BRAND_NAME,
  escapeHtml,
  wrapEmailHtml,
} from '../../core/mail/email-layout.js';
import type { OutgoingEmail } from '../../core/mail/email-sender.js';

function linesEmail(to: string, subject: string, lines: string[], lang: Lang): OutgoingEmail {
  return {
    to,
    subject,
    text: lines.join('\n'),
    html: wrapEmailHtml(
      subject,
      lines.map((line) => `<p style="margin:0 0 12px">${escapeHtml(line)}</p>`).join(''),
      lang,
    ),
  };
}

/** The admin verified the provider: they now appear to patients. */
export function providerVerifiedEmail(to: string, name: string, lang: Lang = 'bn'): OutgoingEmail {
  return linesEmail(
    to,
    tr(lang, '{{brand}}: আপনার প্রোফাইল যাচাই হয়েছে', { brand: tr(lang, EMAIL_BRAND_NAME) }),
    [
      tr(lang, '{{name}}, আপনার প্রোফাইল যাচাই করা হয়েছে।', { name }),
      tr(lang, 'এখন থেকে রোগীরা অ্যাপে আপনাকে খুঁজে পাবেন আর সিরিয়াল বা অ্যাপয়েন্টমেন্ট নিতে পারবেন।'),
      tr(lang, 'প্যানেলে লগইন করে সময়সূচি আর ফি ঠিক আছে কিনা দেখে নিন।'),
    ],
    lang,
  );
}

/** The admin rejected the profile; the reason tells them what to fix. */
export function providerRejectedEmail(to: string, name: string, reason: string, lang: Lang = 'bn'): OutgoingEmail {
  return linesEmail(
    to,
    tr(lang, '{{brand}}: প্রোফাইলে কিছু সংশোধন দরকার', { brand: tr(lang, EMAIL_BRAND_NAME) }),
    [
      tr(lang, '{{name}}, আপনার প্রোফাইল এখনো যাচাই করা যায়নি।', { name }),
      tr(lang, 'কারণ: {{reason}}', { reason }),
      tr(lang, 'প্যানেলে লগইন করে তথ্য বা কাগজপত্র ঠিক করে আবার পাঠান।'),
    ],
    lang,
  );
}
