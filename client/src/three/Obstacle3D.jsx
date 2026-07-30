import { RoundedBox } from '@react-three/drei';

const BODY_COLOR = '#ff5a3d';
const CAP_COLOR = '#1a0f0a';

// Positioned by the caller via a wrapping <group position>.
export default function Obstacle3D({ width = 1.4, depth = 1, height = 0.6 }) {
  return (
    <group position={[0, height / 2, 0]}>
      <RoundedBox args={[width, height, depth]} radius={0.08} smoothness={2}>
        <meshStandardMaterial color={BODY_COLOR} emissive={BODY_COLOR} emissiveIntensity={0.25} roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[width, height * 0.18, depth]} radius={0.05} smoothness={2} position={[0, height * 0.42, 0]}>
        <meshStandardMaterial color={CAP_COLOR} transparent opacity={0.6} />
      </RoundedBox>
    </group>
  );
}
