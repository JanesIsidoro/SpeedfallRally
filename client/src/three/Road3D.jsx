import { Line } from '@react-three/drei';

const GROUND_COLOR = '#0e1220';
const LANE_SHADE_OPACITY_A = 0.03;
const LANE_SHADE_OPACITY_B = 0.06;
const DIVIDER_COLOR = '#8f9bc9';
const COLLISION_COLOR = '#ff3d5a';

// Ground + lane shading + dashed dividers + a collision-zone marker strip.
// z runs from -trackLength (far, obstacle spawn) to +nearMargin (near, past the collision zone).
export default function Road3D({ laneCount, laneWidth, trackLength, nearMargin = 3, collisionZ }) {
  const totalWidth = laneCount * laneWidth;
  const totalDepth = trackLength + nearMargin;
  const centerZ = (nearMargin - trackLength) / 2;

  const lanes = Array.from({ length: laneCount }, (_, i) => {
    const x = i * laneWidth - totalWidth / 2 + laneWidth / 2;
    return { x, opacity: i % 2 === 0 ? LANE_SHADE_OPACITY_A : LANE_SHADE_OPACITY_B };
  });

  const dividerXs = Array.from({ length: laneCount - 1 }, (_, i) => (i + 1) * laneWidth - totalWidth / 2);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, centerZ]}>
        <planeGeometry args={[totalWidth, totalDepth]} />
        <meshStandardMaterial color={GROUND_COLOR} roughness={0.9} />
      </mesh>

      {lanes.map((lane) => (
        <mesh key={lane.x} rotation={[-Math.PI / 2, 0, 0]} position={[lane.x, 0.005, centerZ]}>
          <planeGeometry args={[laneWidth, totalDepth]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={lane.opacity} />
        </mesh>
      ))}

      {dividerXs.map((x) => (
        <Line
          key={x}
          points={[
            [x, 0.02, -trackLength],
            [x, 0.02, nearMargin],
          ]}
          color={DIVIDER_COLOR}
          transparent
          opacity={0.35}
          dashed
          dashSize={0.5}
          gapSize={0.4}
          lineWidth={1.5}
        />
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, collisionZ]}>
        <planeGeometry args={[totalWidth, 0.12]} />
        <meshBasicMaterial color={COLLISION_COLOR} transparent opacity={0.5} />
      </mesh>
    </group>
  );
}
