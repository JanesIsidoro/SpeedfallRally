import { useLayoutEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { LANE_COUNT, colorForIndex } from '../constants.js';
import { laneToX, posToZ } from '../three/laneMath.js';
import Road3D from '../three/Road3D.jsx';
import Car3D from '../three/Car3D.jsx';
import Obstacle3D from '../three/Obstacle3D.jsx';
import PlayerLabel3D from '../three/PlayerLabel3D.jsx';
import SceneLighting from '../three/SceneLighting.jsx';

const COLLISION_ZONE_PCT = 76; // visual placement only; server owns actual collision timing
const LANE_WIDTH = 2.4;
const TRACK_LENGTH = 22;
const NEAR_MARGIN = 3;
const CAR_W = 1.3;
const CAR_H = 2.2;
const OBSTACLE_W = LANE_WIDTH * 0.62;
const OBSTACLE_D = 1;
const OBSTACLE_H = 0.6;

const layout = { laneCount: LANE_COUNT, laneWidth: LANE_WIDTH, trackLength: TRACK_LENGTH };

export default function TrackCanvas({ gameState, playerOrder }) {
  const collisionZ = posToZ(COLLISION_ZONE_PCT, layout);
  const carZ = collisionZ + 1.4;

  return (
    <div style={{ width: '100%', height: '100%', borderRadius: 12, overflow: 'hidden' }}>
      <Canvas dpr={[1, 1.5]} gl={{ alpha: false, antialias: true }}>
        <color attach="background" args={['#0e1220']} />
        <fog attach="fog" args={['#0e1220', TRACK_LENGTH * 0.6, TRACK_LENGTH * 1.3]} />
        <HostCamera target={[0, 1, -TRACK_LENGTH * 0.55]} />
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

        <Players gameState={gameState} playerOrder={playerOrder} carZ={carZ} />
      </Canvas>
    </div>
  );
}

function Players({ gameState, playerOrder, carZ }) {
  const players = gameState?.players || [];
  const order = playerOrder && playerOrder.length ? playerOrder : players.map((p) => p.id);

  return players.map((player) => {
    const idx = Math.max(0, order.indexOf(player.id));
    const color = player.color || colorForIndex(idx);
    const x = laneToX(player.lane, layout);
    return (
      <group key={player.id} position={[x, 0, carZ]}>
        <Car3D
          w={CAR_W}
          h={CAR_H}
          color={color}
          model={player.carModel}
          crashed={player.crashed}
          invulnerable={player.invulnerable && !player.crashed}
          boostActive={player.boostActive}
          jumping={player.jumping}
        />
        <PlayerLabel3D name={player.name} y={1.5} />
      </group>
    );
  });
}

function HostCamera({ target }) {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(0, 8.5, 9);
    camera.fov = 50;
    camera.near = 0.1;
    camera.far = 100;
    camera.lookAt(...target);
    camera.updateProjectionMatrix();
  }, [camera, target]);
  return null;
}
