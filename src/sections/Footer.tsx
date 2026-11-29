import { Logo } from '../components/Logo';
import { site, nav } from '../config/site';
import { scrollToId } from '../lib/scroll';
import { fernPath } from '../lib/fern';
import { formatPhone, telHref, whatsappHref } from '../lib/contact';

const pattern = (() => {
  const p = fernPath({ length: 54, curl: 0.4, pinnae: 9, width: 15 }, 40, 70);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><g fill='none' stroke='%23DCE9DF' stroke-opacity='0.07' stroke-width='1'><path d='${p.stem}'/><path d='${p.leaves}'/></g><g transform='translate(60 60) rotate(180 20 20)' fill='none' stroke='%23DCE9DF' stroke-opacity='0.05' stroke-width='1'><path d='${p.stem}'/><path d='${p.leaves}'/></g></svg>`;
  return `url("data:image/svg+xml;utf8,${svg.replace(/#/g, '%23').replace(/\n/g, '')}")`;
})();

export function Footer() {
  const c = site.contact;
  const year = new Date().getFullYear();
  const wa = whatsappHref();
  return (
    <footer id="site-footer" className="relative overflow-hidden bg-fern-950 text-ivory/80" style={{ backgroundImage: `${pattern}, repeating-linear-gradient(90deg, rgba(220,233,223,0.025) 0 1px, transparent 1px 14px)` }}>
      <div className="mx-auto max-w-[1440px] px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-16 md:px-10 md:pt-20">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <span className="text-ivory">
              <Logo />
            </span>
            {site.legalName && <p className="label mt-4 text-ivory/60">{site.legalName}</p>}
            <p className="mt-4 max-w-[22rem] text-sm leading-relaxed text-ivory/60">Corrugated boxes, sheets and industrial packaging, manufactured in {c.city}, {c.state}.</p>
          </div>
          <nav aria-label="Footer">
            <p className="label text-ivory/60">Explore</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {nav.map((n) => (
                <li key={n.id}>
                  <a href={`#${n.id}`} onClick={(e) => (e.preventDefault(), scrollToId(n.id))} className="hover:text-ivory">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="label text-ivory/60">Contact</p>
            <address className="mt-4 space-y-2.5 text-sm not-italic">
              <p>{c.address ?? `${c.city}, ${c.state}, ${c.country}`}</p>
              {c.phones.map((p) => (
                <p key={p.number}>
                  <a href={telHref(p.number)} className="hover:text-ivory">
                    {formatPhone(p.number)}
                  </a>
                </p>
              ))}
              {c.whatsapp && wa && (
                <p>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-ivory">
                    WhatsApp {formatPhone(c.whatsapp)}
                  </a>
                </p>
              )}
              {c.emails.map((e) => (
                <p key={e}>
                  <a href={`mailto:${e}`} className="break-all hover:text-ivory">
                    {e}
                  </a>
                </p>
              ))}
              <p>
                <a href="#contact" onClick={(e) => (e.preventDefault(), scrollToId('contact'))} className="text-kraft-300 hover:text-kraft-100">
                  Request a Quote →
                </a>
              </p>
            </address>
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-3 border-t border-ivory/10 pt-6 text-xs text-ivory/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {(site.legalName ?? site.name).replace(/\.$/, "")}. All rights reserved.
          </p>
          <a href={`${import.meta.env.BASE_URL}privacy.html`} className="hover:text-ivory">
            Privacy Policy
          </a>
        </div>
      </div>
    </footer>
  );
}
