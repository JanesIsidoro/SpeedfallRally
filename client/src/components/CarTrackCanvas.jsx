import { useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { LANE_COUNT, colorForIndex } from '../constants.js';
import { laneToX, posToZ } from '../three/laneMath.js';
import Road3D from '../three/Road3D.jsx';
import Car3D from '../three/Car3D.jsx';
import Obstacle3D from '../three/Obstacle3D.jsx';
import SceneLighting from '../three/SceneLighting.jsx';

const COLLISION_ZONE_PCT = 70; // visual placement only; server owns actual collision timing
const LANE_WIDTH = 2.0;
const TRACK_LENGTH = 16;
const NEAR_MARGIN = 2;
const CAR_W = 1.4;
const CAR_H = 2.4;
const OBSTACLE_W = LANE_WIDTH * 0.66;
const OBSTACLE_D = 1;
const OBSTACLE_H = 0.6;

const layout = { laneCount: LANE_COUNT, laneWidth: LANE_WIDTH, trackLength: TRACK_LENGTH };

function colorForPlayerId(id) {
  if (!id) return colorForIndex(0);
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return colorForIndex(hash);
}

export default function CarTrackCanvas({ gameState, me }) {
  const collisionZ = posToZ(COLLISION_ZONE_PCT, layout);
  const carZ = collisionZ + 1.2;
  const lane = me?.lane ?? Math.floor(LANE_COUNT / 2);
  const color = me?.color || colorForPlayerId(me?.id);

  return (
    <div style={{ width: '100%', height: '100%', borderRadius: 14, overflow: 'hidden' }}>
      <Canvas dpr={[1, 1.5]} gl={{ alpha: false, antialias: true }}>
        <color attach="background" args={['#12162a']} />
        <ChaseCamera lane={lane} />
        <SceneLighting />
        <Road3D
          laneCount={LANE_COUNT}
          laneWidth={LANE_WIDTH}
          trackLength={TRACK_LENGTH}
          nearMargin={NEAR_MARGIN}
          collisionZ={collisionZ}
        />

        {(gameState?.obstacles || []).map((obstacle) => (
          <group key={obstacle.id} position={[laneToX(obstacle.lane, layout), 0, posToZ(obstacle.pos, layout)]}>
            <Obstacle3D width={OBSTACLE_W} depth={OBSTACLE_D} height={OBSTACLE_H} />
          </group>
        ))}

        {me && (
          <group position={[laneToX(lane, layout), 0, carZ]}>
            <Car3D
              w={CAR_W}
              h={CAR_H}
              color={color}
              model={me.carModel}
              crashed={me.crashed}
              invulnerable={me.invulnerable && !me.crashed}
              boostActive={me.boostActive}
              jumping={me.jumping}
            />
          </group>
        )}
      </Canvas>
    </div>
  );
}

function ChaseCamera({ lane }) {
  const { camera } = useThree();
  const targetX = laneToX(lane, layout);
  const initialized = useRef(false);

  useFrame((_, delta) => {
    if (!initialized.current) {
      camera.position.set(targetX, 3.2, 4.2);
      camera.fov = 62;
      camera.near = 0.1;
      camera.far = 60;
      camera.updateProjectionMatrix();
      initialized.current = true;
    } else {
      camera.position.x += (targetX - camera.position.x) * Math.min(1, delta * 6);
    }
    camera.lookAt(camera.position.x, 0.5, -TRACK_LENGTH * 0.5);
  });

  return null;
}
