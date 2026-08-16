import { nanoid } from 'nanoid';
import {
  LANE_COUNT,
  CAR_MODEL_IDS,
  DEFAULT_CAR_COLOR,
  MATCH_DURATION_SEC,
  SPEEDUP_INTERVAL_SEC,
  MAX_SPEED_LEVEL,
  BASE_POINTS_PER_SEC,
  CRASH_PENALTY_RATIO,
  SPINOUT_MS,
  INVULNERABLE_MS,
  LANE_CHANGE_COOLDOWN_MS,
  BOOST_CHARGE_MS,
  BOOST_DURATION_MS,
  BOOST_SCORE_MULTIPLIER,
  JUMP_DURATION_MS,
  JUMP_COOLDOWN_MS,
  OBSTACLE_BASE_GAP_MS,
  OBSTACLE_MIN_GAP_MS,
  OBSTACLE_GAP_SHRINK_PER_LEVEL_MS,
  OBSTACLE_BASE_SPEED_PCT_PER_SEC,
  OBSTACLE_SPEED_PCT_PER_LEVEL,
  COLLISION_ZONE_PCT,
  MAX_BLOCKED_LANES,
} from './constants.js';

function makeRoomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous chars
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function startingLane() {
  return Math.floor(LANE_COUNT / 2);
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function sanitizeCarModel(carModel) {
  return CAR_MODEL_IDS.includes(carModel) ? carModel : CAR_MODEL_IDS[0];
}

function sanitizeColor(color) {
  return typeof color === 'string' && HEX_COLOR_RE.test(color) ? color : DEFAULT_CAR_COLOR;
}

export class Room {
  constructor(code, hostSocketId) {
    this.code = code;
    this.hostSocketId = hostSocketId;
    this.state = 'lobby'; // lobby | active | ended
    this.players = new Map(); // playerId -> player
    this.obstacles = [];
    this.nextObstacleId = 1;
    this.lastObstacleSpawnAt = 0;
    this.startedAt = null;
    this.gameTime = 0;
    this.speedLevel = 1;
    this.loop = null;
  }

  get playerList() {
    return Array.from(this.players.values());
  }

  addPlayer(socketId, name, { carModel, color } = {}) {
    const id = `p_${nanoid(8)}`;
    const player = {
      id,
      socketId,
      name: name?.slice(0, 16) || 'Racer',
      carModel: sanitizeCarModel(carModel),
      color: sanitizeColor(color),
      lane: startingLane(),
      score: 0,
      crashed: false,
      crashedAt: 0,
      invulnerableUntil: Date.now() + INVULNERABLE_MS,
      lastLaneChangeAt: 0,
      boostReadyAt: 0,
      boostActiveUntil: 0,
      jumpReadyAt: 0,
      jumpUntil: 0,
      crashes: 0,
      shieldTimeMs: 0,
      connected: true,
    };
    this.players.set(id, player);
    return player;
  }

  removePlayerBySocket(socketId) {
    for (const player of this.players.values()) {
      if (player.socketId === socketId) {
        player.connected = false;
      }
    }
  }

  getPlayerBySocket(socketId) {
    return this.playerList.find((p) => p.socketId === socketId);
  }

  handleInput(playerId, { direction, action } = {}) {
    const player = this.players.get(playerId);
    if (!player || this.state !== 'active') return;
    const now = Date.now();

    if (direction === -1 || direction === 1) {
      if (now - player.lastLaneChangeAt >= LANE_CHANGE_COOLDOWN_MS) {
        player.lane = Math.min(LANE_COUNT - 1, Math.max(0, player.lane + direction));
        player.lastLaneChangeAt = now;
      }
    }

    if (action === 'use_item' && !player.crashed) {
      if (now >= player.boostReadyAt) {
        player.boostActiveUntil = now + BOOST_DURATION_MS;
        player.boostReadyAt = now + BOOST_DURATION_MS + BOOST_CHARGE_MS;
      }
    }

    if (action === 'jump' && !player.crashed) {
      if (now >= player.jumpReadyAt) {
        player.jumpUntil = now + JUMP_DURATION_MS;
        player.jumpReadyAt = now + JUMP_DURATION_MS + JUMP_COOLDOWN_MS;
      }
    }
  }

  start() {
    this.state = 'active';
    this.startedAt = Date.now();
    this.gameTime = 0;
    this.speedLevel = 1;
    this.obstacles = [];
    this.lastObstacleSpawnAt = Date.now();
    for (const player of this.players.values()) {
      player.lane = startingLane();
      player.score = 0;
      player.crashed = false;
      player.crashes = 0;
      player.shieldTimeMs = 0;
      player.boostReadyAt = 0;
      player.boostActiveUntil = 0;
      player.jumpReadyAt = 0;
      player.jumpUntil = 0;
      player.invulnerableUntil = Date.now() + INVULNERABLE_MS;
    }
  }

  spawnObstacleWave(levelFloat) {
    // Spawn a wave that always leaves at least a couple of lanes open so the
    // track is never mostly-blocked, even at max difficulty.
    const laneCount = LANE_COUNT;
    const blockedLanes = new Set();
    const maxBlocked = Math.min(
      MAX_BLOCKED_LANES,
      laneCount - 1,
      1 + Math.floor(levelFloat / 5)
    );
    const laneOrder = Array.from({ length: laneCount }, (_, i) => i).sort(() => Math.random() - 0.5);
    for (let i = 0; i < maxBlocked; i++) {
      blockedLanes.add(laneOrder[i]);
    }
    for (const lane of blockedLanes) {
      this.obstacles.push({ id: this.nextObstacleId++, lane, pos: 0 });
    }
  }

  tick() {
    const now = Date.now();
    if (this.state !== 'active') return null;

    const dt = 1 / 30; // seconds, fixed step matches TICK_RATE_HZ
    this.gameTime = (now - this.startedAt) / 1000;

    if (this.gameTime >= MATCH_DURATION_SEC) {
      return this.end();
    }

    this.speedLevel = Math.min(
      MAX_SPEED_LEVEL,
      Math.floor(this.gameTime / SPEEDUP_INTERVAL_SEC) + 1
    );
    // Continuous (non-stepped) difficulty value used for obstacle pacing/speed so the
    // ramp is smooth instead of jolting every SPEEDUP_INTERVAL_SEC. speedLevel above
    // stays integer-stepped since it drives the score multiplier and the UI readout.
    const levelFloat = Math.min(MAX_SPEED_LEVEL, 1 + this.gameTime / SPEEDUP_INTERVAL_SEC);

    // Spawn obstacles
    const gap = Math.max(
      OBSTACLE_MIN_GAP_MS,
      OBSTACLE_BASE_GAP_MS - (levelFloat - 1) * OBSTACLE_GAP_SHRINK_PER_LEVEL_MS
    );
    if (now - this.lastObstacleSpawnAt >= gap) {
      this.spawnObstacleWave(levelFloat);
      this.lastObstacleSpawnAt = now;
    }

    // Move obstacles & detect collisions
    const speedPctPerSec =
      OBSTACLE_BASE_SPEED_PCT_PER_SEC + levelFloat * OBSTACLE_SPEED_PCT_PER_LEVEL;
    const crashedThisTick = [];
    const survivors = [];
    for (const obstacle of this.obstacles) {
      const prevPos = obstacle.pos;
      obstacle.pos += speedPctPerSec * dt;
      if (
        prevPos < COLLISION_ZONE_PCT &&
        obstacle.pos >= COLLISION_ZONE_PCT &&
        !obstacle.resolved
      ) {
        for (const player of this.players.values()) {
          if (
            player.connected &&
            !player.crashed &&
            player.lane === obstacle.lane &&
            player.invulnerableUntil <= now &&
            player.jumpUntil <= now
          ) {
            crashedThisTick.push(player);
          }
        }
        obstacle.resolved = true;
      }
      if (obstacle.pos <= 105) survivors.push(obstacle);
    }
    this.obstacles = survivors;

    for (const player of crashedThisTick) {
      player.crashed = true;
      player.crashedAt = now;
      player.crashes += 1;
      player.score = Math.max(0, Math.round(player.score * (1 - CRASH_PENALTY_RATIO)));
      player.boostActiveUntil = 0;
    }

    // Respawn crashed players after spinout
    for (const player of this.players.values()) {
      if (player.crashed && now - player.crashedAt >= SPINOUT_MS) {
        player.crashed = false;
        player.invulnerableUntil = now + INVULNERABLE_MS;
      }
    }

    // Score accrual & shield time tracking
    for (const player of this.players.values()) {
      if (!player.connected) continue;
      const boosted = player.boostActiveUntil > now;
      if (!player.crashed) {
        const multiplier = boosted ? BOOST_SCORE_MULTIPLIER : 1;
        player.score += BASE_POINTS_PER_SEC * this.speedLevel * multiplier * dt;
      }
      if (boosted) player.shieldTimeMs += dt * 1000;
    }

    return {
      crashedPlayerIds: crashedThisTick.map((p) => p.id),
    };
  }

  end() {
    this.state = 'ended';
    this.stopLoop();
    return { ended: true };
  }

  stopLoop() {
    if (this.loop) {
      clearInterval(this.loop);
      this.loop = null;
    }
  }

  serializeState() {
    const now = Date.now();
    return {
      roomCode: this.code,
      state: this.state,
      gameTime: Math.round(this.gameTime),
      timeRemaining: Math.max(0, Math.round(MATCH_DURATION_SEC - this.gameTime)),
      speedLevel: this.speedLevel,
      obstacles: this.obstacles.map((o) => ({ id: o.id, lane: o.lane, pos: Math.round(o.pos * 10) / 10 })),
      players: this.playerList.map((p) => ({
        id: p.id,
        name: p.name,
        carModel: p.carModel,
        color: p.color,
        score: Math.round(p.score),
        lane: p.lane,
        crashed: p.crashed,
        invulnerable: p.invulnerableUntil > now,
        boostActive: p.boostActiveUntil > now,
        boostReadyInMs: Math.max(0, p.boostReadyAt - now),
        jumping: p.jumpUntil > now,
        jumpReadyInMs: Math.max(0, p.jumpReadyAt - now),
        connected: p.connected,
      })),
    };
  }

  computeResults() {
    const players = this.playerList;
    const ranked = [...players].sort((a, b) => b.score - a.score);
    const mostCrashes = [...players].sort((a, b) => b.crashes - a.crashes)[0];
    const shieldMaster = [...players].sort((a, b) => b.shieldTimeMs - a.shieldTimeMs)[0];
    return {
      leaderboard: ranked.map((p) => ({
        id: p.id,
        name: p.name,
        carModel: p.carModel,
        color: p.color,
        score: Math.round(p.score),
        crashes: p.crashes,
      })),
      winner: ranked[0] ? { id: ranked[0].id, name: ranked[0].name, score: Math.round(ranked[0].score) } : null,
      awards: {
        mostCrashes: mostCrashes && mostCrashes.crashes > 0
          ? { id: mostCrashes.id, name: mostCrashes.name, crashes: mostCrashes.crashes }
          : null,
        shieldMaster: shieldMaster && shieldMaster.shieldTimeMs > 0
          ? { id: shieldMaster.id, name: shieldMaster.name, shieldTimeMs: Math.round(shieldMaster.shieldTimeMs) }
          : null,
      },
    };
  }
}

export function generateUniqueRoomCode(existingCodes) {
  let code;
  do {
    code = makeRoomCode();
  } while (existingCodes.has(code));
  return code;
}
