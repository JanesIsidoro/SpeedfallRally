import { Billboard, Text } from '@react-three/drei';

// Always faces the camera. Positioned by the caller via a wrapping <group position>.
export default function PlayerLabel3D({ name, y = 1.6 }) {
  return (
    <Billboard position={[0, y, 0]}>
      <Text fontSize={0.28} color="#eef1f8" anchorX="center" anchorY="middle" outlineWidth={0.015} outlineColor="#0b0e1a">
        {(name || '').slice(0, 10)}
      </Text>
    </Billboard>
  );
}
