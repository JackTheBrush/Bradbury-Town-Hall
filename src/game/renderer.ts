import {
  GAME_HEIGHT,
  GAME_WIDTH,
  GROUND_Y,
  type EnemyEntity,
  type GameWorld,
  type PickupEntity,
} from './engine';

const PARTY_COLORS: Record<EnemyEntity['kind'], { primary: string; trim: string; text: string }> = {
  labour: { primary: '#DC2626', trim: '#7F1D1D', text: '#FEE2E2' },
  green: { primary: '#16A34A', trim: '#14532D', text: '#DCFCE7' },
  snp: { primary: '#EAB308', trim: '#713F12', text: '#FEF9C3' },
  libdem: { primary: '#F59E0B', trim: '#78350F', text: '#FEF3C7' },
};

const PICKUP_COLORS: Record<PickupEntity['kind'], { fill: string; stroke: string; glyph: string }> = {
  market: { fill: '#1D4ED8', stroke: '#93C5FD', glyph: '£' },
  heritage: { fill: '#0F172A', stroke: '#FBBF24', glyph: '✝' },
  shield: { fill: '#00539F', stroke: '#E0F2FE', glyph: '★' },
};

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  backdropImg: HTMLImageElement | null
): void {
  ctx.save();

  // Camera trauma shake
  if (world.trauma > 0) {
    const shake = world.trauma * world.trauma * 10;
    const dx = Math.sin(world.elapsed * 73) * shake;
    const dy = Math.cos(world.elapsed * 91) * shake;
    ctx.translate(dx, dy);
  }

  // Background sky & Westminster backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  skyGrad.addColorStop(0, '#07162B');
  skyGrad.addColorStop(1, '#0F305C');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  if (backdropImg && backdropImg.complete && backdropImg.naturalWidth > 0) {
    const parallaxX = -((world.scrollOffset * 0.16) % GAME_WIDTH);
    ctx.globalAlpha = 0.45;
    ctx.drawImage(backdropImg, parallaxX, 0, GAME_WIDTH, GROUND_Y + 12);
    ctx.drawImage(backdropImg, parallaxX + GAME_WIDTH, 0, GAME_WIDTH, GROUND_Y + 12);
    ctx.globalAlpha = 1;
  }

  // Subtle Westminster silhouette band in mid-ground
  ctx.fillStyle = 'rgba(7, 22, 43, 0.55)';
  const towerOffset = -((world.scrollOffset * 0.25) % 480);
  for (let x = towerOffset; x < GAME_WIDTH + 480; x += 480) {
    ctx.fillRect(x + 60, GROUND_Y - 110, 44, 110);
    ctx.beginPath();
    ctx.moveTo(x + 60, GROUND_Y - 110);
    ctx.lineTo(x + 82, GROUND_Y - 154);
    ctx.lineTo(x + 104, GROUND_Y - 110);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + 120, GROUND_Y - 64, 160, 64);
  }

  // Cobblestone road & Tory blue kerb
  ctx.fillStyle = '#0B1D36';
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, GAME_HEIGHT - GROUND_Y);

  ctx.fillStyle = '#00539F';
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, 6);

  // Scrolling road dashes
  ctx.fillStyle = 'rgba(147, 197, 253, 0.28)';
  const dashScroll = -(world.scrollOffset % 80);
  for (let x = dashScroll; x < GAME_WIDTH + 80; x += 80) {
    ctx.fillRect(x, GROUND_Y + 34, 42, 4);
  }

  // Draw pickups
  for (const pickup of world.pickups) {
    const drawY = pickup.y + Math.sin(pickup.bobPhase) * 6;
    const style = PICKUP_COLORS[pickup.kind];

    ctx.save();
    ctx.beginPath();
    ctx.arc(pickup.x, drawY, pickup.radius, 0, Math.PI * 2);
    ctx.fillStyle = style.fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = style.stroke;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.glyph, pickup.x, drawY + 1);

    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(pickup.label, pickup.x, drawY - pickup.radius - 9);
    ctx.restore();
  }

  // Draw enemies & telegraphs
  for (const enemy of world.enemies) {
    const palette = PARTY_COLORS[enemy.kind];

    // Telegraph ring for parachuting Green barricade
    if (enemy.kind === 'green' && enemy.telegraphTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#4ADE80';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(
        enemy.x + enemy.width / 2,
        GROUND_Y - 2,
        24 + (1 - enemy.telegraphTimer / 0.55) * 10,
        7,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    const cx = enemy.x + enemy.width / 2;
    const cy = enemy.y + enemy.height / 2;

    if (enemy.kind === 'green') {
      // Parachute lines when airborne
      if (enemy.y < enemy.baseY - 4) {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(enemy.x + 6, enemy.y);
        ctx.lineTo(cx, enemy.y - 24);
        ctx.moveTo(enemy.x + enemy.width - 6, enemy.y);
        ctx.lineTo(cx, enemy.y - 24);
        ctx.stroke();

        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.arc(cx, enemy.y - 24, 22, Math.PI, 0);
        ctx.fill();
      }
      // Eco barricade block
      ctx.fillStyle = palette.primary;
      ctx.strokeStyle = palette.trim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(enemy.x, enemy.y, enemy.width, enemy.height, 8);
      ctx.fill();
      ctx.stroke();
    } else if (enemy.kind === 'snp' || enemy.kind === 'libdem') {
      // Diamond / flyer emblem
      ctx.fillStyle = palette.primary;
      ctx.strokeStyle = palette.trim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, enemy.y);
      ctx.lineTo(enemy.x + enemy.width, cy);
      ctx.lineTo(cx, enemy.y + enemy.height);
      ctx.lineTo(enemy.x, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Labour Bannerman figure + picket sign
      ctx.fillStyle = palette.primary;
      ctx.strokeStyle = palette.trim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(enemy.x + 6, enemy.y + 18, enemy.width - 12, enemy.height - 18, 6);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(cx, enemy.y + 11, 10, 0, Math.PI * 2);
      ctx.fill();

      // Picket banner pole
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(enemy.x + 4, enemy.y + 42);
      ctx.lineTo(enemy.x + 4, enemy.y - 12);
      ctx.stroke();

      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(enemy.x - 10, enemy.y - 14, 28, 16);
    }

    // Party label above obstacle
    ctx.fillStyle = palette.text;
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(enemy.label.toUpperCase(), cx, enemy.y - (enemy.kind === 'labour' ? 20 : 10));
    ctx.restore();
  }

  // Draw Jack (Player)
  const p = world.player;
  const flashHide = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 1;
  if (!flashHide) {
    ctx.save();
    const px = p.x + p.width / 2;
    const py = p.y + p.height;
    ctx.translate(px, py);
    ctx.scale(p.squashX, p.squashY);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Conservative blue suit & tie
    const legSwing = p.grounded ? Math.sin(p.stridePhase) * 6 : 4;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-10 + legSwing * 0.4, -18, 8, 18);
    ctx.fillRect(2 - legSwing * 0.4, -18, 8, 18);

    // Jacket
    ctx.fillStyle = p.dashTimer > 0 ? '#2563EB' : '#00539F';
    ctx.strokeStyle = '#DBEAFE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-15, -44, 30, 28, 6);
    ctx.fill();
    ctx.stroke();

    // Crisp white collar & blue tie
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-6, -44);
    ctx.lineTo(6, -44);
    ctx.lineTo(0, -34);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(-2, -37, 4, 14);

    // Head
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.arc(0, -52, 11, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(-1, -55, 11, Math.PI, 0);
    ctx.fill();

    // Shield ring if active
    if (p.shielded) {
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -30, 26, 36, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Pooled particles
  for (let i = 0; i < world.particles.length; i++) {
    const pt = world.particles[i];
    if (!pt.active) continue;
    const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}
