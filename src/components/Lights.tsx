import { Environment, Lightformer } from '@react-three/drei';
import { quality } from '../lib/quality';

/**
 * Procedural studio lighting: a key light with soft shadows plus an
 * environment built from Lightformers (no HDR download).
 */
export function StudioLights({ warm = true, intensity = 1, shadowSize = 6, keyPos = [5, 8, 5] as [number, number, number], env = true }) {
  const q = quality();
  return (
    <>
      <ambientLight intensity={0.18 * intensity} />
      <hemisphereLight args={[warm ? '#FFF3E0' : '#EAF2EC', '#3A2A1A', 0.35 * intensity]} />
      <directionalLight
        position={keyPos}
        intensity={2.2 * intensity}
        color={warm ? '#FFEBD2' : '#F2F7F3'}
        castShadow={q.shadows}
        shadow-mapSize={[q.shadowMap, q.shadowMap]}
        shadow-camera-left={-shadowSize}
        shadow-camera-right={shadowSize}
        shadow-camera-top={shadowSize}
        shadow-camera-bottom={-shadowSize}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      {env && (
        <Environment resolution={q.tier === 'high' ? 256 : 128} frames={1}>
          <Lightformer form="rect" intensity={2.4} color="#FFF5E6" position={[0, 6, 3]} scale={[10, 3, 1]} rotation-x={Math.PI / 2.4} />
          <Lightformer form="rect" intensity={1.2} color="#F6F1E7" position={[-6, 2, 1]} scale={[3, 6, 1]} rotation-y={Math.PI / 2} />
          <Lightformer form="rect" intensity={0.9} color="#DCE9DF" position={[6, 2, -2]} scale={[3, 6, 1]} rotation-y={-Math.PI / 2} />
          <Lightformer form="ring" intensity={0.6} color="#BE8F5A" position={[0, -2, -6]} scale={4} />
        </Environment>
      )}
    </>
  );
}
