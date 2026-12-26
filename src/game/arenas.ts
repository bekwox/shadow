import { ArenaId } from './types';
import ancientTempleImg from '../assets/images/arena_ancient_temple_1797942466988.jpg';
import bambooForestImg from '../assets/images/arena_bamboo_forest_1797942468774.jpg';
import burningFortressImg from '../assets/images/arena_burning_fortress_1797942469330.jpg';
import frozenMountainsImg from '../assets/images/arena_frozen_mountains_1797942468792.jpg';
import moonlitBattlefieldImg from '../assets/images/arena_moonlit_battlefield_1797942470663.jpg';
import shadowPalaceImg from '../assets/images/arena_shadow_palace_1797942468192.jpg';

const BACKDROP_URLS: Partial<Record<ArenaId, string>> = {
  ancient_temple: ancientTempleImg,
  dark_forest: bambooForestImg,
  burning_fortress: burningFortressImg,
  frozen_mountains: frozenMountainsImg,
  moonlit_battlefield: moonlitBattlefieldImg,
  final_shadow: shadowPalaceImg,
};

const BACKDROP_CACHE: Partial<Record<ArenaId, HTMLImageElement>> = {};
const BACKDROP_FAILED: Partial<Record<ArenaId, boolean>> = {};

function getBackdropImage(arenaId: ArenaId, allowLoad = true): HTMLImageElement | null {
  const url = BACKDROP_URLS[arenaId];
  if (!url || typeof Image === 'undefined' || BACKDROP_FAILED[arenaId]) return null;
  let img = BACKDROP_CACHE[arenaId];
  if (!img) {
    if (!allowLoad) return null;
    img = new Image();
    img.decoding = 'async';
    img.onerror = () => {
      // Never retry failed or HTTP 429 backdrop requests in a loop; use procedural fallback
      BACKDROP_FAILED[arenaId] = true;
    };
    img.src = url;
    BACKDROP_CACHE[arenaId] = img;
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * Draws a bespoke high-contrast 16:9 dark-fantasy painterly backdrop aligned
 * so the stage's flat floor horizon (~80% down the image) locks cleanly onto
 * the live combat `groundY`, with smooth parallax horizontal panning.
 */
function drawPaintedBackdrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  arenaId: ArenaId,
  width: number,
  height: number,
  groundY: number,
  cameraX: number,
  time: number,
  isPreview: boolean
): void {
  const imgAspect = img.naturalWidth / img.naturalHeight;
  const overscan = isPreview ? 1.0 : 1.14;
  // Ensure image covers both horizontally (with parallax pan room) and vertically above groundY
  const neededH = Math.max(height, groundY / 0.8);
  let drawH = neededH * overscan;
  let drawW = drawH * imgAspect;
  if (drawW < width * overscan) {
    drawW = width * overscan;
    drawH = drawW / imgAspect;
  }

  const maxPan = Math.max(0, (drawW - width) * 0.5);
  const panOffset = isPreview ? 0 : Math.max(-maxPan, Math.min(maxPan, -cameraX * 0.28));
  const drawX = (width - drawW) * 0.5 + panOffset;
  // Anchor the painted floor seam (80% down the artwork) directly to groundY
  const drawY = groundY - drawH * 0.8;

  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  // Subtle living light bloom pulse behind the fighters
  const [r, g, b] = getFogTint(arenaId);
  const pulse = 0.08 + Math.sin(time * (arenaId === 'burning_fortress' ? 3.2 : 1.15)) * 0.035;
  const cx = width * 0.5 + panOffset * 0.35;
  const cy = groundY * 0.52;
  const bloomR = Math.max(width, height) * 0.42;
  const bloom = ctx.createRadialGradient(cx, cy, bloomR * 0.08, cx, cy, bloomR);
  bloom.addColorStop(0, `rgba(${r},${g},${b},${pulse * 1.45})`);
  bloom.addColorStop(0.55, `rgba(${r},${g},${b},${pulse * 0.45})`);
  bloom.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, width, groundY + 12);

  // Ensure bottom area below the painted image stays seamless deep obsidian
  if (drawY + drawH < height) {
    ctx.fillStyle = '#070609';
    ctx.fillRect(0, drawY + drawH - 2, width, height - (drawY + drawH) + 4);
  }
}

/**
 * Renders atmospheric, multi-plane parallax dark-fantasy backdrops for all
 * 9 arenas. Uses bespoke painterly ink-wash art combined with live animated
 * lighting, moving fog ribbons, parallax framing, and procedural fallback.
 */
export function drawArena(
  ctx: CanvasRenderingContext2D,
  arenaId: ArenaId,
  width: number,
  height: number,
  groundY: number,
  cameraX: number,
  time: number,
  isPreview = false,
  allowImageLoad = true
): void {
  const px = (factor: number) => -cameraX * factor;
  const painted = getBackdropImage(arenaId, allowImageLoad);

  if (painted) {
    drawPaintedBackdrop(ctx, painted, arenaId, width, height, groundY, cameraX, time, isPreview);
  } else {
    switch (arenaId) {
      case 'ancient_temple':
        drawAncientTemple(ctx, width, height, groundY, px, time, isPreview);
        break;
      case 'dark_forest':
        drawDarkForest(ctx, width, height, groundY, px, time, isPreview);
        break;
      case 'burning_fortress':
        drawBurningFortress(ctx, width, height, groundY, px, time, isPreview);
        break;
      case 'mountain_dojo':
        drawMountainDojo(ctx, width, height, groundY, px, time, isPreview);
        break;
      case 'frozen_mountains':
        drawFrozenMountains(ctx, width, height, groundY, px, time, isPreview);
        break;
      case 'forgotten_village':
        drawForgottenVillage(ctx, width, height, groundY, px, time, isPreview);
        break;
      case 'underground_arena':
        drawUndergroundArena(ctx, width, height, groundY, px, time, isPreview);
        break;
      case 'moonlit_battlefield':
        drawMoonlitBattlefield(ctx, width, height, groundY, px, time, isPreview);
        break;
      case 'dragon_sanctuary':
        drawDragonSanctuary(ctx, width, height, groundY, px, time, isPreview);
        break;
      case 'final_shadow':
        drawFinalShadow(ctx, width, height, groundY, px, time, isPreview);
        break;
    }
  }

  // Animated drifting moon clouds & diagonal volumetric light shafts across every arena
  if (!isPreview) {
    drawAtmosphericSkyMotion(ctx, arenaId, width, groundY, cameraX, time);
  }

  // Animated moving fog ribbons drifting across the horizon line
  drawMovingFogLayer(ctx, arenaId, width, groundY, cameraX, time, isPreview);

  // Subtle ambient rim gleam along the combat ground line so feet lock crisply
  if (!isPreview) {
    const [r, g, b] = getFogTint(arenaId);
    const sheen = ctx.createLinearGradient(0, groundY - 4, 0, groundY + 42);
    sheen.addColorStop(0, `rgba(${r},${g},${b},0.22)`);
    sheen.addColorStop(0.2, `rgba(${r},${g},${b},0.07)`);
    sheen.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, groundY - 4, width, 46);

    const horizonLine = ctx.createLinearGradient(width * 0.08, groundY, width * 0.92, groundY);
    horizonLine.addColorStop(0, 'rgba(255,255,255,0)');
    horizonLine.addColorStop(0.5, `rgba(${r},${g},${b},0.42)`);
    horizonLine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = horizonLine;
    ctx.fillRect(width * 0.06, groundY - 1, width * 0.88, 1.5);
  }

  // Subtle cinematic edge vignette focusing attention squarely on the dueling center
  const vignette = ctx.createRadialGradient(
    width * 0.5,
    groundY * 0.62,
    width * 0.24,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, painted ? 'rgba(0,0,0,0.44)' : 'rgba(0,0,0,0.52)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function getFogTint(arenaId: ArenaId): [number, number, number] {
  switch (arenaId) {
    case 'dark_forest':
      return [145, 232, 222];
    case 'burning_fortress':
      return [255, 148, 72];
    case 'mountain_dojo':
      return [238, 178, 128];
    case 'frozen_mountains':
      return [155, 232, 255];
    case 'forgotten_village':
      return [218, 206, 172];
    case 'underground_arena':
      return [255, 162, 78];
    case 'moonlit_battlefield':
      return [228, 204, 212];
    case 'dragon_sanctuary':
      return [255, 168, 86];
    case 'final_shadow':
      return [198, 152, 255];
    default:
      return [238, 210, 158];
  }
}

function drawAtmosphericSkyMotion(
  ctx: CanvasRenderingContext2D,
  arenaId: ArenaId,
  width: number,
  groundY: number,
  cameraX: number,
  time: number
): void {
  const [r, g, b] = getFogTint(arenaId);
  ctx.save();

  // Diagonal volumetric moon/fire light shafts drifting across the arena center
  const shaftCount = 3;
  for (let i = 0; i < shaftCount; i++) {
    const baseX = width * (0.24 + i * 0.27) + Math.sin(time * 0.22 + i * 1.9) * 42 - cameraX * 0.14;
    const beamW = 88 + (i % 2) * 52;
    const skew = 110;
    const alpha = (0.045 + Math.sin(time * 0.7 + i * 2.1) * 0.018);

    const beam = ctx.createLinearGradient(baseX, 0, baseX - skew, groundY);
    beam.addColorStop(0, `rgba(${r},${g},${b},${alpha * 1.35})`);
    beam.addColorStop(0.55, `rgba(${r},${g},${b},${alpha * 0.55})`);
    beam.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(baseX, 0);
    ctx.lineTo(baseX + beamW, 0);
    ctx.lineTo(baseX + beamW - skew, groundY);
    ctx.lineTo(baseX - skew, groundY);
    ctx.closePath();
    ctx.fill();
  }

  // Soft translucent cloud bands drifting lazily across the upper moon sky
  for (let c = 0; c < 3; c++) {
    const span = width + 520;
    const speed = 14 + c * 7;
    const cx = (((c * 430 + time * speed) % span) + span) % span - 260 - cameraX * 0.08;
    const cy = groundY * (0.14 + c * 0.11);
    const rw = 190 + c * 55;
    const rh = 24 + c * 9;

    const cloud = ctx.createRadialGradient(cx, cy, rh * 0.2, cx, cy, rw);
    cloud.addColorStop(0, `rgba(${r},${g},${b},0.075)`);
    cloud.addColorStop(0.55, `rgba(${Math.round(r * 0.6)},${Math.round(g * 0.6)},${Math.round(b * 0.75)},0.03)`);
    cloud.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMovingFogLayer(
  ctx: CanvasRenderingContext2D,
  arenaId: ArenaId,
  width: number,
  groundY: number,
  cameraX: number,
  time: number,
  isPreview: boolean
): void {
  const [r, g, b] = getFogTint(arenaId);
  const count = isPreview ? 3 : 6;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const speed = 16 + (i % 3) * 9;
    const span = width + 520;
    const cx = (((i * 290 + time * speed - cameraX * (0.28 + i * 0.05)) % span) + span) % span - 260;
    const ry = isPreview ? 18 : 34 + (i % 2) * 18;
    const rx = isPreview ? 120 : 210 + (i % 3) * 65;
    const cy = groundY - 8 - (i % 2) * (isPreview ? 10 : 24) + Math.sin(time * 0.5 + i * 1.9) * 8;
    const grad = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.16)`);
    grad.addColorStop(0.55, `rgba(${r},${g},${b},0.06)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawForegroundFog(
  ctx: CanvasRenderingContext2D,
  arenaId: ArenaId,
  width: number,
  height: number,
  groundY: number,
  cameraX: number,
  time: number
): void {
  const [r, g, b] = getFogTint(arenaId);
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const speed = 28 + i * 7;
    const span = width + 600;
    const cx = (((i * 380 - time * speed - cameraX * 0.9) % span) + span) % span - 300;
    const cy = groundY + 18 + (i % 2) * 16;
    const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.11)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 250, 32, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle dark parallax edge framing silhouettes (left/right foreground corners)
  ctx.fillStyle = 'rgba(5, 5, 7, 0.72)';
  const edgeShift = ((cameraX * 0.35) % 90);
  // Left foreground pillar/bamboos
  const lx = -24 - edgeShift * 0.3;
  ctx.fillRect(lx, groundY - 120, 12, height - groundY + 120);
  ctx.fillRect(lx + 18, groundY - 75, 7, height - groundY + 75);
  // Right foreground pillar/bamboos
  const rx = width - 16 - edgeShift * 0.3;
  ctx.fillRect(rx, groundY - 135, 13, height - groundY + 135);
  ctx.fillRect(rx - 18, groundY - 82, 7, height - groundY + 82);

  // Soft bottom grounding gradient
  const low = ctx.createLinearGradient(0, groundY + 30, 0, height);
  low.addColorStop(0, 'rgba(0,0,0,0)');
  low.addColorStop(1, 'rgba(0,0,0,0.44)');
  ctx.fillStyle = low;
  ctx.fillRect(0, groundY + 30, width, Math.max(0, height - groundY - 30));
  ctx.restore();
}

function drawPagoda(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  tiers: number,
  color: string,
  windowGlow: string
): void {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  let y = 0;
  for (let i = 0; i < tiers; i++) {
    const w = 130 - i * 18;
    const h = 42 - i * 3;
    ctx.fillStyle = color;
    ctx.fillRect(-w * 0.34, y - h, w * 0.68, h);

    // Subtle warm window slits
    if (i < 2) {
      ctx.fillStyle = windowGlow;
      ctx.fillRect(-8, y - h + 12, 16, 16);
    }

    // Sweeping upturned roof eaves
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-w * 0.68, y - h + 6);
    ctx.quadraticCurveTo(-w * 0.48, y - h - 4, -w * 0.38, y - h - 18);
    ctx.lineTo(w * 0.38, y - h - 18);
    ctx.quadraticCurveTo(w * 0.48, y - h - 4, w * 0.68, y - h + 6);
    ctx.quadraticCurveTo(w * 0.4, y - h + 2, 0, y - h + 2);
    ctx.quadraticCurveTo(-w * 0.4, y - h + 2, -w * 0.68, y - h + 6);
    ctx.closePath();
    ctx.fill();

    y -= h + 10;
  }

  // Spire
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-5, y + 4);
  ctx.lineTo(0, y - 58);
  ctx.lineTo(5, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStoneLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  time: number,
  glowColor: string
): void {
  const flicker = 0.85 + Math.sin(time * 4.2 + x * 0.1) * 0.15;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // Warm ambient glow halo
  const halo = ctx.createRadialGradient(0, -68, 2, 0, -68, 72 * flicker);
  halo.addColorStop(0, glowColor);
  halo.addColorStop(1, 'rgba(240,180,80,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -68, 72 * flicker, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f0d10';
  // Base & pillar
  ctx.fillRect(-16, -8, 32, 8);
  ctx.fillRect(-7, -56, 14, 48);
  ctx.fillRect(-15, -59, 30, 6);
  // Lamp housing
  ctx.fillStyle = '#1b1716';
  ctx.fillRect(-11, -78, 22, 19);
  ctx.fillStyle = `rgba(255, 214, 128, ${0.9 * flicker})`;
  ctx.fillRect(-7, -75, 14, 13);
  // Roof
  ctx.fillStyle = '#0f0d10';
  ctx.beginPath();
  ctx.moveTo(-24, -76);
  ctx.quadraticCurveTo(0, -96, 24, -76);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -90, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawTorii(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  // Pillars
  ctx.fillRect(-62, -165, 15, 165);
  ctx.fillRect(47, -165, 15, 165);
  // Lower beam
  ctx.fillRect(-78, -135, 156, 11);
  // Top curved lintel
  ctx.beginPath();
  ctx.moveTo(-98, -172);
  ctx.quadraticCurveTo(0, -160, 98, -172);
  ctx.lineTo(92, -155);
  ctx.quadraticCurveTo(0, -148, -92, -155);
  ctx.closePath();
  ctx.fill();
  // Center tablet
  ctx.fillRect(-10, -156, 20, 24);
  ctx.restore();
}

function drawAncientTemple(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  // Luminous misty amber-jade valley sky so pure-black shadow warriors razor-pop
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#1e2c32');
  sky.addColorStop(0.36, '#4c655e');
  sky.addColorStop(0.72, '#a7a889');
  sky.addColorStop(1, '#dfd2a6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Huge luminous pale-gold full moon framing fighters cleanly
  const moonX = w * 0.5 + px(0.04);
  const moonY = groundY * 0.42;
  const moonR = Math.min(w, h) * 0.21;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, moonR * 0.25, moonX, moonY, moonR * 2.4);
  moonGlow.addColorStop(0, 'rgba(255, 250, 224, 0.92)');
  moonGlow.addColorStop(0.42, 'rgba(242, 220, 158, 0.42)');
  moonGlow.addColorStop(1, 'rgba(220, 185, 118, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 2.4, 0, Math.PI * 2);
  ctx.fill();

  const moonDisc = ctx.createRadialGradient(moonX - moonR * 0.12, moonY - moonR * 0.12, moonR * 0.1, moonX, moonY, moonR);
  moonDisc.addColorStop(0, '#fffdf0');
  moonDisc.addColorStop(0.72, '#f5e1a8');
  moonDisc.addColorStop(1, '#d8b775');
  ctx.fillStyle = moonDisc;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle drifting cloud veil over moon
  ctx.fillStyle = 'rgba(20, 16, 20, 0.38)';
  for (let i = 0; i < 4; i++) {
    const cx = ((w * 0.25 * i + time * (6 + i * 2) + px(0.06)) % (w + 360)) - 180;
    ctx.beginPath();
    ctx.ellipse(cx, moonY - 12 + i * 22, 160 + i * 35, 16 + i * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far mountain peaks
  ctx.fillStyle = '#1b161b';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  const farOff = px(0.12);
  for (let x = -200; x <= w + 240; x += 90) {
    const ridge = Math.sin((x - farOff) * 0.0055) * 75 + Math.cos((x - farOff) * 0.013) * 32;
    ctx.lineTo(x, groundY - 175 - Math.abs(ridge));
  }
  ctx.lineTo(w, groundY);
  ctx.closePath();
  ctx.fill();

  // Distant pagoda silhouettes
  const s = isPreview ? 0.52 : Math.min(1.05, Math.max(0.7, h / 720));
  drawPagoda(ctx, w * 0.26 + px(0.22), groundY - 40, s * 0.85, 4, '#141115', 'rgba(255, 204, 110, 0.4)');
  drawPagoda(ctx, w * 0.74 + px(0.22), groundY - 35, s * 0.95, 5, '#141115', 'rgba(255, 204, 110, 0.45)');

  // Mid mist layer
  const mist = ctx.createLinearGradient(0, groundY - 140, 0, groundY);
  mist.addColorStop(0, 'rgba(218, 180, 125, 0)');
  mist.addColorStop(1, 'rgba(218, 180, 125, 0.2)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, groundY - 140, w, 140);

  // Midground courtyard wall & torii gate
  ctx.fillStyle = '#100d10';
  const wallY = groundY - 42 * s;
  ctx.fillRect(0, wallY, w, groundY - wallY);
  drawTorii(ctx, w * 0.5 + px(0.45), groundY - 10, s * 1.15, '#0d0b0e');

  // Stone lanterns along courtyard
  const lanternSpacing = w * 0.34;
  for (let i = -2; i <= 4; i++) {
    const lx = w * 0.5 + i * lanternSpacing + px(0.72);
    drawStoneLantern(ctx, lx, groundY, s * 0.95, time, 'rgba(255, 198, 92, 0.36)');
  }

  // Ground stone courtyard floor
  const floorGrad = ctx.createLinearGradient(0, groundY, 0, h);
  floorGrad.addColorStop(0, '#1e1918');
  floorGrad.addColorStop(0.12, '#120f12');
  floorGrad.addColorStop(1, '#070608');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, groundY, w, h - groundY);

  // Subtle rim highlight line on stone edge
  ctx.fillStyle = 'rgba(232, 192, 120, 0.28)';
  ctx.fillRect(0, groundY, w, 2);

  // Perspective flagstones
  ctx.strokeStyle = 'rgba(235, 198, 130, 0.08)';
  ctx.lineWidth = 1.5;
  const tileW = 84;
  const off = ((px(1.0) % tileW) + tileW) % tileW;
  for (let x = off - tileW; x < w + tileW; x += tileW) {
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x + (x - w * 0.5) * 0.38, h);
    ctx.stroke();
  }
}

function drawDarkForest(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#071014');
  sky.addColorStop(0.5, '#10242a');
  sky.addColorStop(0.85, '#1e393e');
  sky.addColorStop(1, '#0d1a1e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Pale silver moon & diagonal god rays
  const mx = w * 0.32 + px(0.05);
  const my = groundY * 0.22;
  const mr = Math.min(w, h) * 0.11;
  const mg = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 3.5);
  mg.addColorStop(0, 'rgba(215, 248, 244, 0.55)');
  mg.addColorStop(1, 'rgba(100, 175, 175, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#dcf5f2';
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();

  // Diagonal volumetric moonbeams
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const bx = mx - 60 + i * 110 + px(0.14);
    const beam = ctx.createLinearGradient(bx, 0, bx + 180, groundY);
    beam.addColorStop(0, 'rgba(180, 238, 230, 0.11)');
    beam.addColorStop(1, 'rgba(180, 238, 230, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 75, 0);
    ctx.lineTo(bx + 290, groundY);
    ctx.lineTo(bx + 150, groundY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Distant rolling forest ridge
  ctx.fillStyle = '#0c1a1e';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= w + 60; x += 60) {
    const y = groundY - 125 - Math.abs(Math.sin((x - px(0.15)) * 0.008)) * 85;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, groundY);
  ctx.closePath();
  ctx.fill();

  // Multi-layer swaying bamboo stalks
  const drawBambooLayer = (count: number, parallax: number, widthBase: number, color: string, swayScale: number) => {
    ctx.fillStyle = color;
    const span = w + 400;
    for (let i = 0; i < count; i++) {
      const seed = (i * 197.3) % span;
      const x = ((seed + px(parallax)) % span + span) % span - 200;
      const sway = Math.sin(time * 0.9 + i * 1.1) * swayScale;
      const bw = widthBase + (i % 3) * 3;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x - bw * 0.5, groundY);
      ctx.quadraticCurveTo(x + sway * 0.4, groundY * 0.5, x + sway, 0);
      ctx.lineTo(x + sway + bw * 0.7, 0);
      ctx.quadraticCurveTo(x + sway * 0.4 + bw * 0.85, groundY * 0.5, x + bw * 0.5, groundY);
      ctx.closePath();
      ctx.fill();

      // Bamboo leaf clusters
      if (!isPreview || i % 2 === 0) {
        ctx.translate(x + sway * 0.65, groundY * (0.2 + (i % 5) * 0.14));
        for (let l = -1; l <= 1; l++) {
          ctx.beginPath();
          ctx.ellipse(l * 16, l * 4, 22, 3.5, l * 0.35 + sway * 0.02, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  };

  drawBambooLayer(18, 0.25, 6, '#0b181c', 7);
  drawBambooLayer(12, 0.5, 11, '#081215', 11);

  // Ancient mossy shrine gate in mid-distance
  const s = isPreview ? 0.5 : Math.min(1, h / 720);
  drawTorii(ctx, w * 0.68 + px(0.35), groundY - 8, s * 0.92, '#071114');

  // Ground mist
  const fog = ctx.createLinearGradient(0, groundY - 120, 0, groundY);
  fog.addColorStop(0, 'rgba(130, 210, 200, 0)');
  fog.addColorStop(1, 'rgba(130, 210, 200, 0.2)');
  ctx.fillStyle = fog;
  ctx.fillRect(0, groundY - 120, w, 120);

  // Mossy forest floor
  const fg = ctx.createLinearGradient(0, groundY, 0, h);
  fg.addColorStop(0, '#132424');
  fg.addColorStop(0.18, '#0b1416');
  fg.addColorStop(1, '#05090a');
  ctx.fillStyle = fg;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.fillStyle = 'rgba(155, 220, 208, 0.24)';
  ctx.fillRect(0, groundY, w, 2);
}

function drawBurningFortress(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  // Molten amber/crimson burning sky
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#140a0b');
  sky.addColorStop(0.35, '#3b1510');
  sky.addColorStop(0.7, '#7c2b14');
  sky.addColorStop(1, '#b84c18');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Animated fire glow pulsing along horizon
  const pulse = 0.85 + Math.sin(time * 3.1) * 0.15;
  const horizonGlow = ctx.createRadialGradient(w * 0.5, groundY, 30, w * 0.5, groundY, w * 0.6);
  horizonGlow.addColorStop(0, `rgba(255, 165, 65, ${0.42 * pulse})`);
  horizonGlow.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 0, w, groundY);

  // Rising distant smoke plumes
  ctx.fillStyle = 'rgba(18, 9, 9, 0.42)';
  for (let i = 0; i < 6; i++) {
    const sx = w * 0.12 + i * (w * 0.18) + px(0.15) + Math.sin(time * 0.6 + i) * 20;
    ctx.beginPath();
    ctx.arc(sx, groundY - 120 - (i % 2) * 55, 95 + (i % 3) * 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ruined castle silhouette skyline
  ctx.fillStyle = '#180c0a';
  const off = px(0.28);
  const s = isPreview ? 0.55 : Math.min(1.05, h / 720);
  const drawKeep = (kx: number, kw: number, kh: number) => {
    ctx.fillRect(kx, groundY - kh, kw, kh);
    // Battlements
    for (let b = 0; b < kw; b += 22 * s) {
      ctx.fillRect(kx + b, groundY - kh - 14 * s, 12 * s, 14 * s);
    }
    // Glowing breach window
    ctx.fillStyle = `rgba(255, 175, 70, ${0.7 * pulse})`;
    ctx.fillRect(kx + kw * 0.42, groundY - kh * 0.65, 12 * s, 20 * s);
    ctx.fillStyle = '#180c0a';
  };
  drawKeep(w * 0.08 + off, 110 * s, 230 * s);
  drawKeep(w * 0.28 + off, 70 * s, 160 * s);
  drawKeep(w * 0.46 + off, 135 * s, 275 * s);
  drawKeep(w * 0.72 + off, 95 * s, 210 * s);
  drawKeep(w * 0.88 + off, 120 * s, 185 * s);

  // Foreground flickering braziers
  const brazierX = [w * 0.2 + px(0.68), w * 0.8 + px(0.68)];
  brazierX.forEach((bx) => {
    const f = 0.8 + Math.sin(time * 8 + bx) * 0.2;
    const fg = ctx.createRadialGradient(bx, groundY - 82 * s, 4, bx, groundY - 82 * s, 90 * f * s);
    fg.addColorStop(0, 'rgba(255, 195, 75, 0.45)');
    fg.addColorStop(1, 'rgba(255, 70, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(bx, groundY - 82 * s, 90 * f * s, 0, Math.PI * 2);
    ctx.fill();

    // Iron brazier stand
    ctx.fillStyle = '#0e0706';
    ctx.fillRect(bx - 5 * s, groundY - 68 * s, 10 * s, 68 * s);
    ctx.beginPath();
    ctx.moveTo(bx - 24 * s, groundY - 76 * s);
    ctx.lineTo(bx + 24 * s, groundY - 76 * s);
    ctx.lineTo(bx + 15 * s, groundY - 60 * s);
    ctx.lineTo(bx - 15 * s, groundY - 60 * s);
    ctx.closePath();
    ctx.fill();

    // Animated flame tongues
    ctx.fillStyle = '#ff9233';
    ctx.beginPath();
    ctx.moveTo(bx - 14 * s, groundY - 76 * s);
    ctx.quadraticCurveTo(bx - 4 * s, groundY - (112 + f * 18) * s, bx + Math.sin(time * 11) * 5, groundY - (122 + f * 12) * s);
    ctx.quadraticCurveTo(bx + 8 * s, groundY - (100 + f * 10) * s, bx + 14 * s, groundY - 76 * s);
    ctx.closePath();
    ctx.fill();
  });

  // Stone bridge floor
  const fl = ctx.createLinearGradient(0, groundY, 0, h);
  fl.addColorStop(0, '#2a1510');
  fl.addColorStop(0.15, '#170c0a');
  fl.addColorStop(1, '#080404');
  ctx.fillStyle = fl;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.fillStyle = 'rgba(255, 145, 65, 0.34)';
  ctx.fillRect(0, groundY, w, 2);

  // Bridge crenellation edge blocks
  const blockW = 72;
  const boff = ((px(1.0) % blockW) + blockW) % blockW;
  ctx.fillStyle = '#0e0706';
  for (let x = boff - blockW; x < w + blockW; x += blockW) {
    ctx.fillRect(x, groundY + 12, 48, 8);
  }
}

function drawMountainDojo(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  // Dusk purple-bronze-gold horizon
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#161324');
  sky.addColorStop(0.38, '#362438');
  sky.addColorStop(0.7, '#7d4b3c');
  sky.addColorStop(1, '#d9985a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Setting sun disc
  const sunX = w * 0.56 + px(0.04);
  const sunY = groundY * 0.72;
  const sunR = Math.min(w, h) * 0.14;
  const sunG = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.8);
  sunG.addColorStop(0, 'rgba(255, 224, 150, 0.75)');
  sunG.addColorStop(0.5, 'rgba(230, 140, 82, 0.25)');
  sunG.addColorStop(1, 'rgba(230, 140, 82, 0)');
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffe8b0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Jagged far peaks
  ctx.fillStyle = '#291e2b';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = -120; x <= w + 160; x += 75) {
    const p = Math.abs(Math.sin((x - px(0.1)) * 0.006)) * 120 + Math.abs(Math.cos((x - px(0.1)) * 0.015)) * 45;
    ctx.lineTo(x, groundY - 90 - p);
  }
  ctx.lineTo(w, groundY);
  ctx.closePath();
  ctx.fill();

  // Rolling sea of clouds
  ctx.fillStyle = 'rgba(245, 200, 155, 0.18)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * w * 0.2 + time * 10 + px(0.2)) % (w + 320)) - 160;
    ctx.beginPath();
    ctx.ellipse(cx, groundY - 58 + (i % 2) * 18, 175, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cliffside wooden dojo pavilion on left side
  const s = isPreview ? 0.5 : Math.min(1, h / 720);
  const dx = w * 0.22 + px(0.42);
  ctx.save();
  ctx.translate(dx, groundY - 12);
  ctx.scale(s, s);
  ctx.fillStyle = '#181112';
  ctx.fillRect(-130, -140, 260, 140);
  // Glowing shoji screen panels
  ctx.fillStyle = 'rgba(255, 198, 112, 0.55)';
  ctx.fillRect(-95, -108, 52, 86);
  ctx.fillRect(-26, -108, 52, 86);
  ctx.fillRect(43, -108, 52, 86);
  ctx.strokeStyle = '#181112';
  ctx.lineWidth = 3;
  for (const sx of [-95, -26, 43]) {
    ctx.strokeRect(sx, -108, 52, 86);
    ctx.beginPath();
    ctx.moveTo(sx + 26, -108);
    ctx.lineTo(sx + 26, -22);
    ctx.moveTo(sx, -65);
    ctx.lineTo(sx + 52, -65);
    ctx.stroke();
  }
  // Dojo curved roof
  ctx.fillStyle = '#120c0e';
  ctx.beginPath();
  ctx.moveTo(-175, -135);
  ctx.quadraticCurveTo(-90, -195, 0, -210);
  ctx.quadraticCurveTo(90, -195, 175, -135);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Wooden railing along horizon
  ctx.fillStyle = '#160f0f';
  const railY = groundY - 40 * s;
  ctx.fillRect(0, railY, w, 6 * s);
  ctx.fillRect(0, railY + 18 * s, w, 4 * s);
  const postStep = 110;
  const poff = ((px(0.85) % postStep) + postStep) % postStep;
  for (let x = poff - postStep; x < w + postStep; x += postStep) {
    ctx.fillRect(x, railY - 6 * s, 9 * s, 46 * s);
  }

  // Polished wooden veranda floor
  const fl = ctx.createLinearGradient(0, groundY, 0, h);
  fl.addColorStop(0, '#2d1e17');
  fl.addColorStop(0.2, '#1a110e');
  fl.addColorStop(1, '#0b0706');
  ctx.fillStyle = fl;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.fillStyle = 'rgba(244, 184, 120, 0.34)';
  ctx.fillRect(0, groundY, w, 2);

  // Horizontal plank seams
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 1.5;
  for (let y = groundY + 18; y < h; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function drawFinalShadow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  // Deep astral eclipse sky
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#07050c');
  sky.addColorStop(0.55, '#171029');
  sky.addColorStop(1, '#261a3b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Subtle stars
  ctx.fillStyle = 'rgba(235, 224, 255, 0.55)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 173.7 + px(0.03)) % w;
    const sy = (i * 89.3) % (groundY * 0.85);
    const twinkle = 0.4 + Math.sin(time * 2 + i) * 0.4;
    ctx.globalAlpha = twinkle;
    ctx.fillRect((sx + w) % w, sy, i % 5 === 0 ? 2.5 : 1.5, i % 5 === 0 ? 2.5 : 1.5);
  }
  ctx.globalAlpha = 1;

  // Massive celestial eclipse gate
  const ex = w * 0.5 + px(0.05);
  const ey = groundY * 0.44;
  const er = Math.min(w, h) * 0.21;

  // Outer rotating corona glow
  const corona = ctx.createRadialGradient(ex, ey, er * 0.8, ex, ey, er * 2.4);
  corona.addColorStop(0, 'rgba(242, 207, 132, 0.52)');
  corona.addColorStop(0.35, 'rgba(155, 102, 240, 0.28)');
  corona.addColorStop(1, 'rgba(80, 40, 160, 0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(ex, ey, er * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Rotating subtle rune ring
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(time * 0.08);
  ctx.strokeStyle = 'rgba(242, 207, 132, 0.32)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, er * 1.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Crisp bright rim behind dark eclipse core
  ctx.strokeStyle = '#f2cf84';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(ex, ey, er + 1, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#07050c';
  ctx.beginPath();
  ctx.arc(ex, ey, er, 0, Math.PI * 2);
  ctx.fill();

  // Floating fractured obsidian monoliths
  const s = isPreview ? 0.5 : Math.min(1, h / 720);
  const monoliths = [
    { x: 0.14, y: 0.36, w: 38, h: 110, speed: 0.9, par: 0.25 },
    { x: 0.24, y: 0.52, w: 28, h: 76, speed: 1.2, par: 0.35 },
    { x: 0.76, y: 0.44, w: 32, h: 95, speed: 1.05, par: 0.35 },
    { x: 0.87, y: 0.32, w: 46, h: 132, speed: 0.8, par: 0.22 },
  ];
  monoliths.forEach((m, idx) => {
    const mx = w * m.x + px(m.par);
    const my = groundY * m.y + Math.sin(time * m.speed + idx * 1.7) * 14;
    ctx.fillStyle = '#0d0916';
    ctx.strokeStyle = 'rgba(210, 175, 255, 0.26)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mx - m.w * 0.5 * s, my);
    ctx.lineTo(mx, my - m.h * 0.5 * s);
    ctx.lineTo(mx + m.w * 0.5 * s, my + 8 * s);
    ctx.lineTo(mx + m.w * 0.2 * s, my + m.h * 0.5 * s);
    ctx.lineTo(mx - m.w * 0.35 * s, my + m.h * 0.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Reflective obsidian arena platform
  const fl = ctx.createLinearGradient(0, groundY, 0, h);
  fl.addColorStop(0, '#1e162e');
  fl.addColorStop(0.14, '#0c0814');
  fl.addColorStop(1, '#040208');
  ctx.fillStyle = fl;
  ctx.fillRect(0, groundY, w, h - groundY);

  // Glowing horizon mirror line
  ctx.fillStyle = 'rgba(242, 207, 132, 0.52)';
  ctx.fillRect(0, groundY, w, 2);

  // Subtle reflected eclipse sheen on the floor
  const refl = ctx.createRadialGradient(ex, groundY + 12, 10, ex, groundY + 12, w * 0.28);
  refl.addColorStop(0, 'rgba(242, 207, 132, 0.2)');
  refl.addColorStop(0.5, 'rgba(165, 110, 255, 0.1)');
  refl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, groundY, w, h - groundY);
}

function drawFrozenMountains(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  // Bright luminous frost-twilight sky so pure black shadow fighters stand out sharply
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#10243d');
  sky.addColorStop(0.38, '#2b587b');
  sky.addColorStop(0.76, '#7cb4d4');
  sky.addColorStop(1, '#d8f2ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY + 4);

  // Shimmering aurora ribbons
  ctx.save();
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i === 1 ? 'rgba(124, 245, 224, 0.28)' : 'rgba(150, 205, 255, 0.22)';
    ctx.lineWidth = isPreview ? 12 : 34;
    ctx.beginPath();
    for (let x = -40; x <= w + 40; x += 40) {
      const y =
        groundY * (0.2 + i * 0.11) +
        Math.sin(x * 0.006 + time * (0.45 + i * 0.15) + i * 2) * (isPreview ? 10 : 28);
      if (x === -40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Giant pale glacial moon behind fighters
  const mx = w * 0.5 + px(0.06);
  const my = groundY * 0.44;
  const mr = isPreview ? Math.min(w, h) * 0.24 : Math.min(w, h) * 0.21;
  const mg = ctx.createRadialGradient(mx, my, mr * 0.1, mx, my, mr * 2.1);
  mg.addColorStop(0, 'rgba(240, 252, 255, 0.96)');
  mg.addColorStop(0.45, 'rgba(182, 232, 255, 0.55)');
  mg.addColorStop(1, 'rgba(182, 232, 255, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#edfaff';
  ctx.beginPath();
  ctx.arc(mx, my, mr * 0.88, 0, Math.PI * 2);
  ctx.fill();

  // Distant jagged glacier peaks (light haze)
  ctx.fillStyle = '#335a78';
  ctx.beginPath();
  ctx.moveTo(-120, groundY);
  const farPeaks = [0.02, 0.14, 0.24, 0.36, 0.5, 0.64, 0.78, 0.9, 1.06];
  farPeaks.forEach((p, idx) => {
    const x = w * p + px(0.14);
    const y = groundY - (idx % 2 === 0 ? groundY * 0.46 : groundY * 0.22);
    ctx.lineTo(x, y);
  });
  ctx.lineTo(w + 140, groundY);
  ctx.closePath();
  ctx.fill();

  // Closer dark mountain cliffs framing the center sky
  ctx.fillStyle = '#122234';
  ctx.beginPath();
  ctx.moveTo(-120, groundY);
  const midPeaks = [0.0, 0.1, 0.19, 0.31, 0.44, 0.56, 0.71, 0.82, 0.94, 1.08];
  midPeaks.forEach((p, idx) => {
    const x = w * p + px(0.28);
    const y = groundY - (idx === 1 || idx === 8 ? groundY * 0.52 : idx % 2 === 0 ? groundY * 0.12 : groundY * 0.24);
    ctx.lineTo(x, y);
  });
  ctx.lineTo(w + 140, groundY);
  ctx.closePath();
  ctx.fill();

  // Crisp silhouette ice-torii on far left and pine ridge on right
  if (!isPreview) {
    const tx = w * 0.16 + px(0.38);
    const ts = Math.min(1, h / 720);
    ctx.fillStyle = '#09131e';
    ctx.fillRect(tx - 38 * ts, groundY - 96 * ts, 10 * ts, 96 * ts);
    ctx.fillRect(tx + 28 * ts, groundY - 96 * ts, 10 * ts, 96 * ts);
    ctx.fillRect(tx - 54 * ts, groundY - 98 * ts, 108 * ts, 10 * ts);
    ctx.fillRect(tx - 44 * ts, groundY - 76 * ts, 88 * ts, 7 * ts);
  }

  // Crisp frozen ridge fighting floor
  const fl = ctx.createLinearGradient(0, groundY, 0, h);
  fl.addColorStop(0, '#0f2030');
  fl.addColorStop(0.18, '#08111a');
  fl.addColorStop(1, '#03060a');
  ctx.fillStyle = fl;
  ctx.fillRect(0, groundY, w, h - groundY);

  // Sharp pale ice edge bevel
  ctx.fillStyle = 'rgba(205, 244, 255, 0.65)';
  ctx.fillRect(0, groundY, w, 2);
}

function drawForgottenVillage(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  // Misty silver-slate rain sky with luminous horizon for strong black silhouette pop
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#101822');
  sky.addColorStop(0.4, '#2f4252');
  sky.addColorStop(0.76, '#7c8c96');
  sky.addColorStop(1, '#c8d0d0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Soft clouded moon behind the street mist
  const mx = w * 0.52 + px(0.05);
  const my = groundY * 0.34;
  const mr = Math.min(w, h) * 0.16;
  const mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 2.6);
  mg.addColorStop(0, 'rgba(245, 248, 255, 0.9)');
  mg.addColorStop(0.45, 'rgba(186, 204, 218, 0.42)');
  mg.addColorStop(1, 'rgba(186, 204, 218, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 2.6, 0, Math.PI * 2);
  ctx.fill();

  const s = isPreview ? 0.52 : Math.min(1.05, h / 720);
  // Slanted abandoned village roofs lining both flanks
  const houses = [
    { x: 0.08, bw: 165, bh: 155 },
    { x: 0.24, bw: 135, bh: 125 },
    { x: 0.78, bw: 150, bh: 135 },
    { x: 0.93, bw: 175, bh: 170 },
  ];
  houses.forEach((house, idx) => {
    const hx = w * house.x + px(0.28 + (idx % 2) * 0.08);
    ctx.fillStyle = '#0e1319';
    ctx.fillRect(hx - house.bw * 0.5 * s, groundY - house.bh * s, house.bw * s, house.bh * s);
    // Curved overhanging tiled roof
    ctx.beginPath();
    ctx.moveTo(hx - house.bw * 0.72 * s, groundY - house.bh * s + 10 * s);
    ctx.quadraticCurveTo(hx, groundY - (house.bh + 56) * s, hx + house.bw * 0.72 * s, groundY - house.bh * s + 10 * s);
    ctx.closePath();
    ctx.fill();
    // Swinging warm paper lantern hung from eave
    const sway = Math.sin(time * 2.2 + idx * 1.9) * 8 * s;
    const lx = hx + (idx < 2 ? house.bw * 0.42 : -house.bw * 0.42) * s + sway;
    const ly = groundY - (house.bh - 34) * s;
    ctx.strokeStyle = '#0b0e12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx - sway * 0.6, groundY - house.bh * s + 8 * s);
    ctx.lineTo(lx, ly - 10 * s);
    ctx.stroke();
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 52 * s);
    lg.addColorStop(0, 'rgba(255, 204, 108, 0.58)');
    lg.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 52 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5ca72';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 6 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Wet cobblestone road with moonlit puddle reflection sheen
  const fl = ctx.createLinearGradient(0, groundY, 0, h);
  fl.addColorStop(0, '#1e252e');
  fl.addColorStop(0.18, '#0f1318');
  fl.addColorStop(1, '#06080b');
  ctx.fillStyle = fl;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.fillStyle = 'rgba(218, 228, 238, 0.36)';
  ctx.fillRect(0, groundY, w, 2);

  // Subtle puddle reflections of lantern gold
  const refl = ctx.createRadialGradient(mx, groundY + 18, 12, mx, groundY + 18, w * 0.24);
  refl.addColorStop(0, 'rgba(220, 235, 250, 0.16)');
  refl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, groundY, w, h - groundY);
}

function drawUndergroundArena(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  // Deep smoky vault lit from above by a dramatic grate skylight & furnace amber haze
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#0a0808');
  sky.addColorStop(0.45, '#2b1b14');
  sky.addColorStop(0.84, '#6d3e24');
  sky.addColorStop(1, '#c47536');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Diagonal light shafts piercing through overhead iron dungeon grate
  const beamX = w * 0.5 + px(0.08);
  const beamGrad = ctx.createLinearGradient(beamX, 0, beamX, groundY);
  beamGrad.addColorStop(0, 'rgba(255, 214, 152, 0.26)');
  beamGrad.addColorStop(0.7, 'rgba(255, 178, 102, 0.12)');
  beamGrad.addColorStop(1, 'rgba(255, 145, 70, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(beamX - w * 0.12, 0);
  ctx.lineTo(beamX + w * 0.12, 0);
  ctx.lineTo(beamX + w * 0.28, groundY);
  ctx.lineTo(beamX - w * 0.28, groundY);
  ctx.closePath();
  ctx.fill();

  const s = isPreview ? 0.52 : Math.min(1.05, h / 720);
  // Repeating stone archway vault colonnade
  const archSpan = 210 * s;
  const off = ((px(0.28) % archSpan) + archSpan) % archSpan;
  ctx.fillStyle = '#120b09';
  for (let x = off - archSpan; x < w + archSpan; x += archSpan) {
    // Pillar
    ctx.fillRect(x, 0, 34 * s, groundY);
    // Arch curve
    ctx.beginPath();
    ctx.moveTo(x + 34 * s, groundY * 0.45);
    ctx.quadraticCurveTo(x + archSpan * 0.5 + 17 * s, groundY * 0.1, x + archSpan, groundY * 0.45);
    ctx.lineTo(x + archSpan, 0);
    ctx.lineTo(x + 34 * s, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Hanging forged iron chains swaying softly
  ctx.strokeStyle = 'rgba(20, 14, 12, 0.9)';
  ctx.lineWidth = 4 * s;
  ctx.setLineDash([10 * s, 6 * s]);
  for (let i = 0; i < 4; i++) {
    const cx = w * (0.14 + i * 0.24) + px(0.45);
    const sway = Math.sin(time * 0.9 + i * 1.4) * 10 * s;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.quadraticCurveTo(cx + sway, groundY * 0.35, cx + sway * 1.3, groundY * 0.62);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Flank flaming iron braziers
  const pulse = 0.82 + Math.sin(time * 7.5) * 0.18;
  [w * 0.18 + px(0.68), w * 0.82 + px(0.68)].forEach((bx) => {
    const fg = ctx.createRadialGradient(bx, groundY - 76 * s, 4, bx, groundY - 76 * s, 96 * pulse * s);
    fg.addColorStop(0, 'rgba(255, 198, 86, 0.5)');
    fg.addColorStop(1, 'rgba(255, 78, 22, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(bx, groundY - 76 * s, 96 * pulse * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0c0706';
    ctx.fillRect(bx - 6 * s, groundY - 68 * s, 12 * s, 68 * s);
    ctx.beginPath();
    ctx.moveTo(bx - 24 * s, groundY - 72 * s);
    ctx.lineTo(bx + 24 * s, groundY - 72 * s);
    ctx.lineTo(bx + 14 * s, groundY - 56 * s);
    ctx.lineTo(bx - 14 * s, groundY - 56 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff9838';
    ctx.beginPath();
    ctx.moveTo(bx - 12 * s, groundY - 72 * s);
    ctx.quadraticCurveTo(bx, groundY - (124 + pulse * 14) * s, bx + 12 * s, groundY - 72 * s);
    ctx.closePath();
    ctx.fill();
  });

  // Pit stone floor
  const fl = ctx.createLinearGradient(0, groundY, 0, h);
  fl.addColorStop(0, '#2a1a12');
  fl.addColorStop(0.18, '#140c0a');
  fl.addColorStop(1, '#070404');
  ctx.fillStyle = fl;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.fillStyle = 'rgba(255, 168, 88, 0.42)';
  ctx.fillRect(0, groundY, w, 2);
}

function drawMoonlitBattlefield(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  // Fallback painterly silhouette battlefield before raster image loads
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#0d0c14');
  sky.addColorStop(0.42, '#2d2636');
  sky.addColorStop(0.76, '#7e6a7a');
  sky.addColorStop(1, '#d8c8cc');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  const mx = w * 0.44 + px(0.05);
  const my = groundY * 0.38;
  const mr = Math.min(w, h) * 0.2;
  const mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 2.2);
  mg.addColorStop(0, 'rgba(255, 240, 242, 0.92)');
  mg.addColorStop(0.5, 'rgba(210, 128, 134, 0.42)');
  mg.addColorStop(1, 'rgba(180, 90, 96, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 2.2, 0, Math.PI * 2);
  ctx.fill();

  const s = isPreview ? 0.5 : Math.min(1, h / 720);
  // Planted swords and tattered banners along flanks
  [0.12, 0.2, 0.78, 0.88].forEach((pos, idx) => {
    const bx = w * pos + px(0.4);
    ctx.strokeStyle = '#0d0a0f';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(bx, groundY);
    ctx.lineTo(bx + (idx % 2 === 0 ? 10 : -12) * s, groundY - 96 * s);
    ctx.stroke();
    // Fluttering banner strip
    const wave = Math.sin(time * 3 + idx) * 8 * s;
    ctx.fillStyle = '#401820';
    ctx.beginPath();
    ctx.moveTo(bx, groundY - 92 * s);
    ctx.lineTo(bx + 28 * s + wave, groundY - 82 * s);
    ctx.lineTo(bx + 18 * s + wave * 0.6, groundY - 46 * s);
    ctx.lineTo(bx, groundY - 56 * s);
    ctx.closePath();
    ctx.fill();
  });

  const fl = ctx.createLinearGradient(0, groundY, 0, h);
  fl.addColorStop(0, '#1e191e');
  fl.addColorStop(0.2, '#0e0b10');
  fl.addColorStop(1, '#060507');
  ctx.fillStyle = fl;
  ctx.fillRect(0, groundY, w, h - groundY);
}

function drawDragonSanctuary(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  px: (f: number) => number,
  time: number,
  isPreview: boolean
): void {
  // Dramatic crimson-to-gold twilight sanctuary sky
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#12080e');
  sky.addColorStop(0.38, '#3b1318');
  sky.addColorStop(0.75, '#8f3018');
  sky.addColorStop(1, '#e8963e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Giant golden sanctuary sun halo framing fighters
  const sx = w * 0.5 + px(0.05);
  const sy = groundY * 0.48;
  const sr = Math.min(w, h) * 0.22;
  const glow = ctx.createRadialGradient(sx, sy, sr * 0.15, sx, sy, sr * 2.5);
  glow.addColorStop(0, 'rgba(255, 232, 165, 0.85)');
  glow.addColorStop(0.45, 'rgba(255, 118, 42, 0.35)');
  glow.addColorStop(1, 'rgba(180, 40, 20, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, sr * 2.5, 0, Math.PI * 2);
  ctx.fill();

  const disc = ctx.createRadialGradient(sx, sy, sr * 0.08, sx, sy, sr * 0.85);
  disc.addColorStop(0, '#fff7d4');
  disc.addColorStop(0.75, '#f5a942');
  disc.addColorStop(1, '#c84a1e');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(sx, sy, sr * 0.85, 0, Math.PI * 2);
  ctx.fill();

  // Distant tiered shrine roof & coiled dragon peak silhouettes
  const s = isPreview ? 0.52 : Math.min(1.05, h / 720);
  ctx.fillStyle = '#19090b';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = -120; x <= w + 160; x += 70) {
    const ridge = Math.abs(Math.sin((x - px(0.14)) * 0.007)) * 105 + Math.abs(Math.cos((x - px(0.14)) * 0.017)) * 42;
    ctx.lineTo(x, groundY - 95 - ridge);
  }
  ctx.lineTo(w, groundY);
  ctx.closePath();
  ctx.fill();

  drawPagoda(ctx, w * 0.5 + px(0.24), groundY - 30, s * 1.05, 4, '#130709', 'rgba(255, 198, 92, 0.5)');

  // Flanking dragon-coiled sanctuary pillars with warm golden lanterns
  [0.16, 0.84].forEach((pos, idx) => {
    const cx = w * pos + px(0.55);
    ctx.save();
    ctx.fillStyle = '#0e0608';
    ctx.fillRect(cx - 18 * s, groundY - 260 * s, 36 * s, 260 * s);
    // Stylized sculpted dragon coil bands wrapping pillar
    ctx.strokeStyle = 'rgba(255, 168, 76, 0.42)';
    ctx.lineWidth = 4 * s;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(cx, groundY - (48 + k * 54) * s, 26 * s, 10 * s, idx === 0 ? 0.25 : -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Glowing dragon lantern
    const pulse = 0.85 + Math.sin(time * 3.8 + idx * 2) * 0.15;
    const lx = cx + (idx === 0 ? 28 * s : -28 * s);
    const ly = groundY - 155 * s;
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 58 * pulse * s);
    lg.addColorStop(0, 'rgba(255, 224, 128, 0.72)');
    lg.addColorStop(1, 'rgba(255, 92, 24, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 58 * pulse * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd573';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 7 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Obsidian dragon altar stone floor with glowing gold rim seam
  const fl = ctx.createLinearGradient(0, groundY, 0, h);
  fl.addColorStop(0, '#2a130e');
  fl.addColorStop(0.18, '#140808');
  fl.addColorStop(1, '#070304');
  ctx.fillStyle = fl;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.fillStyle = 'rgba(255, 192, 92, 0.48)';
  ctx.fillRect(0, groundY, w, 2);
}

