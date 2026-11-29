import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { SceneCanvas } from '../components/SceneCanvas';
import { StudioLights } from '../components/Lights';
import { FoldableBox } from '../three/FoldableBox';
import { site } from '../config/site';
import { formatPhone, telHref, whatsappHref, quoteMailHref } from '../lib/contact';
import { FluteRule } from '../components/Ferns';
import { quality } from '../lib/quality';
import { damp } from '../hooks/useScrollProgress';

function BoxArrangement() {
  const g = useRef<THREE.Group>(null);
  const { pointer } = useThree();
  const rm = quality().reducedMotion;
  useFrame((s, dt) => {
    if (!g.current) return;
    g.current.rotation.y = damp(g.current.rotation.y, -0.5 + pointer.x * 0.25, 2.5, dt);
    g.current.rotation.x = damp(g.current.rotation.x, pointer.y * -0.06, 2.5, dt);
    if (!rm) g.current.position.y = Math.sin(s.clock.elapsedTime * 0.6) * 0.03;
  });
  const boxes: { pos: [number, number, number]; rot: number; dims: { l: number; w: number; h: number }; print: 'brand' | 'retail'; tone: 'natural' | 'light' | 'white' }[] = [
    { pos: [0, 0.55, 0], rot: 0, dims: { l: 1.6, w: 1.1, h: 1.1 }, print: 'brand', tone: 'natural' },
    { pos: [1.75, 0.45, 0.25], rot: -0.25, dims: { l: 1.3, w: 1.0, h: 0.9 }, print: 'retail', tone: 'natural' },
    { pos: [0.15, 1.5, -0.05], rot: 0.18, dims: { l: 1.2, w: 0.9, h: 0.8 }, print: 'brand', tone: 'light' },
    { pos: [-1.55, 0.28, 0.5], rot: 0.35, dims: { l: 1.1, w: 0.8, h: 0.55 }, print: 'brand', tone: 'white' },
    { pos: [1.55, 1.18, 0.15], rot: -0.4, dims: { l: 0.8, w: 0.6, h: 0.45 }, print: 'brand', tone: 'light' },
  ];
  return (
    <group ref={g}>
      {boxes.map((b, i) => (
        <group key={i} position={b.pos} rotation={[0, b.rot, 0]}>
          <FoldableBox dims={b.dims} fold={1} print={b.print} tone={b.tone} tape={i % 2 === 0} />
        </group>
      ))}
    </group>
  );
}

/* --- icons ----------------------------------------------------------- */

const Icon = {
  phone: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M5 3.5h3.2l1.6 4.2-2 1.4a12 12 0 0 0 7.1 7.1l1.4-2 4.2 1.6V19a1.5 1.5 0 0 1-1.6 1.5A17 17 0 0 1 3.5 5.1 1.5 1.5 0 0 1 5 3.5Z" strokeLinejoin="round" />
    </svg>
  ),
  whatsapp: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.3Z" />
    </svg>
  ),
  mail: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="m3.5 6 8.5 7 8.5-7" />
    </svg>
  ),
  arrow: (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  ),
  pin: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  ),
};

/** Copies text and briefly confirms — handy for email addresses on desktop. */
function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1800);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true), () => {})}
      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-charcoal/15 px-3 text-xs text-charcoal-700 transition-colors hover:border-fern-700 hover:text-fern-800"
      aria-label={done ? `${label} copied` : `Copy ${label}`}
    >
      {done ? (
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="m3 8.5 3 3 7-7" />
        </svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <rect x="5" y="5" width="8.5" height="8.5" rx="1.2" />
          <path d="M10.5 3H4a1 1 0 0 0-1 1v6.5" />
        </svg>
      )}
      <span aria-live="polite">{done ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

/** One row of the contact directory: mono label on the left, content on the right. */
function Row({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-4 border-b border-charcoal/10 py-7 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-6 md:py-8">
      <dt className="label flex items-center gap-2.5 self-start pt-1 text-kraft-700">
        <span className="text-fern-700">{icon}</span>
        {label}
      </dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

const INCLUDE = ['Product to be packed', 'Box type — 3-ply, 5-ply, printed, die-cut or sheets', 'Inner dimensions (L × W × H)', 'Estimated quantity', 'Printing and delivery location'];

export function Contact() {
  const c = site.contact;
  const [primary, ...others] = c.phones;
  const wa = whatsappHref();
  const place = c.address ?? `${c.city}, ${c.state}, ${c.country}`;

  return (
    <section id="contact" className="relative bg-ivory" aria-labelledby="contact-title">
      <div className="mx-auto grid max-w-[1440px] gap-x-16 gap-y-12 px-5 py-20 md:px-10 md:py-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Intro + quick actions */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <p className="label text-kraft-700">Contact</p>
          <h2 id="contact-title" className="mt-5 font-display text-[clamp(2.4rem,4.8vw,4.4rem)] font-[360] leading-[1.02] tracking-[-0.02em] text-charcoal">
            Tell us what you’re <em className="italic text-fern-700">shipping.</em>
          </h2>
          <p className="mt-5 max-w-[30rem] text-charcoal-700 md:text-lg">
            Call, WhatsApp or email us with your product, dimensions and quantities — we’ll prepare a quotation for packaging built around them.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 max-sm:flex-col">
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary max-sm:justify-center">
                {Icon.whatsapp}
                WhatsApp us
              </a>
            )}
            {primary && (
              <a href={telHref(primary.number)} className="btn-ghost max-sm:justify-center">
                {Icon.phone}
                Call {formatPhone(primary.number)}
              </a>
            )}
            {c.emails[0] && (
              <a href={quoteMailHref(c.emails[0])} className="btn-ghost max-sm:justify-center">
                {Icon.mail}
                Email a request
              </a>
            )}
          </div>
        </div>

        {/* Contact directory */}
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-[7.2rem]">
          <FluteRule className="h-3 w-full text-kraft-600/70" waves={40} />
          <dl>
            {primary && (
              <Row label="Call" icon={Icon.phone}>
                <a href={telHref(primary.number)} className="group inline-flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-none text-charcoal transition-colors group-hover:text-fern-700">
                    {formatPhone(primary.number)}
                  </span>
                  <span className="rounded-full bg-fern-800 px-2.5 py-0.5 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-ivory">{primary.label}</span>
                </a>
                {others.length > 0 && (
                  <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                    {others.map((p) => (
                      <li key={p.number}>
                        <a href={telHref(p.number)} className="group block">
                          <span className="block font-mono text-[0.68rem] uppercase tracking-[0.14em] text-charcoal-500">{p.label}</span>
                          <span className="mt-1 block font-display text-[1.6rem] leading-tight text-charcoal transition-colors group-hover:text-fern-700">
                            {formatPhone(p.number)}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </Row>
            )}

            {wa && c.whatsapp && (
              <Row label="WhatsApp" icon={Icon.whatsapp}>
                <a href={wa} target="_blank" rel="noopener noreferrer" className="group inline-flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="font-display text-[1.9rem] leading-none text-charcoal transition-colors group-hover:text-fern-700">{formatPhone(c.whatsapp)}</span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-fern-700">
                    Start a chat
                    <span className="transition-transform group-hover:translate-x-0.5">{Icon.arrow}</span>
                  </span>
                </a>
                <p className="mt-2 text-sm text-charcoal-500">Send photos or drawings of your product along with your requirements.</p>
              </Row>
            )}

            {c.emails.length > 0 && (
              <Row label="Email" icon={Icon.mail}>
                <ul className="space-y-4">
                  {c.emails.map((e) => (
                    <li key={e} className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
                      <a href={`mailto:${e}`} className="break-all font-display text-[1.6rem] leading-tight text-charcoal transition-colors hover:text-fern-700 md:text-[1.75rem]">
                        {e}
                      </a>
                      <span className="flex gap-2">
                        <CopyButton text={e} label={e} />
                        <a
                          href={quoteMailHref(e)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-charcoal/15 px-3 text-xs text-charcoal-700 transition-colors hover:border-fern-700 hover:text-fern-800"
                          aria-label={`Write a quote request to ${e}`}
                        >
                          Draft quote {Icon.arrow}
                        </a>
                      </span>
                    </li>
                  ))}
                </ul>
              </Row>
            )}

            <Row label="Factory" icon={Icon.pin}>
              {site.legalName && <p className="font-display text-[1.75rem] leading-tight text-charcoal md:text-[1.9rem]">{site.legalName}</p>}
              <p className={site.legalName ? 'mt-1.5 text-base text-charcoal-700 md:text-[1.05rem]' : 'font-display text-[1.6rem] leading-tight text-charcoal'}>{place}</p>
              {c.hours && <p className="mt-2 text-sm text-charcoal-500">{c.hours}</p>}
            </Row>
          </dl>

          <div className="mt-8 bg-ivory-200 px-6 py-6 md:px-8">
            <p className="label text-kraft-700">For a fast quotation, share</p>
            <ul className="mt-4 grid gap-x-6 gap-y-2.5 text-sm text-charcoal-700 sm:grid-cols-2">
              {INCLUDE.map((x) => (
                <li key={x} className="flex gap-3">
                  <span className="mt-[0.55rem] h-px w-3 shrink-0 bg-fern-600" aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
          </div>

          {c.address && c.mapEmbedUrl && (
            <iframe title={`Map of PaperFern, ${c.city}`} src={c.mapEmbedUrl} className="mt-8 h-72 w-full border-0 grayscale-[0.4]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          )}
        </div>

        {/* 3D arrangement — after the details on phones */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-ivory-200 max-sm:aspect-[5/4] lg:col-start-1 lg:row-start-2 lg:self-start">
          <SceneCanvas fallback="contact.webp" fallbackAlt="An arrangement of PaperFern-branded corrugated boxes" camera={{ position: [0.6, 2.4, 7.4], fov: 32 }}>
            <StudioLights keyPos={[4, 7, 5]} shadowSize={5} />
            <group position={[0, -0.9, 0]}>
              <BoxArrangement />
            </group>
            <ContactShadows position={[0, -0.9, 0]} opacity={0.4} scale={12} blur={2.5} far={3} color="#3A2A1A" frames={Infinity} />
          </SceneCanvas>
        </div>
      </div>
    </section>
  );
}
