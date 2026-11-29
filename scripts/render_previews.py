"""
Render fallback/preview images of every 3D scene from the built site.

  npm run build && npx vite preview --port 4173 &
  python3 scripts/render_previews.py [--theme pearl|ivory] [--out public/renders/<theme>] [--shots all]

Requires: pip install playwright && playwright install chromium (or a local Chrome).
Images are written as WebP and used as fallbacks when WebGL is unavailable.
"""
import argparse, asyncio, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get("PREVIEW_URL", "http://localhost:4173/")

# Background behind transparent canvases in --clean mode
# per colour theme (see THEMES in src/index.css); "*" is the default page ground.
CLEAN_BG = {
    "pearl": {"*": "#F7F6F2", "top": "#F3F2EE", "about": "#F7F6F2", "products": "#FCFCFA", "contact": "#F2EDE4", "sustainability-track": "#14291F"},
    "ivory": {"*": "#F6F1E7", "top": "#F1EADF", "about": "#F6F1E7", "products": "#FBF8F2", "contact": "#EDE5D5", "sustainability-track": "#14291F"},
}

# name -> (section id, fraction of that section's scroll span)
SHOTS = {
    "hero": ("top", 0.0),
    "hero-unfold": ("top", 0.42),
    "hero-flat": ("top", 0.8),
    "about": ("about", 0.55),
    **{f"journey-{i+1}": ("manufacturing-track", (i + 0.55) / 8) for i in range(8)},
    "journey": ("manufacturing-track", 0.97),
    "products": ("products", None),
    "industries": ("industries-track", 0.0),
    **{f"industry-{i+1}": ("industries-track", i / 9) for i in range(10)},
    "why": ("why", None),
    "sustainability": ("sustainability-track", 0.05),
    **{f"sustainability-{i+1}": ("sustainability-track", min(0.98, (i + 0.25) / 4.4 + 0.05)) for i in range(5)},
    "contact": ("contact", None),
}

async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--theme", default="pearl", choices=list(CLEAN_BG))
    ap.add_argument("--out", default=None, help="default: public/renders/<theme>")
    ap.add_argument("--shots", default="all")
    ap.add_argument("--width", type=int, default=1440)
    ap.add_argument("--height", type=int, default=900)
    ap.add_argument("--chrome", default=os.environ.get("CHROME_PATH"))
    ap.add_argument("--clean", action="store_true", help="scene only: hide page UI, crop to the canvas")
    a = ap.parse_args()
    a.out = a.out or os.path.join("public/renders", a.theme)
    os.makedirs(a.out, exist_ok=True)
    names = list(SHOTS) if a.shots == "all" else a.shots.split(",")
    async with async_playwright() as p:
        kw = dict(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        if a.chrome:
            kw["executable_path"] = a.chrome
        b = await p.chromium.launch(**kw)
        pg = await b.new_page(viewport={"width": a.width, "height": a.height}, device_scale_factor=1)
        logs = []
        pg.on("console", lambda m: logs.append(f"{m.type}: {m.text}"))
        pg.on("pageerror", lambda e: logs.append(f"pageerror: {e}"))
        await pg.goto(BASE + "?quality=high&capture", wait_until="networkidle")
        await pg.evaluate("t => document.documentElement.dataset.theme = t", a.theme)
        await pg.wait_for_timeout(2500)
        for n in names:
            sec, frac = SHOTS[n]
            await pg.evaluate(
                """([sec, frac]) => {
                  const el = document.querySelector(`[data-track="${sec}"]`) || document.getElementById(sec);
                  const top = el.getBoundingClientRect().top + scrollY;
                  const span = Math.max(0, el.offsetHeight - innerHeight);
                  const y = frac === null ? top : top + span * frac;
                  window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
                }""",
                [sec, frac],
            )
            await pg.wait_for_timeout(int(os.environ.get("SHOT_WAIT", "4200")))
            path = os.path.join(a.out, f"{n}.png")
            if a.clean:
                rect = await pg.evaluate(
                    """([sec, bg]) => {
                      const el = document.querySelector(`[data-track="${sec}"]`) || document.getElementById(sec);
                      let st = document.getElementById('clean-style');
                      if (!st) { st = document.createElement('style'); st.id = 'clean-style'; document.head.appendChild(st); }
                      st.textContent = `body *{visibility:hidden!important} canvas{visibility:visible!important} html,body{background:${bg}!important}`;
                      const c = [...el.querySelectorAll('canvas')].find(c => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
                      if (!c) return null;
                      const r = c.getBoundingClientRect();
                      return { x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(innerWidth, r.right) - Math.max(0, r.left), height: Math.min(innerHeight, r.bottom) - Math.max(0, r.top) };
                    }""",
                    [sec, CLEAN_BG[a.theme].get(sec, CLEAN_BG[a.theme]["*"])],
                )
                if rect is None:
                    print("skip (no canvas)", n, file=sys.stderr)
                    continue
                await pg.wait_for_timeout(300)
                await pg.screenshot(path=path, clip=rect)
                await pg.evaluate("document.getElementById('clean-style').textContent = ''")
            else:
                await pg.screenshot(path=path)
            print("shot", n, file=sys.stderr)
        await b.close()
        errs = [l for l in logs if l.startswith(("error", "pageerror"))]
        if errs:
            print("\n".join(errs[:30]), file=sys.stderr)

asyncio.run(main())
