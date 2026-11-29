import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor, AdaptiveDpr } from '@react-three/drei';
import * as THREE from 'three';
import { quality } from '../lib/quality';
import { useInView } from '../hooks/useInView';
import { registerScene } from '../lib/sceneQueue';

/**
 * Runs once the scene's content has resolved: compiles shaders and draws one
 * frame even while the canvas is off screen (frameloop "never"), so textures,
 * programs and the environment map are on the GPU before the visitor arrives.
 */
function Warmup({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    let off = false;
    (async () => {
      try {
        await gl.compileAsync(scene, camera);
      } catch {
        /* older drivers: the first render compiles instead */
      }
      if (off) return;
      advance(performance.now());
      requestAnimationFrame(() => !off && onReady());
    })();
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

interface Props {
  children: ReactNode;
  /** Static render shown when WebGL is unavailable or fails. File in /public/renders. */
  fallback: string;
  fallbackAlt: string;
  camera?: { position: [number, number, number]; fov?: number; near?: number; far?: number };
  className?: string;
  /** @deprecated kept for call-site compatibility; scenes always pause off-screen. */
  alwaysRender?: boolean;
  clipping?: boolean;
  shadows?: boolean;
}

class GLBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Fallback({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}renders/${document.documentElement.dataset.theme === 'ivory' ? 'ivory' : 'pearl'}/${src}`}
      alt={alt}
      className="absolute inset-0 h-full w-full object-cover"
      loading="lazy"
      decoding="async"
    />
  );
}

/**
 * Lazy WebGL canvas: mounts when near the viewport, pauses when offscreen,
 * lowers pixel ratio under load, and swaps to a pre-rendered image when WebGL
 * is missing or the context is lost.
 */
export function SceneCanvas({ children, fallback, fallbackAlt, camera, className = '', clipping, shadows = true }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const { active } = useInView(wrap, '0px', '15%');
  const q = quality();
  const [dpr, setDpr] = useState(q.dpr[1]);
  const [lost, setLost] = useState(false);
  const fb = <Fallback src={fallback} alt={fallbackAlt} />;
  const useGL = q.tier !== 'none' && !lost;
  // Mounting is scheduled by the scene queue (in view now, or warmed up just ahead).
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const handle = useRef<ReturnType<typeof registerScene> | null>(null);
  useEffect(() => {
    if (!useGL || !wrap.current) return;
    const h = registerScene(wrap.current, () => setMounted(true));
    handle.current = h;
    return () => h.unregister();
  }, [useGL]);
  const onReady = () => {
    setReady(true);
    handle.current?.ready();
  };

  return (
    <div ref={wrap} data-scene={fallback.replace(/\.\w+$/, '')} className={`absolute inset-0 ${className}`} role="img" aria-label={fallbackAlt}>
      {!useGL && fb}
      {useGL && mounted && (
        <GLBoundary fallback={fb}>
          <Canvas
            frameloop={active ? 'always' : 'never'}
            dpr={dpr}
            shadows={shadows && q.shadows ? 'soft' : false}
            camera={{ fov: 35, near: 0.1, far: 200, ...camera }}
            gl={{ antialias: q.tier !== 'low', powerPreference: 'high-performance', alpha: true, preserveDrawingBuffer: false }}
            onCreated={({ gl }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.05;
              gl.localClippingEnabled = !!clipping;
              gl.domElement.addEventListener('webglcontextlost', () => setLost(true));
            }}
            aria-hidden="true"
            style={{ opacity: ready ? 1 : 0, transition: 'opacity 0.6s ease' }}
          >
            <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.25))} flipflops={3} onFallback={() => setDpr(1)} />
            <AdaptiveDpr pixelated={false} />
            <Suspense fallback={null}>
              {children}
              <Warmup onReady={onReady} />
            </Suspense>
          </Canvas>
        </GLBoundary>
      )}
    </div>
  );
}
