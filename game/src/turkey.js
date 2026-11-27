// turkey.js — the player: a turkey sneaking across the farmyard.
// Movement, the short dash between cover, and the turkey's states
// (sneaking, dashing, hurt, hidden behind a hay bale). Collision against
// walls and cover lives here; spotting and hazards live in farmer.js and
// hazards.js. The turkey never moves through a hay bale, the barn or the
// kitchen — cover is solid, which is what makes hiding work.
import { CONFIG } from './config.js';

// A fresh turkey at the coop door, facing the forest gate.
export function createTurkey(x, y) {
  return {
    x,
    y,
    radius: CONFIG.TURKEY_RADIUS,
    facing: -Math.PI / 2, // facing up the yard, toward the gate
    dashTime: 0, // seconds of dash left
    dashCooldown: 0, // seconds until the next dash is allowed
    dashDirX: 1,
    dashDirY: 0,
    invuln: 0, // seconds of safety left after losing a life
    hidden: false, // fully behind a hay bale: no cone can see the turkey
    moving: false,
    stepPhase: 0, // waddle animation phase
    hurtFlash: 0, // seconds the turkey flashes after being hurt
  };
}

function clampToYard(turkey) {
  const m = turkey.radius + 6;
  turkey.x = Math.max(m, Math.min(CONFIG.WIDTH - m, turkey.x));
  turkey.y = Math.max(m, Math.min(CONFIG.HEIGHT - m, turkey.y));
}

// Push a circle out of a solid rectangle; returns true when it overlapped.
export function pushOutOfRect(circle, rect) {
  const nearestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
  const dx = circle.x - nearestX;
  const dy = circle.y - nearestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= circle.radius * circle.radius) return false;
  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    circle.x = nearestX + (dx / dist) * circle.radius;
    circle.y = nearestY + (dy / dist) * circle.radius;
  } else {
    // Dead centre of the rect: push out along the shallowest side.
    const left = circle.x - rect.x;
    const right = rect.x + rect.w - circle.x;
    const top = circle.y - rect.y;
    const bottom = rect.y + rect.h - circle.y;
    const min = Math.min(left, right, top, bottom);
    if (min === left) circle.x = rect.x - circle.radius;
    else if (min === right) circle.x = rect.x + rect.w + circle.radius;
    else if (min === top) circle.y = rect.y - circle.radius;
    else circle.y = rect.y + rect.h + circle.radius;
  }
  return true;
}

// Move the turkey one fixed step. `solids` are the cover/barn/kitchen rects
// the turkey cannot pass through; `isFullyHidden` reports whether a hay
// bale sits between the turkey and every farmer (computed by the caller).
export function updateTurkey(turkey, input, dt, solids) {
  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
  if (turkey.invuln > 0) turkey.invuln -= dt;
  if (turkey.hurtFlash > 0) turkey.hurtFlash -= dt;

  const dir = input.moveDirection();
  turkey.moving = dir.x !== 0 || dir.y !== 0;

  if (input.dashPressed() && turkey.dashCooldown <= 0 && turkey.dashTime <= 0) {
    // Dash toward the mouse click when there is one, else the move direction.
    const target = input.dashTarget();
    let dx = dir.x;
    let dy = dir.y;
    if (target) {
      dx = target.x - turkey.x;
      dy = target.y - turkey.y;
      const len = Math.hypot(dx, dy);
      if (len > 4) {
        dx /= len;
        dy /= len;
      } else {
        dx = Math.cos(turkey.facing);
        dy = Math.sin(turkey.facing);
      }
    }
    if (dx === 0 && dy === 0) {
      dx = Math.cos(turkey.facing);
      dy = Math.sin(turkey.facing);
    }
    turkey.dashDirX = dx;
    turkey.dashDirY = dy;
    turkey.dashTime = CONFIG.TURKEY_DASH_TIME;
    turkey.dashCooldown = CONFIG.TURKEY_DASH_COOLDOWN;
  }

  if (turkey.dashTime > 0) {
    turkey.dashTime -= dt;
    turkey.x += turkey.dashDirX * CONFIG.TURKEY_DASH_SPEED * dt;
    turkey.y += turkey.dashDirY * CONFIG.TURKEY_DASH_SPEED * dt;
    turkey.facing = Math.atan2(turkey.dashDirY, turkey.dashDirX);
  } else if (turkey.moving) {
    turkey.x += dir.x * CONFIG.TURKEY_SPEED * dt;
    turkey.y += dir.y * CONFIG.TURKEY_SPEED * dt;
    turkey.facing = Math.atan2(dir.y, dir.x);
  }

  if (turkey.moving || turkey.dashTime > 0) {
    turkey.stepPhase += dt * (turkey.dashTime > 0 ? 22 : 11);
  }

  clampToYard(turkey);
  for (const solid of solids) pushOutOfRect(turkey, solid);
}

// Is the turkey fully hidden behind cover from a watcher at (wx, wy)?
// True when a hay bale's rectangle blocks the line of sight.
export function isHiddenBehindCover(turkey, wx, wy, hayBales) {
  for (const bale of hayBales) {
    if (lineHitsRect(wx, wy, turkey.x, turkey.y, bale)) return true;
  }
  return false;
}

// Does the segment (x1,y1)-(x2,y2) cross the rectangle?
export function lineHitsRect(x1, y1, x2, y2, rect) {
  // Quick reject: both ends on the same outside side.
  if ((x1 < rect.x && x2 < rect.x) || (x1 > rect.x + rect.w && x2 > rect.x + rect.w)) return false;
  if ((y1 < rect.y && y2 < rect.y) || (y1 > rect.y + rect.h && y2 > rect.y + rect.h)) return false;
  // An endpoint inside the rect means the line is blocked.
  if (pointInRect(x1, y1, rect) || pointInRect(x2, y2, rect)) return true;
  // Check the segment against each of the four edges.
  return (
    segmentsCross(x1, y1, x2, y2, rect.x, rect.y, rect.x + rect.w, rect.y) ||
    segmentsCross(x1, y1, x2, y2, rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h) ||
    segmentsCross(x1, y1, x2, y2, rect.x + rect.w, rect.y + rect.h, rect.x, rect.y + rect.h) ||
    segmentsCross(x1, y1, x2, y2, rect.x, rect.y + rect.h, rect.x, rect.y)
  );
}

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function segmentsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
  const d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
  const d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
