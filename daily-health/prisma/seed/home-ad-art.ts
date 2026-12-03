/**
 * Pictures of the demo home ads: our own simple art, drawn as SVG and turned into
 * images by sharp in the seed. 600×400 (3:2), the shape the app shows them in.
 */
export interface HomeAdArt {
  title: string;
  sub: string;
  cta: string;
  from: string;
  to: string;
  /** Colour of the button text (the button is white). */
  accent: string;
  /** Simple picture on the right, drawn in white. */
  icon: 'shield' | 'chat' | 'leaf' | 'video';
}

const FONT = "Hind Siliguri, Nirmala UI, Vrinda, sans-serif";

function icon(kind: HomeAdArt['icon']): string {
  switch (kind) {
    case 'shield':
      return `<path d="M470 120 L530 145 V205 C530 245 505 272 470 288 C435 272 410 245 410 205 V145 Z" fill="#fff" fill-opacity="0.95"/>
        <path d="M462 168 H478 V188 H498 V204 H478 V224 H462 V204 H442 V188 H462 Z" fill="ACCENT"/>`;
    case 'chat':
      return `<rect x="402" y="128" width="136" height="100" rx="26" fill="#fff" fill-opacity="0.95"/>
        <path d="M430 222 L420 262 L462 226 Z" fill="#fff" fill-opacity="0.95"/>
        <circle cx="440" cy="178" r="9" fill="ACCENT"/><circle cx="470" cy="178" r="9" fill="ACCENT"/><circle cx="500" cy="178" r="9" fill="ACCENT"/>`;
    case 'leaf':
      return `<path d="M410 270 C410 170 470 120 540 118 C542 200 500 262 410 270 Z" fill="#fff" fill-opacity="0.95"/>
        <path d="M418 262 C450 220 485 180 525 135" stroke="ACCENT" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    case 'video':
      return `<rect x="398" y="140" width="104" height="96" rx="20" fill="#fff" fill-opacity="0.95"/>
        <path d="M508 170 L548 146 V230 L508 206 Z" fill="#fff" fill-opacity="0.95"/>
        <circle cx="450" cy="178" r="16" fill="ACCENT"/><path d="M424 222 C428 202 472 202 476 222 Z" fill="ACCENT"/>`;
  }
}

export function homeAdSvg(art: HomeAdArt): string {
  const ctaWidth = 40 + art.cta.length * 17;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${art.from}"/><stop offset="1" stop-color="${art.to}"/>
  </linearGradient></defs>
  <rect width="600" height="400" fill="url(#g)"/>
  <circle cx="520" cy="40" r="150" fill="#fff" fill-opacity="0.10"/>
  <circle cx="470" cy="330" r="110" fill="#fff" fill-opacity="0.08"/>
  <circle cx="-20" cy="420" r="120" fill="#fff" fill-opacity="0.07"/>
  <g transform="translate(90 120) scale(0.8)">${icon(art.icon).replaceAll('ACCENT', art.accent)}</g>
  <text x="40" y="132" font-family="${FONT}" font-size="50" font-weight="700" fill="#fff">${art.title}</text>
  <text x="40" y="200" font-family="${FONT}" font-size="34" fill="#fff" fill-opacity="0.92">${art.sub}</text>
  <rect x="40" y="250" width="${ctaWidth}" height="64" rx="32" fill="#fff"/>
  <text x="${40 + ctaWidth / 2}" y="293" text-anchor="middle" font-family="${FONT}" font-size="30" font-weight="700" fill="${art.accent}">${art.cta}</text>
</svg>`;
}

export const HOME_AD_DEMO: (HomeAdArt & { link: string })[] = [
  {
    title: 'স্বাস্থ্য প্যাকেজ',
    sub: 'পুরো পরিবারের জন্য',
    cta: 'দেখুন',
    from: '#1b8fbd',
    to: '#0f5f80',
    accent: '#167da7',
    icon: 'shield',
    link: '/packages',
  },
  {
    title: 'নারী ডাক্তার',
    sub: 'গোপনে চ্যাটে পরামর্শ',
    cta: 'কথা বলুন',
    from: '#e0479a',
    to: '#a51f6a',
    accent: '#d52c86',
    icon: 'chat',
    link: '/quick-consult',
  },
  {
    title: 'ডায়েট চার্ট',
    sub: 'পুষ্টিবিদের পরামর্শে',
    cta: 'শুরু করুন',
    from: '#3f8f3f',
    to: '#245724',
    accent: '#2f6b2f',
    icon: 'leaf',
    link: '/diet',
  },
  {
    title: 'ভিডিও কলে',
    sub: 'ঘরে বসেই ডাক্তার',
    cta: 'বুক করুন',
    from: '#6a3d9a',
    to: '#3f1f66',
    accent: '#5b1f78',
    icon: 'video',
    link: '/doctors',
  },
];
