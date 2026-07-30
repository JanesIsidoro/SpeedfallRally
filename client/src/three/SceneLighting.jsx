// Cheap 3-light rig, no shadow maps (biggest perf win for the phone-rendered
// controller view). Tinted toward the game's neon-arcade theme colors.
export default function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.55} color="#4a5580" />
      <directionalLight position={[5, 10, 5]} intensity={1.1} color="#ffffff" />
      <directionalLight position={[-4, 6, -6]} intensity={0.35} color="#3dd8ff" />
    </>
  );
}
