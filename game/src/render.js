// render.js — all drawing: the top-down farmyard, the turkey, the farmer and
// his vision cone, the hazards, the HUD and the title / caught / escaped
// screens. Every sprite is drawn in canvas code (ellipses, arcs, polygons):
// no image files, no fonts from the network, system fonts only.
import { CONFIG, PALETTE } from './config.js';
import { GATE, COOP } from './hazards.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGround(ctx, world, time) {
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
  // Mown stripes across the yard.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassLight : PALETTE.grassDark;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, i * 80, CONFIG.WIDTH, 40);
  }
  ctx.globalAlpha = 1;
  // Scattered autumn leaves.
  for (const leaf of world.leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.angle);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // The dirt path from the coop to the forest gate.
  ctx.strokeStyle = PALETTE.dirt;
  ctx.lineCap = 'round';
  ctx.lineWidth = 34;
  ctx.beginPath();
  world.pathPoints.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.strokeStyle = PALETTE.dirtDark;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 14]);
  ctx.beginPath();
  world.pathPoints.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawFences(ctx) {
  ctx.fillStyle = PALETTE.fence;
  ctx.strokeStyle = PALETTE.fenceDark;
  ctx.lineWidth = 2;
  // Top and bottom rails with posts; gaps at the coop (bottom-left) and the
  // forest gate (top-right) so the escape route reads at a glance.
  const rails = [
    { x: 0, y: 0, w: 1160, h: 10 },
    { x: 0, y: 710, w: 220, h: 10 },
    { x: 300, y: 710, w: 980, h: 10 },
    { x: 0, y: 0, w: 10, h: 720 },
    { x: 1270, y: 90, w: 10, h: 630 },
  ];
  for (const rail of rails) {
    ctx.fillRect(rail.x, rail.y, rail.w, rail.h);
    ctx.strokeRect(rail.x, rail.y, rail.w, rail.h);
  }
  for (let x = 20; x < 1280; x += 80) {
    ctx.fillRect(x, 0, 8, 16);
    if (x > 300 || x < 200) ctx.fillRect(x, 704, 8, 16);
  }
  for (let y = 20; y < 720; y += 80) {
    ctx.fillRect(0, y, 16, 8);
    if (y > 90) ctx.fillRect(1264, y, 16, 8);
  }
}

function drawBarnAndKitchen(ctx, world, time) {
  // The barn, left of the yard.
  const barn = world.walls[0];
  ctx.fillStyle = PALETTE.barn;
  ctx.fillRect(barn.x, barn.y, barn.w, barn.h);
  ctx.fillStyle = PALETTE.barnRoof;
  ctx.beginPath();
  ctx.moveTo(barn.x - 8, barn.y);
  ctx.lineTo(barn.x + barn.w / 2, barn.y - 34);
  ctx.lineTo(barn.x + barn.w + 8, barn.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2e6c8';
  ctx.lineWidth = 4;
  ctx.strokeRect(barn.x + barn.w / 2 - 22, barn.y + barn.h - 58, 44, 58);
  ctx.beginPath();
  ctx.moveTo(barn.x + barn.w / 2 - 22, barn.y + barn.h - 58);
  ctx.lineTo(barn.x + barn.w / 2 + 22, barn.y + barn.h);
  ctx.moveTo(barn.x + barn.w / 2 + 22, barn.y + barn.h - 58);
  ctx.lineTo(barn.x + barn.w / 2 - 22, barn.y + barn.h);
  ctx.stroke();
  ctx.fillStyle = '#f2e6c8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BARN', barn.x + barn.w / 2, barn.y + 30);

  // The kitchen house, top of the yard, with the oven glowing inside.
  const kitchen = world.walls[1];
  ctx.fillStyle = PALETTE.kitchen;
  ctx.fillRect(kitchen.x, kitchen.y, kitchen.w, kitchen.h);
  ctx.fillStyle = PALETTE.kitchenRoof;
  ctx.fillRect(kitchen.x - 6, kitchen.y - 12, kitchen.w + 12, 18);
  ctx.fillStyle = '#5a3a22';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  // Low on the wall, clear of the HUD panel that covers the top of the yard
  // and of the hay bale that sits over the wall's right end.
  ctx.fillText('KITCHEN', kitchen.x + 12, kitchen.y + kitchen.h - 8);
  // Oven glow pulsing under the kitchen wall.
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  const glow = ctx.createRadialGradient(
    world.oven.x, world.oven.y, 6, world.oven.x, world.oven.y, world.oven.radius + 26,
  );
  glow.addColorStop(0, `rgba(255, 122, 26, ${0.55 * pulse + 0.25})`);
  glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(world.oven.x, world.oven.y, world.oven.radius + 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2418';
  roundRect(ctx, world.oven.x - 46, world.oven.y - 30, 92, 60, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.ovenHot;
  roundRect(ctx, world.oven.x - 36, world.oven.y - 20, 72, 40, 6);
  ctx.fill();
  ctx.fillStyle = '#7e2c18';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', world.oven.x, world.oven.y + 5);
  // Danger ring around the hot zone.
  ctx.strokeStyle = `rgba(255, 90, 32, ${0.5 + 0.3 * pulse})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(world.oven.x, world.oven.y, world.oven.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawHayBales(ctx, world) {
  for (const bale of world.hayBales) {
    ctx.fillStyle = PALETTE.hayDark;
    roundRect(ctx, bale.x + 3, bale.y + 4, bale.w, bale.h, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.hay;
    roundRect(ctx, bale.x, bale.y, bale.w, bale.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(bale.x + 8, bale.y + (bale.h / 4) * i);
      ctx.lineTo(bale.x + bale.w - 8, bale.y + (bale.h / 4) * i);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.hayLight;
    ctx.beginPath();
    ctx.ellipse(bale.x + bale.w / 2, bale.y + 10, bale.w / 2 - 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCorn(ctx, world, time) {
  for (const cob of world.corn) {
    if (cob.taken) continue;
    const bob = Math.sin(time * 3 + cob.bobPhase) * 2;
    ctx.fillStyle = '#7e2c18';
    ctx.beginPath();
    ctx.ellipse(cob.x, cob.y + 8 + bob, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(cob.x, cob.y + bob, 8, 12, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e6b3c';
    ctx.beginPath();
    ctx.moveTo(cob.x - 6, cob.y - 8 + bob);
    ctx.lineTo(cob.x + 6, cob.y - 8 + bob);
    ctx.lineTo(cob.x, cob.y - 16 + bob);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGateAndCoop(ctx, time) {
  // The forest gate: the escape. Deep green trees beyond the fence line.
  ctx.fillStyle = PALETTE.forest;
  ctx.fillRect(GATE.x - 14, GATE.y - 14, GATE.w + 28, GATE.h + 14);
  for (let i = 0; i < 5; i++) {
    const tx = GATE.x + 4 + i * 18;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.forestLight : PALETTE.forest;
    ctx.beginPath();
    ctx.moveTo(tx, GATE.y + 6);
    ctx.lineTo(tx + 9, GATE.y - 26);
    ctx.lineTo(tx + 18, GATE.y + 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.gate;
  roundRect(ctx, GATE.x, GATE.y, GATE.w, GATE.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#d9f2c8';
  ctx.lineWidth = 3;
  ctx.strokeRect(GATE.x + 4, GATE.y + 4, GATE.w - 8, GATE.h - 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST GATE', GATE.x + GATE.w / 2, GATE.y + GATE.h / 2 - 2);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('FREEDOM →', GATE.x + GATE.w / 2, GATE.y + GATE.h / 2 + 15);
  // A beckoning arrow that bobs toward the gate.
  const bob = Math.sin(time * 4) * 4;
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('➤', GATE.x - 22 + bob, GATE.y + GATE.h / 2 + 7);

  // The coop where the escape begins.
  ctx.fillStyle = '#8a5a2b';
  roundRect(ctx, COOP.x - 34, COOP.y - 26, 76, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#5f3d22';
  ctx.beginPath();
  ctx.moveTo(COOP.x - 38, COOP.y - 26);
  ctx.lineTo(COOP.x + 4, COOP.y - 48);
  ctx.lineTo(COOP.x + 46, COOP.y - 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c1c0e';
  ctx.beginPath();
  ctx.arc(COOP.x + 4, COOP.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('COOP', COOP.x + 4, COOP.y - 32);
}

// The carving knife sweeping along the kitchen table.
function drawKnife(ctx, world, time) {
  const knife = world.knife;
  ctx.fillStyle = '#6e4a2a';
  roundRect(ctx, CONFIG.KNIFE_X_MIN - 8, knife.y - 12, CONFIG.KNIFE_X_MAX - CONFIG.KNIFE_X_MIN + 16, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#f2e6c8';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KITCHEN TABLE', (CONFIG.KNIFE_X_MIN + CONFIG.KNIFE_X_MAX) / 2, knife.y - 18);
  const angle = knife.dir > 0 ? 0.5 : Math.PI - 0.5;
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(angle);
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(30, -3);
  ctx.lineTo(34, 0);
  ctx.lineTo(30, 3);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5f3d22';
  ctx.fillRect(-16, -4, 16, 8);
  ctx.restore();
  // Warning shimmer where the blade will sweep next.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(CONFIG.KNIFE_X_MIN, knife.y);
  ctx.lineTo(CONFIG.KNIFE_X_MAX, knife.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

// The turkey, drawn top-down: fanned tail feathers, brown body, red head
// with beak and wattle. Waddles as it walks; flattens a little while dashing.
export function drawTurkey(ctx, turkey) {
  const waddle = Math.sin(turkey.stepPhase) * (turkey.moving ? 2.5 : 0.6);
  const squash = turkey.dashTime > 0 ? 0.82 : 1;
  ctx.save();
  ctx.translate(turkey.x, turkey.y + waddle * 0.4);
  ctx.rotate(turkey.facing + Math.PI / 2);
  ctx.scale(1, squash);
  if (turkey.invuln > 0 && Math.floor(turkey.invuln * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  // Tail feather fan.
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.42);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.turkeyFeather : PALETTE.turkeyFeatherDark;
    ctx.beginPath();
    ctx.ellipse(0, -26, 7, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(0, -34, 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body and wing.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-9, 2, 5, 10, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(9, 2, 5, 10, -0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak and wattle.
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(0, -18, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(-4, -20);
  ctx.lineTo(4, -20);
  ctx.lineTo(0, -13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c22e2e';
  ctx.beginPath();
  ctx.ellipse(0, -11, 2.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(-3, -20, 1.4, 0, Math.PI * 2);
  ctx.arc(3, -20, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // "HIDDEN" tag while a hay bale covers the turkey.
  if (turkey.hidden) {
    ctx.fillStyle = 'rgba(30, 20, 8, 0.8)';
    roundRect(ctx, turkey.x - 34, turkey.y - 48, 68, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN', turkey.x, turkey.y - 35);
  }
}

// The farmer with his vision cone. The cone turns orange-red as the spotted
// meter fills. When confused he scratches his head and faces the wrong way.
export function drawFarmer(ctx, farmer, stage, spottedValue) {
  const range = CONFIG.CONE_RANGE + (stage - 1) * CONFIG.CONE_RANGE_STAGE_BONUS;
  const halfAngle = CONFIG.CONE_HALF_ANGLE + (stage - 1) * CONFIG.CONE_ANGLE_STAGE_BONUS;
  ctx.fillStyle = spottedValue > 0.55 ? PALETTE.coneHot : PALETTE.cone;
  ctx.beginPath();
  ctx.moveTo(farmer.x, farmer.y);
  ctx.arc(farmer.x, farmer.y, range, farmer.facing - halfAngle, farmer.facing + halfAngle);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 214, 64, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Body: blue overalls, red shirt sleeves, straw hat, dark outline so the
  // farmer reads against the grass and his own bright cone.
  ctx.save();
  ctx.translate(farmer.x, farmer.y);
  ctx.rotate(farmer.facing + Math.PI / 2);
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c2a1c';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.beginPath();
  ctx.ellipse(0, 4, 12, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(0, -18, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -19, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -21, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Scratching his head while confused: a "?" and a scratching hand.
  if (farmer.mode === 'confused') {
    const bob = Math.sin(farmer.scratchPhase) * 3;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', farmer.x + 22, farmer.y - 22 + bob);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(farmer.x + 8, farmer.y - 26);
    ctx.lineTo(farmer.x + 14, farmer.y - 30 + bob);
    ctx.stroke();
  }
  if (farmer.mode === 'chase') {
    ctx.fillStyle = '#ff5a3c';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HEY! GET BACK HERE!', farmer.x, farmer.y - 32);
  }
}

// The HUD: score, distance-to-gate progress bar, lives, spotted meter, stage.
export function drawHud(ctx, game) {
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 12, 10, 1256, 54, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`SCORE ${game.score}`, 28, 34);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`BEST ${game.best}`, 28, 54);
  // Progress bar: how far the turkey has come toward the forest gate.
  const barX = 330;
  const barW = 480;
  ctx.fillStyle = '#2c1c0e';
  roundRect(ctx, barX, 22, barW, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#e0a83c';
  roundRect(ctx, barX, 22, barW * Math.max(0, Math.min(1, game.progress)), 16, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DISTANCE TO THE FOREST GATE', barX + barW / 2, 54);
  // Lives as little turkey heads.
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px system-ui, sans-serif';
  let livesText = '';
  for (let i = 0; i < game.lives; i++) livesText += '🦃';
  ctx.fillText(livesText || '—', 990, 36);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(game.stageName, 990, 56);
  // Dash cooldown pip.
  const dashReady = game.turkey.dashCooldown <= 0;
  ctx.fillStyle = dashReady ? '#7ddc7d' : '#8a8a8a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(dashReady ? 'DASH READY' : 'DASH…', 1010, 36);
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(game.audioMuted ? 'SOUND OFF [M]' : 'SOUND ON [M]', 1010, 54);

  // Spotted meter, under the HUD: fills red while a farmer sees the turkey.
  const meterX = 440;
  const meterW = 400;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, meterX, 70, meterW, 22, 8);
  ctx.fill();
  const v = game.spotted.value;
  ctx.fillStyle = v > 0.55 ? PALETTE.hudDanger : '#ffcf3c';
  if (v > 0.01) {
    roundRect(ctx, meterX + 3, 73, (meterW - 6) * v, 16, 6);
    ctx.fill();
  }
  ctx.fillStyle = v > 0.55 ? '#ffb0a0' : PALETTE.hudText;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = v > 0.55 ? '⚠ SPOTTED! BREAK LINE OF SIGHT! ⚠' : 'SPOTTED';
  // Dark outline so the label reads over the bright meter fill.
  ctx.strokeStyle = 'rgba(30, 20, 8, 0.9)';
  ctx.lineWidth = 3;
  ctx.strokeText(label, meterX + meterW / 2, 86);
  ctx.fillText(label, meterX + meterW / 2, 86);
}

function screenPanel(ctx, title, titleColor, lines, footer) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.66)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
  ctx.fillStyle = 'rgba(30, 20, 8, 0.92)';
  roundRect(ctx, 290, 110, 700, 500, 18);
  ctx.fill();
  ctx.strokeStyle = '#e0a83c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(title, 640, 190);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '18px system-ui, sans-serif';
  let y = 240;
  for (const line of lines) {
    ctx.fillText(line, 640, y);
    y += 32;
  }
  ctx.fillStyle = '#e0a83c';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(footer, 640, 560);
}

export function drawTitleScreen(ctx, game) {
  screenPanel(
    ctx,
    '🦃 GREAT THANKSGIVING ESCAPE',
    '#f2c14e',
    [
      'Thanksgiving dinner is on the table — and YOU are the main course.',
      'Sneak from the coop to the FOREST GATE without the farmer catching you.',
      '',
      'WASD / Arrows — sneak around    Shift / Click — dash between cover',
      'Hide behind HAY BALES to break the farmer’s line of sight.',
      'Grab CORN for points. Dodge the OVEN glow and the CARVING KNIFE.',
      'When the SPOTTED meter fills, the farmer catches you. 3 lives.',
      '',
      `Best escape so far: ${game.best} points`,
    ],
    'Press ENTER or CLICK to start  •  M mutes the sound',
  );
}

export function drawCaughtScreen(ctx, game) {
  screenPanel(
    ctx,
    'CAUGHT!',
    '#ff5a3c',
    [
      'The farmer grabbed you by the drumstick…',
      'Thanksgiving dinner is served. This time.',
      '',
      `Final score: ${game.score} points`,
      `Corn collected: ${game.cornCollected}   •   Best: ${game.best}`,
      '',
      'Tip: wait for the farmer to turn, then dash bale to bale.',
      'A full SPOTTED meter means caught — break line of sight early.',
    ],
    'Press ENTER or CLICK to try again',
  );
}

export function drawEscapedScreen(ctx, game) {
  screenPanel(
    ctx,
    'ESCAPED! 🎉',
    '#7ddc7d',
    [
      'You slipped through the FOREST GATE — free at last!',
      'The farmer is still scratching his head back in the yard.',
      '',
      `Final score: ${game.score} points`,
      `Corn collected: ${game.cornCollected}   •   Best: ${game.best}`,
      `Escape time: ${game.escapeTime.toFixed(1)}s`,
      '',
      'The forest is yours. Happy Thanksgiving, free turkey.',
    ],
    'Press ENTER or CLICK to escape again',
  );
}

// One frame: the yard, then the actors, then the HUD, then any screen.
export function renderGame(ctx, game, time) {
  drawGround(ctx, game.world, time);
  drawGateAndCoop(ctx, time);
  drawBarnAndKitchen(ctx, game.world, time);
  drawHayBales(ctx, game.world);
  drawCorn(ctx, game.world, time);
  drawKnife(ctx, game.world, time);
  drawFences(ctx);
  for (const farmer of game.farmers) {
    if (farmer.active) drawFarmer(ctx, farmer, game.stage, game.spotted.value);
  }
  if (game.state === 'playing' || game.state === 'caught' || game.state === 'escaped') {
    drawTurkey(ctx, game.turkey);
  }
  if (game.state !== 'title') drawHud(ctx, game);
  if (game.state === 'title') drawTitleScreen(ctx, game);
  if (game.state === 'caught') drawCaughtScreen(ctx, game);
  if (game.state === 'escaped') drawEscapedScreen(ctx, game);
}
