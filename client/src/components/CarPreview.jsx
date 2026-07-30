import { useLayoutEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import Car3D from '../three/Car3D.jsx';
import SceneLighting from '../three/SceneLighting.jsx';

// Small live-rotating preview of the player's currently selected car model/color,
// shown on the controller's join screen so a pick actually means something visually.
export default function CarPreview({ model, color }) {
  return (
    <div style={{ width: '100%', height: 160, borderRadius: 12, overflow: 'hidden', background: '#12162a' }}>
      <Canvas dpr={[1, 1.5]} gl={{ alpha: false, antialias: true }}>
        <color attach="background" args={['#12162a']} />
        <PreviewCamera />
        <SceneLighting />
        <Spinner>
          <group position={[0, -0.35, 0]}>
            <Car3D w={1.4} h={2.4} color={color} model={model} />
          </group>
        </Spinner>
      </Canvas>
    </div>
  );
}

function Spinner({ children }) {
  const ref = useRef();
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.6;
  });
  return <group ref={ref}>{children}</group>;
}

function PreviewCamera() {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(2.1, 1.6, 2.6);
    camera.fov = 40;
    camera.near = 0.1;
    camera.far = 20;
    camera.lookAt(0, 0.2, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}
