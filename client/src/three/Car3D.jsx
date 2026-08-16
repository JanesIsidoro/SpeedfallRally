import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getCarBodyGeometry } from './carGeometry.js';
import { getCarModel } from './carModels.js';
import { JUMP_DURATION_MS } from '../constants.js';

const JUMP_HEIGHT = 1.1;
const JUMP_DURATION_SEC = JUMP_DURATION_MS / 1000;

const WHEEL_COLOR = '#15182a';
const WINDOW_COLOR = '#080a14';
const ROOF_COLOR = '#ffffff';
const STRIPE_COLOR = '#ffffff';
const HEADLIGHT_COLOR = '#fff6c9';
const TAILLIGHT_COLOR = '#ff3d5a';
const BED_RAIL_COLOR = '#0d0f1c';

const wheelGeometry = new THREE.CylinderGeometry(1, 1, 1, 10);
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);

// Renders a low-poly car built from primitives, ported part-by-part from the old
// drawCar.js 2D path, with per-`model` proportions/decorations layered on top
// (see carModels.js) so different archetypes stay visually distinct.
// Positioned by the caller via a wrapping <group position>.
export default function Car3D({
  w = 1.3,
  h = 2.2,
  color = '#ff3d5a',
  model = 'sedan',
  crashed = false,
  invulnerable = false,
  boostActive = false,
  jumping = false,
}) {
  const cfg = getCarModel(model);
  const { bodyWRatio, noseWRatio, noseTaper, tailTaper, bodyHeight, wheelScale, roofStyle, hasSpoiler, hasBedRail } = cfg;

  const bodyGeometry = useMemo(
    () => getCarBodyGeometry({ w, h, bodyHeight, bodyWRatio, noseWRatio, noseTaper, tailTaper }),
    [w, h, bodyHeight, bodyWRatio, noseWRatio, noseTaper, tailTaper]
  );

  const bodyColor = boostActive ? '#ffffff' : color;
  const opacity = crashed ? 0.35 : 1;

  const bodyW = w * bodyWRatio;
  const noseW = w * noseWRatio;
  const front = -h * 0.5;
  const back = h * 0.5;
  const wheelW = w * 0.16 * wheelScale;
  const wheelLen = h * 0.24 * wheelScale;
  const wheelRadius = wheelW * 0.5;
  const groundY = wheelRadius;
  const wheelSideX = bodyW / 2 + wheelW * 0.35;
  const axles = [front + h * Math.max(noseTaper, 0.16), back - h * Math.max(tailTaper, 0.1)];

  const glowRef = useRef();
  const hopRef = useRef();
  const jumpStartRef = useRef(null);
  const wasJumpingRef = useRef(false);
  useFrame(({ clock }) => {
    if (glowRef.current) {
      glowRef.current.material.opacity = 0.12 + Math.sin(clock.getElapsedTime() * 4) * 0.04;
    }

    const t = clock.getElapsedTime();
    if (jumping && !wasJumpingRef.current) {
      jumpStartRef.current = t;
    }
    wasJumpingRef.current = jumping;

    let hop = 0;
    if (jumpStartRef.current !== null) {
      const elapsed = t - jumpStartRef.current;
      if (elapsed >= 0 && elapsed <= JUMP_DURATION_SEC) {
        hop = Math.sin((elapsed / JUMP_DURATION_SEC) * Math.PI) * JUMP_HEIGHT;
      } else {
        jumpStartRef.current = null;
      }
    }
    if (hopRef.current) hopRef.current.position.y = hop;
  });

  const roof = roofDecoration(roofStyle, { bodyW, h, front, back, bodyHeight });

  return (
    <group ref={hopRef}>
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

        <mesh geometry={bodyGeometry} position={[0, bodyHeight / 2, 0]}>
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

        {roofStyle !== 'cab' && (
          <mesh
            geometry={boxGeometry}
            position={[0, bodyHeight * 0.85, back - h * 0.25]}
            scale={[bodyW * 0.64, bodyHeight * 0.4, h * 0.14]}
          >
            <meshStandardMaterial color={WINDOW_COLOR} transparent opacity={0.7 * opacity} />
          </mesh>
        )}

        <mesh
          geometry={boxGeometry}
          position={[0, bodyHeight * 0.85, front + h * 0.46]}
          scale={[bodyW * 0.76, bodyHeight * 0.4, h * 0.2]}
        >
          <meshStandardMaterial color={WINDOW_COLOR} transparent opacity={0.7 * opacity} />
        </mesh>

        <mesh geometry={boxGeometry} position={roof.position} scale={roof.scale}>
          <meshStandardMaterial color={ROOF_COLOR} transparent opacity={0.22 * opacity} />
        </mesh>

        <mesh geometry={boxGeometry} position={[0, bodyHeight + 0.01, 0]} scale={[w * 0.1, 0.02, h * 0.92]}>
          <meshStandardMaterial color={STRIPE_COLOR} transparent opacity={0.32 * opacity} />
        </mesh>

        {[-1, 1].map((side) => (
          <mesh
            key={`head-${side}`}
            geometry={boxGeometry}
            position={[side * noseW * 0.3, bodyHeight * 0.5, front + h * 0.02]}
            scale={[noseW * 0.28, bodyHeight * 0.3, h * 0.05]}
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
            position={[side * bodyW * 0.29, bodyHeight * 0.5, back - h * 0.03]}
            scale={[bodyW * 0.22, bodyHeight * 0.3, h * 0.05]}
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

        {hasSpoiler && (
          <>
            {[-1, 1].map((side) => (
              <mesh
                key={`strut-${side}`}
                geometry={boxGeometry}
                position={[side * bodyW * 0.36, bodyHeight * 1.25, back - h * 0.08]}
                scale={[w * 0.05, bodyHeight * 0.9, h * 0.03]}
              >
                <meshStandardMaterial color={WHEEL_COLOR} />
              </mesh>
            ))}
            <mesh
              geometry={boxGeometry}
              position={[0, bodyHeight * 1.7, back - h * 0.08]}
              scale={[bodyW * 0.85, bodyHeight * 0.14, h * 0.09]}
            >
              <meshStandardMaterial color={bodyColor} roughness={0.4} metalness={0.3} transparent opacity={opacity} />
            </mesh>
          </>
        )}

        {hasBedRail && (
          <>
            {[-1, 1].map((side) => (
              <mesh
                key={`bedrail-${side}`}
                geometry={boxGeometry}
                position={[side * bodyW * 0.44, bodyHeight * 1.15, back - h * 0.2]}
                scale={[w * 0.05, bodyHeight * 0.5, h * 0.36]}
              >
                <meshStandardMaterial color={BED_RAIL_COLOR} />
              </mesh>
            ))}
            <mesh
              geometry={boxGeometry}
              position={[0, bodyHeight * 1.15, back - h * 0.03]}
              scale={[bodyW * 0.88, bodyHeight * 0.5, w * 0.05]}
            >
              <meshStandardMaterial color={BED_RAIL_COLOR} />
            </mesh>
          </>
        )}

        {invulnerable && !crashed && (
          <>
            <mesh ref={glowRef} position={[0, bodyHeight * 0.6, 0]}>
              <sphereGeometry args={[Math.max(w, h) * 0.55, 12, 12]} />
              <meshBasicMaterial color={color} transparent opacity={0.16} depthWrite={false} />
            </mesh>
            <pointLight color={color} intensity={0.8} distance={2.5} position={[0, bodyHeight, 0]} />
          </>
        )}
      </group>
    </group>
    </group>
  );
}

function roofDecoration(roofStyle, { bodyW, h, front, back, bodyHeight }) {
  switch (roofStyle) {
    case 'cab':
      return {
        position: [0, bodyHeight * 1.3, front + h * 0.45],
        scale: [bodyW * 0.62, bodyHeight * 0.5, h * 0.34],
      };
    case 'bubble':
      return {
        position: [0, bodyHeight * 1.15, 0],
        scale: [bodyW * 0.66, bodyHeight * 0.35, h * 0.55],
      };
    case 'low':
      return {
        position: [0, bodyHeight * 0.95, front + h * 0.62],
        scale: [bodyW * 0.6, bodyHeight * 0.12, h * 0.16],
      };
    case 'sedan':
    default:
      return {
        position: [0, bodyHeight * 1.05, front + h * 0.64],
        scale: [bodyW * 0.6, bodyHeight * 0.15, h * 0.18],
      };
  }
}
