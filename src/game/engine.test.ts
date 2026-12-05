import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GROUND_Y,
  VICTORY_DISTANCE,
  createEnemyForStage,
  createInitialWorld,
  getStageForDistance,
  stepGameWorld,
  type InputSnapshot,
} from './engine';

const IDLE_INPUT: InputSnapshot = {
  left: false,
  right: false,
  jumpHeld: false,
  jumpJustPressed: false,
  jumpJustReleased: false,
  dashJustPressed: false,
};

test('player survives the opening 2 seconds with zero input', () => {
  const world = createInitialWorld(0, 'playing');
  for (let i = 0; i < 120; i++) {
    stepGameWorld(world, 1 / 60, IDLE_INPUT, () => 0.5);
  }
  assert.equal(world.phase, 'playing');
  assert.equal(world.player.hp, 3);
  assert.ok(world.distance > 0);
});

test('jump and variable jump cut physics work cleanly', () => {
  const world = createInitialWorld(0, 'playing');
  stepGameWorld(
    world,
    1 / 60,
    { ...IDLE_INPUT, jumpHeld: true, jumpJustPressed: true },
    () => 0.5
  );
  assert.equal(world.player.grounded, false);
  assert.ok(world.player.vy < -500);

  const vyBeforeCut = world.player.vy;
  stepGameWorld(
    world,
    1 / 60,
    { ...IDLE_INPUT, jumpJustReleased: true },
    () => 0.5
  );
  assert.ok(world.player.vy > vyBeforeCut * 0.6);
});

test('party shift stages advance from 2017 SNP to 2026 Restore Britain', () => {
  assert.equal(getStageForDistance(0).year, '2017');
  assert.equal(getStageForDistance(300).year, '2020');
  assert.equal(getStageForDistance(600).year, '2023');
  assert.equal(getStageForDistance(950).year, '2026');
  assert.equal(getStageForDistance(950).name, 'Restore Britain');
});

test('distinct enemy movement policies are generated across party types', () => {
  const labour = createEnemyForStage(1, 0, 1, 0.1);
  const snp = createEnemyForStage(2, 0, 1, 0.8);
  const green = createEnemyForStage(3, 2, 1, 0.4);
  const libdem = createEnemyForStage(4, 2, 1, 0.65);

  assert.equal(labour.kind, 'labour');
  assert.equal(snp.kind, 'snp');
  assert.equal(green.kind, 'green');
  assert.equal(libdem.kind, 'libdem');
  assert.ok(green.telegraphTimer > 0);
  assert.ok(snp.y < GROUND_Y - 80);
});

test('shield absorbs one enemy collision and unshielded hits trigger game over at 0 HP', () => {
  const world = createInitialWorld(0, 'playing');
  world.player.shielded = true;
  world.enemies.push({
    id: 99,
    kind: 'labour',
    label: 'Labour',
    x: world.player.x + 4,
    y: world.player.y + 4,
    vx: -200,
    vy: 0,
    width: 40,
    height: 58,
    baseY: world.player.y,
    age: 0,
    telegraphTimer: 0,
    active: true,
    hitFlashTimer: 0,
  });

  stepGameWorld(world, 1 / 60, IDLE_INPUT, () => 0.5);
  assert.equal(world.player.shielded, false);
  assert.equal(world.player.hp, 3);
  assert.equal(world.lastEvent, 'shield_break');

  world.player.hp = 1;
  world.player.invulnTimer = 0;
  world.hitstopTimer = 0;
  world.enemies.push({
    id: 100,
    kind: 'labour',
    label: 'Labour',
    x: world.player.x + 4,
    y: world.player.y + 4,
    vx: -200,
    vy: 0,
    width: 40,
    height: 58,
    baseY: world.player.y,
    age: 0,
    telegraphTimer: 0,
    active: true,
    hitFlashTimer: 0,
  });

  stepGameWorld(world, 1 / 60, IDLE_INPUT, () => 0.5);
  assert.equal(world.player.hp, 0);
  assert.equal(world.phase, 'gameover');
});

test('reaching VICTORY_DISTANCE triggers victory state and updates bestScore', () => {
  const world = createInitialWorld(100, 'playing');
  world.distance = VICTORY_DISTANCE - 0.1;
  world.score = 1800;

  stepGameWorld(world, 1 / 60, IDLE_INPUT, () => 0.5);
  assert.equal(world.phase, 'victory');
  assert.ok(world.bestScore >= 1800);
});
