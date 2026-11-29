import { site } from '../config/site';

/** "9737509269" → "+91 97375 09269" */
export function formatPhone(n: string) {
  const d = n.replace(/\D/g, '').slice(-10);
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

/** tel: link in international form. */
export function telHref(n: string) {
  return `tel:+91${n.replace(/\D/g, '').slice(-10)}`;
}

const QUOTE_TEXT = 'Hello PaperFern, I would like a quote for corrugated packaging.';

/** wa.me chat link for the configured WhatsApp number, with a prefilled message. */
export function whatsappHref(text = QUOTE_TEXT) {
  const n = site.contact.whatsapp?.replace(/\D/g, '').slice(-10);
  if (!n) return null;
  return `https://wa.me/91${n}?text=${encodeURIComponent(text)}`;
}

/** mailto link that opens a ready-made quote request. */
export function quoteMailHref(email: string) {
  const body = [
    'Hello PaperFern,',
    '',
    'I would like a quotation for corrugated packaging.',
    '',
    'Company:',
    'Product to be packed:',
    'Box type (3-ply / 5-ply / printed / die-cut / sheets):',
    'Inner dimensions (L × W × H, mm):',
    'Estimated quantity (per order or per month):',
    'Printing requirements:',
    'Delivery location:',
    '',
    'Thank you.',
  ].join('\n');
  return `mailto:${email}?subject=${encodeURIComponent('Quote request — corrugated packaging')}&body=${encodeURIComponent(body)}`;
}
