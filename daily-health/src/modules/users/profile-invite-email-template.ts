import { localDigits, tr, type Lang } from '../../common/i18n/local-text.js';
import {
  EMAIL_BRAND_NAME,
  escapeHtml,
  wrapEmailHtml,
} from '../../core/mail/email-layout.js';
import type { OutgoingEmail } from '../../core/mail/email-sender.js';
import type { ProfileRole } from '../../generated/prisma/client.js';

const ROLE_TEXT: Record<ProfileRole, string> = {
  OWNER: 'মালিক (সব কিছু দেখা ও পরিচালনা)',
  CAREGIVER: 'যত্নকারী (দেখা ও তথ্য যোগ করা)',
  VIEWER: 'দর্শক (শুধু দেখা)',
};

/**
 * No health details: only the patient's name, the role and how to accept.
 * The invitee accepts in the app after logging in with this email. In the
 * invitee's language when they already have an account, else the inviter's.
 */
export function profileInviteEmail(input: {
  to: string;
  profileName: string;
  role: ProfileRole;
  expiresInDays: number;
  lang?: Lang;
}): OutgoingEmail {
  const lang = input.lang ?? 'bn';
  const subject = tr(lang, '{{brand}}: পরিবারের স্বাস্থ্য প্রোফাইলে আমন্ত্রণ', { brand: tr(lang, EMAIL_BRAND_NAME) });
  const invited = tr(lang, '"{{name}}"-এর স্বাস্থ্য প্রোফাইলে আপনাকে আমন্ত্রণ জানানো হয়েছে।', { name: input.profileName });
  const role = tr(lang, 'আপনার ভূমিকা: {{role}}', { role: tr(lang, ROLE_TEXT[input.role]) });
  const steps = tr(lang, 'অ্যাপে এই ইমেইল দিয়ে লগইন বা নতুন অ্যাকাউন্ট খুলুন, তারপর প্রোফাইল > আমন্ত্রণ থেকে গ্রহণ করুন।');
  const expiry = tr(lang, 'আমন্ত্রণটি {{days}} দিন পর্যন্ত থাকবে। আপনি এই ব্যক্তিকে না চিনলে ইমেইলটি উপেক্ষা করুন।', {
    days: localDigits(lang, input.expiresInDays),
  });

  const html = wrapEmailHtml(
    subject,
    `<p style="margin:0 0 12px">${escapeHtml(invited)}</p>
     <p style="margin:0 0 12px">${escapeHtml(role)}</p>
     <p style="margin:0 0 12px">${escapeHtml(steps)}</p>
     <p style="margin:0;color:#546b65;font-size:14px">${escapeHtml(expiry)}</p>`,
    lang,
  );
  return { to: input.to, subject, text: [invited, role, steps, expiry].join('\n'), html };
}
