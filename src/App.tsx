import { useEffect } from 'react';
import { Header } from './components/Header';
import { Hero } from './sections/Hero';
import { About } from './sections/About';
import { Journey } from './sections/Journey';
import { Products } from './sections/Products';
import { Industries } from './sections/Industries';
import { Why } from './sections/Why';
import { Sustainability } from './sections/Sustainability';
import { Contact } from './sections/Contact';
import { Footer } from './sections/Footer';
import { initSmoothScroll, ScrollTrigger } from './lib/scroll';
import { quality } from './lib/quality';

export default function App() {
  useEffect(() => {
    initSmoothScroll(quality().reducedMotion);
    const r = () => ScrollTrigger.refresh();
    addEventListener('load', r);
    const t = setTimeout(r, 600);
    return () => {
      removeEventListener('load', r);
      clearTimeout(t);
    };
  }, []);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-fern-800 focus:px-4 focus:py-2 focus:text-ivory">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <About />
        <Journey />
        <Products />
        <Industries />
        <Why />
        <Sustainability />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
