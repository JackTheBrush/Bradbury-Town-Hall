export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
export const GROUND_Y = 448;
export const VICTORY_DISTANCE = 1300;

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type EnemyKind = 'labour' | 'green' | 'snp' | 'libdem';

export type PickupKind = 'market' | 'shield' | 'heritage';

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dashTimer: number;
  dashCooldown: number;
  invulnTimer: number;
  shielded: boolean;
  hp: number;
  maxHp: number;
  squashX: number;
  squashY: number;
  stridePhase: number;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  label: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  baseY: number;
  age: number;
  telegraphTimer: number;
  active: boolean;
  hitFlashTimer: number;
}

export interface PickupEntity {
  id: number;
  kind: PickupKind;
  label: string;
  x: number;
  y: number;
  radius: number;
  bobPhase: number;
  collected: boolean;
}

export interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
  dashJustPressed: boolean;
}

export interface GameStageInfo {
  index: number;
  year: string;
  name: string;
  minDistance: number;
}

export const GAME_STAGES: GameStageInfo[] = [
  { index: 0, year: '2017', name: 'SNP Departure', minDistance: 0 },
  { index: 1, year: '2020', name: 'Lib Dem Crossing', minDistance: 250 },
  { index: 2, year: '2023', name: 'Conservative Bench', minDistance: 550 },
  { index: 3, year: '2026', name: 'Restore Britain', minDistance: 900 },
];

export interface GameWorld {
  phase: GamePhase;
  elapsed: number;
  distance: number;
  score: number;
  bestScore: number;
  combo: number;
  dodgedCount: number;
  hitstopTimer: number;
  trauma: number;
  spawnTimer: number;
  pickupTimer: number;
  nextId: number;
  scrollOffset: number;
  player: PlayerState;
  enemies: EnemyEntity[];
  pickups: PickupEntity[];
  particles: ParticleSlot[];
  lastEvent: 'none' | 'jump' | 'dash' | 'pickup' | 'shield_break' | 'hurt' | 'victory' | 'gameover';
}

const PARTICLE_POOL_SIZE = 72;

export function createParticlePool(): ParticleSlot[] {
  const pool: ParticleSlot[] = [];
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 4,
      color: '#60A5FA',
    });
  }
  return pool;
}

export function createInitialWorld(bestScore = 0, phase: GamePhase = 'title'): GameWorld {
  return {
    phase,
    elapsed: 0,
    distance: 0,
    score: 0,
    bestScore,
    combo: 1,
    dodgedCount: 0,
    hitstopTimer: 0,
    trauma: 0,
    spawnTimer: 1.8, // Safe opening 2s+ before first hazard reaches player
    pickupTimer: 1.4,
    nextId: 1,
    scrollOffset: 0,
    player: {
      x: 150,
      y: GROUND_Y - 58,
      vx: 0,
      vy: 0,
      width: 38,
      height: 58,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      invulnTimer: 0,
      shielded: false,
      hp: 3,
      maxHp: 3,
      squashX: 1,
      squashY: 1,
      stridePhase: 0,
    },
    enemies: [],
    pickups: [],
    particles: createParticlePool(),
    lastEvent: 'none',
  };
}

export function getStageForDistance(distance: number): GameStageInfo {
  let current = GAME_STAGES[0];
  for (const stage of GAME_STAGES) {
    if (distance >= stage.minDistance) {
      current = stage;
    }
  }
  return current;
}

export function getDifficultyMetrics(elapsed: number, distance: number): {
  scrollSpeed: number;
  spawnInterval: number;
  enemySpeedScale: number;
} {
  const progress = Math.min(1, distance / VICTORY_DISTANCE);
  const timeFactor = Math.min(1, elapsed / 75);
  const blend = Math.max(progress, timeFactor);
  return {
    scrollSpeed: 245 + blend * 165,
    spawnInterval: Math.max(0.72, 1.68 - blend * 0.88),
    enemySpeedScale: 1 + blend * 0.55,
  };
}

export function spawnParticles(
  pool: ParticleSlot[],
  x: number,
  y: number,
  count: number,
  color: string,
  spreadSpeed = 190
): void {
  let spawned = 0;
  for (let i = 0; i < pool.length && spawned < count; i++) {
    const slot = pool[i];
    if (!slot.active) {
      const angle = (Math.PI * 2 * spawned) / Math.max(1, count) + (spawned % 3) * 0.2;
      const speed = spreadSpeed * (0.45 + ((spawned * 37) % 10) / 15);
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = Math.sin(angle) * speed - 60;
      slot.life = 0;
      slot.maxLife = 0.35 + ((spawned * 19) % 5) * 0.06;
      slot.size = 3 + (spawned % 4);
      slot.color = color;
      spawned++;
    }
  }
}

export function aabbOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createEnemyForStage(
  id: number,
  stageIndex: number,
  speedScale: number,
  roll: number
): EnemyEntity {
  const normalized = ((roll % 1) + 1) % 1;
  let kind: EnemyKind = 'labour';
  if (stageIndex === 0) {
    kind = normalized < 0.55 ? 'labour' : 'snp';
  } else if (stageIndex === 1) {
    kind = normalized < 0.38 ? 'labour' : normalized < 0.72 ? 'libdem' : 'green';
  } else {
    kind =
      normalized < 0.3
        ? 'labour'
        : normalized < 0.56
          ? 'green'
          : normalized < 0.78
            ? 'libdem'
            : 'snp';
  }

  if (kind === 'green') {
    // Area-denial parachuting eco-barricade with 0.55s ground telegraph
    const dropX = 540 + Math.round(normalized * 320);
    return {
      id,
      kind,
      label: 'Green',
      x: dropX,
      y: 70,
      vx: -145 * speedScale,
      vy: 0,
      width: 46,
      height: 52,
      baseY: GROUND_Y - 52,
      age: 0,
      telegraphTimer: 0.55,
      active: true,
      hitFlashTimer: 0,
    };
  }

  if (kind === 'snp' || kind === 'libdem') {
    // Sinusoidal mid-air / hopping swinger policy
    const baseY = kind === 'snp' ? GROUND_Y - 124 : GROUND_Y - 96;
    return {
      id,
      kind,
      label: kind === 'snp' ? 'SNP' : 'Lib Dem',
      x: GAME_WIDTH + 40,
      y: baseY,
      vx: -(285 + (kind === 'libdem' ? 35 : 15)) * speedScale,
      vy: 0,
      width: 42,
      height: 44,
      baseY,
      age: 0,
      telegraphTimer: 0,
      active: true,
      hitFlashTimer: 0,
    };
  }

  // Labour Bannerman: steady ground marcher
  return {
    id,
    kind: 'labour',
    label: 'Labour',
    x: GAME_WIDTH + 32,
    y: GROUND_Y - 62,
    vx: -295 * speedScale,
    vy: 0,
    width: 42,
    height: 62,
    baseY: GROUND_Y - 62,
    age: 0,
    telegraphTimer: 0,
    active: true,
    hitFlashTimer: 0,
  };
}

export function createPickup(id: number, roll: number): PickupEntity {
  const normalized = ((roll % 1) + 1) % 1;
  const kind: PickupKind =
    normalized < 0.55 ? 'market' : normalized < 0.8 ? 'heritage' : 'shield';
  const label =
    kind === 'market' ? 'Markets' : kind === 'heritage' ? 'Heritage' : 'Shield';
  const y = GROUND_Y - (normalized < 0.45 ? 48 : 132);
  return {
    id,
    kind,
    label,
    x: GAME_WIDTH + 30,
    y,
    radius: 17,
    bobPhase: normalized * Math.PI * 2,
    collected: false,
  };
}

export function stepGameWorld(
  world: GameWorld,
  rawDt: number,
  input: InputSnapshot,
  rng: () => number = Math.random
): void {
  world.lastEvent = 'none';
  if (world.phase !== 'playing') {
    return;
  }

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  world.trauma = Math.max(0, world.trauma - dt * 1.9);

  // Update visual particles in real dt even during hitstop
  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (!p.active) continue;
    p.life += dt;
    if (p.life >= p.maxLife) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
  }

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  world.elapsed += dt;
  const player = world.player;
  const { scrollSpeed, spawnInterval, enemySpeedScale } = getDifficultyMetrics(
    world.elapsed,
    world.distance
  );

  const dashSpeedBoost = player.dashTimer > 0 ? 1.55 : 1;
  world.scrollOffset += scrollSpeed * dashSpeedBoost * dt;
  const distanceDelta = (scrollSpeed * dashSpeedBoost * dt) / 14;
  world.distance = Math.min(VICTORY_DISTANCE, world.distance + distanceDelta);
  world.score += distanceDelta * 2.2 * world.combo;
  if (world.score > world.bestScore) {
    world.bestScore = Math.round(world.score);
  }

  // Player timers & squash recovery
  player.dashTimer = Math.max(0, player.dashTimer - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

  // Horizontal movement
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const maxHorizontal = player.dashTimer > 0 ? 440 : 320;
  const targetVx = moveDir * maxHorizontal;
  player.vx += (targetVx - player.vx) * Math.min(1, dt * 16);
  player.x = Math.max(28, Math.min(GAME_WIDTH - player.width - 60, player.x + player.vx * dt));

  // Dash action
  if (input.dashJustPressed && player.dashCooldown <= 0) {
    player.dashTimer = 0.22;
    player.dashCooldown = 1.6;
    player.invulnTimer = Math.max(player.invulnTimer, 0.25);
    player.squashX = 1.24;
    player.squashY = 0.82;
    world.lastEvent = 'dash';
    spawnParticles(world.particles, player.x, player.y + player.height * 0.5, 8, '#60A5FA', 180);
  }

  // Coyote time & jump buffering
  if (player.grounded) {
    player.coyoteTimer = 0.1;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    player.jumpBufferTimer = 0.12;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = -665;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.squashX = 0.84;
    player.squashY = 1.2;
    world.lastEvent = 'jump';
    spawnParticles(world.particles, player.x + player.width / 2, GROUND_Y - 4, 5, '#DBEAFE', 130);
  }

  if (input.jumpJustReleased && player.vy < -180) {
    player.vy *= 0.45;
  }

  // Vertical gravity & ground clamp
  player.vy += 1720 * dt;
  player.y += player.vy * dt;

  if (player.y + player.height >= GROUND_Y) {
    if (!player.grounded && player.vy > 160) {
      player.squashX = 1.2;
      player.squashY = 0.8;
    }
    player.y = GROUND_Y - player.height;
    player.vy = 0;
    player.grounded = true;
  } else {
    player.grounded = false;
  }

  player.stridePhase += (scrollSpeed * 0.032 + Math.abs(player.vx) * 0.02) * dt;

  // Check victory condition
  if (world.distance >= VICTORY_DISTANCE) {
    world.phase = 'victory';
    world.score = Math.round(world.score + player.hp * 250);
    world.bestScore = Math.max(world.bestScore, world.score);
    world.lastEvent = 'victory';
    spawnParticles(
      world.particles,
      player.x + player.width / 2,
      player.y + player.height / 2,
      24,
      '#FBBF24',
      260
    );
    return;
  }

  // Spawning enemies & pickups
  const stage = getStageForDistance(world.distance);
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    world.spawnTimer = spawnInterval * (0.82 + rng() * 0.36);
    world.enemies.push(createEnemyForStage(world.nextId++, stage.index, enemySpeedScale, rng()));
  }

  world.pickupTimer -= dt;
  if (world.pickupTimer <= 0) {
    world.pickupTimer = 2.6 + rng() * 1.4;
    const candidate = createPickup(world.nextId++, rng());
    const hasNearbyEnemy = world.enemies.some((e) => Math.abs(e.x - candidate.x) < 150);
    if (hasNearbyEnemy) {
      candidate.y = GROUND_Y - 148;
    }
    world.pickups.push(candidate);
  }

  // Update enemies & check collisions
  const playerPadX = 6;
  const playerPadY = 5;
  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const enemy = world.enemies[i];
    enemy.age += dt;
    enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);

    if (enemy.kind === 'green') {
      if (enemy.telegraphTimer > 0) {
        enemy.telegraphTimer = Math.max(0, enemy.telegraphTimer - dt);
        enemy.x += enemy.vx * 0.35 * dt;
      } else if (enemy.y < enemy.baseY) {
        enemy.vy += 1250 * dt;
        enemy.y = Math.min(enemy.baseY, enemy.y + enemy.vy * dt);
        enemy.x += enemy.vx * 0.55 * dt;
      } else {
        enemy.x += enemy.vx * 1.45 * dt;
      }
    } else if (enemy.kind === 'snp' || enemy.kind === 'libdem') {
      enemy.x += enemy.vx * dt;
      const amp = enemy.kind === 'libdem' ? 42 : 28;
      const freq = enemy.kind === 'libdem' ? 4.4 : 3.2;
      enemy.y = enemy.baseY + Math.sin(enemy.age * freq) * amp;
    } else {
      enemy.x += enemy.vx * dt;
    }

    if (enemy.x + enemy.width < -50) {
      world.enemies.splice(i, 1);
      world.dodgedCount += 1;
      world.score += 15 * world.combo;
      continue;
    }

    if (
      player.invulnTimer <= 0 &&
      enemy.telegraphTimer <= 0 &&
      aabbOverlap(
        player.x + playerPadX,
        player.y + playerPadY,
        player.width - playerPadX * 2,
        player.height - playerPadY * 2,
        enemy.x + 4,
        enemy.y + 4,
        enemy.width - 8,
        enemy.height - 8
      )
    ) {
      if (player.shielded) {
        player.shielded = false;
        player.invulnTimer = 1.05;
        world.hitstopTimer = 0.05;
        world.trauma = 0.5;
        world.lastEvent = 'shield_break';
        spawnParticles(
          world.particles,
          player.x + player.width / 2,
          player.y + player.height / 2,
          16,
          '#93C5FD',
          220
        );
        world.enemies.splice(i, 1);
      } else {
        player.hp = Math.max(0, player.hp - 1);
        player.invulnTimer = 1.15;
        player.vy = -260;
        world.combo = 1;
        world.hitstopTimer = 0.06;
        world.trauma = 0.8;
        spawnParticles(
          world.particles,
          player.x + player.width / 2,
          player.y + player.height / 2,
          18,
          '#EF4444',
          240
        );
        if (player.hp <= 0) {
          world.phase = 'gameover';
          world.score = Math.round(world.score);
          world.bestScore = Math.max(world.bestScore, world.score);
          world.lastEvent = 'gameover';
          return;
        } else {
          world.lastEvent = 'hurt';
        }
      }
    }
  }

  // Update pickups
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const pickup = world.pickups[i];
    pickup.x -= scrollSpeed * 0.92 * dt;
    pickup.bobPhase += dt * 4;
    const drawY = pickup.y + Math.sin(pickup.bobPhase) * 6;

    if (pickup.x + pickup.radius < -30) {
      world.pickups.splice(i, 1);
      continue;
    }

    if (
      aabbOverlap(
        player.x,
        player.y,
        player.width,
        player.height,
        pickup.x - pickup.radius,
        drawY - pickup.radius,
        pickup.radius * 2,
        pickup.radius * 2
      )
    ) {
      if (pickup.kind === 'shield') {
        player.shielded = true;
        world.score += 35;
      } else if (pickup.kind === 'heritage') {
        world.combo = Math.min(5, world.combo + 1);
        world.score += 50 * world.combo;
      } else {
        player.dashCooldown = Math.max(0, player.dashCooldown - 0.6);
        world.score += 25 * world.combo;
      }
      if (world.score > world.bestScore) {
        world.bestScore = Math.round(world.score);
      }
      world.lastEvent = 'pickup';
      spawnParticles(world.particles, pickup.x, drawY, 10, '#FBBF24', 170);
      world.pickups.splice(i, 1);
    }
  }
}
