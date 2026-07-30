import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getCarBodyGeometry } from './carGeometry.js';

const WHEEL_COLOR = '#15182a';
const WINDOW_COLOR = '#080a14';
const ROOF_COLOR = '#ffffff';
const STRIPE_COLOR = '#ffffff';
const HEADLIGHT_COLOR = '#fff6c9';
const TAILLIGHT_COLOR = '#ff3d5a';
const BODY_HEIGHT = 0.5;

const wheelGeometry = new THREE.CylinderGeometry(1, 1, 1, 10);
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);

// Renders a low-poly car built from primitives, ported part-by-part from the old
// drawCar.js 2D path. Positioned by the caller via a wrapping <group position>.
export default function Car3D({ w = 1.3, h = 2.2, color = '#ff3d5a', crashed = false, invulnerable = false, boostActive = false }) {
  const bodyGeometry = useMemo(() => getCarBodyGeometry({ w, h, bodyHeight: BODY_HEIGHT }), [w, h]);

  const bodyColor = boostActive ? '#ffffff' : color;
  const opacity = crashed ? 0.35 : 1;

  const bodyW = w * 0.82;
  const noseW = w * 0.5;
  const front = -h * 0.5;
  const back = h * 0.5;
  const wheelW = w * 0.16;
  const wheelLen = h * 0.24;
  const wheelRadius = wheelW * 0.5;
  const groundY = wheelRadius;
  const wheelSideX = bodyW / 2 + wheelW * 0.35;
  const axles = [front + h * 0.2, back - h * 0.22];

  const glowRef = useRef();
  useFrame(({ clock }) => {
    if (glowRef.current) {
      glowRef.current.material.opacity = 0.12 + Math.sin(clock.getElapsedTime() * 4) * 0.04;
    }
  });

  return (
    <group rotation={[0, crashed ? Math.PI / 4 : 0, crashed ? Math.PI / 9 : 0]}>
      <group position={[0, groundY, 0]}>
        {axles.map((axleZ) =>
          [-1, 1].map((side) => (
            <mesh
              key={`wheel-${axleZ}-${side}`}
              geometry={wheelGeometry}
              position={[side * wheelSideX, 0, axleZ]}
              rotation={[0, 0, Math.PI / 2]}
              scale={[wheelRadius, wheelLen * 0.5, wheelRadius]}
            >
              <meshStandardMaterial color={WHEEL_COLOR} roughness={0.8} />
            </mesh>
          ))
        )}

        <mesh geometry={bodyGeometry} position={[0, BODY_HEIGHT / 2, 0]}>
          <meshStandardMaterial
            color={bodyColor}
            roughness={0.4}
            metalness={0.3}
            emissive={boostActive ? '#ffffff' : '#000000'}
            emissiveIntensity={boostActive ? 0.5 : 0}
            transparent
            opacity={opacity}
          />
        </mesh>

        <mesh
          geometry={boxGeometry}
          position={[0, BODY_HEIGHT * 0.85, back - h * 0.25]}
          scale={[bodyW * 0.64, BODY_HEIGHT * 0.4, h * 0.14]}
        >
          <meshStandardMaterial color={WINDOW_COLOR} transparent opacity={0.7 * opacity} />
        </mesh>

        <mesh
          geometry={boxGeometry}
          position={[0, BODY_HEIGHT * 0.85, front + h * 0.46]}
          scale={[bodyW * 0.76, BODY_HEIGHT * 0.4, h * 0.2]}
        >
          <meshStandardMaterial color={WINDOW_COLOR} transparent opacity={0.7 * opacity} />
        </mesh>

        <mesh
          geometry={boxGeometry}
          position={[0, BODY_HEIGHT * 1.05, front + h * 0.64]}
          scale={[bodyW * 0.6, BODY_HEIGHT * 0.15, h * 0.18]}
        >
          <meshStandardMaterial color={ROOF_COLOR} transparent opacity={0.22 * opacity} />
        </mesh>

        <mesh geometry={boxGeometry} position={[0, BODY_HEIGHT + 0.01, 0]} scale={[w * 0.1, 0.02, h * 0.92]}>
          <meshStandardMaterial color={STRIPE_COLOR} transparent opacity={0.32 * opacity} />
        </mesh>

        {[-1, 1].map((side) => (
          <mesh
            key={`head-${side}`}
            geometry={boxGeometry}
            position={[side * noseW * 0.3, BODY_HEIGHT * 0.5, front + h * 0.02]}
            scale={[noseW * 0.28, BODY_HEIGHT * 0.3, h * 0.05]}
          >
            <meshStandardMaterial
              color={HEADLIGHT_COLOR}
              emissive={HEADLIGHT_COLOR}
              emissiveIntensity={1.2}
              transparent
              opacity={opacity}
            />
          </mesh>
        ))}

        {[-1, 1].map((side) => (
          <mesh
            key={`tail-${side}`}
            geometry={boxGeometry}
            position={[side * bodyW * 0.29, BODY_HEIGHT * 0.5, back - h * 0.03]}
            scale={[bodyW * 0.22, BODY_HEIGHT * 0.3, h * 0.05]}
          >
            <meshStandardMaterial
              color={TAILLIGHT_COLOR}
              emissive={TAILLIGHT_COLOR}
              emissiveIntensity={1.2}
              transparent
              opacity={opacity}
            />
          </mesh>
        ))}

        {invulnerable && !crashed && (
          <>
            <mesh ref={glowRef} position={[0, BODY_HEIGHT * 0.6, 0]}>
              <sphereGeometry args={[Math.max(w, h) * 0.55, 12, 12]} />
              <meshBasicMaterial color={color} transparent opacity={0.16} depthWrite={false} />
            </mesh>
            <pointLight color={color} intensity={0.8} distance={2.5} position={[0, BODY_HEIGHT, 0]} />
          </>
        )}
      </group>
    </group>
  );
}
