import { useEffect, useRef } from 'react';
import { TIER_COLORS } from '../game/catalog';
import { AuraDef, RarityTier } from '../game/types';

type RollStage = 'title' | 'idle' | 'weapon' | 'material' | 'aura' | 'reveal';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'dot' | 'diamond' | 'heart' | 'petal' | 'steam' | 'spark';
  rot: number;
  vrot: number;
  gravity: number;
  inward: boolean;
}

interface Bolt {
  points: { x: number; y: number }[];
  alpha: number;
  color: string;
  width: number;
}

interface GlitchBar {
  y: number;
  h: number;
  x: number;
  w: number;
  color: string;
  life: number;
}

interface RollCanvasProps {
  mode: 'title' | 'idle' | 'rolling' | 'reveal';
  stage?: RollStage;
  accentColor?: string;
  secondaryColor?: string;
  aura?: AuraDef | null;
  tier?: RarityTier;
  pulseKey?: number;
  backdropSrc?: string;
  className?: string;
}

const POOL_SIZE = 180;
const DASH_ROLL = [18, 12];
const DASH_IDLE_B = [26, 20];
const DASH_HEX = [12, 8];

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  alpha = 1,
) {
  if (!img.complete || img.naturalWidth === 0) return;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = width / height;
  let dw = width;
  let dh = height;
  let dx = 0;
  let dy = 0;
  if (imgRatio > boxRatio) {
    dw = height * imgRatio;
    dx = (width - dw) * 0.5;
  } else {
    dh = width / imgRatio;
    dy = (height - dh) * 0.5;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

export function RollCanvas({
  mode,
  stage,
  accentColor = '#E8B84B',
  secondaryColor = '#38BDF8',
  aura = null,
  tier = 'Common',
  pulseKey = 0,
  backdropSrc,
  className = '',
}: RollCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const effectiveStage: RollStage =
    stage ?? (mode === 'title' ? 'title' : mode === 'reveal' ? 'reveal' : mode === 'rolling' ? 'aura' : 'idle');

  const propsRef = useRef({
    mode,
    stage: effectiveStage,
    accentColor,
    secondaryColor,
    aura,
    tier,
    pulseKey,
  });
  const lastPulseRef = useRef(pulseKey);
  const lastStageRef = useRef<RollStage>(effectiveStage);

  useEffect(() => {
    if (!backdropSrc) {
      bgImgRef.current = null;
      return;
    }
    const img = new Image();
    img.src = backdropSrc;
    bgImgRef.current = img;
    return () => {
      if (bgImgRef.current === img) bgImgRef.current = null;
    };
  }, [backdropSrc]);

  useEffect(() => {
    propsRef.current = {
      mode,
      stage: effectiveStage,
      accentColor,
      secondaryColor,
      aura,
      tier,
      pulseKey,
    };
  }, [mode, effectiveStage, accentColor, secondaryColor, aura, tier, pulseKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pool: Particle[] = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 3,
      color: '#E8B84B',
      shape: 'dot',
      rot: 0,
      vrot: 0,
      gravity: 0,
      inward: false,
    }));

    let cursor = 0;
    let width = 640;
    let height = 420;
    let shockwaves: { r: number; maxR: number; alpha: number; color: string; width: number }[] = [];
    let bolts: Bolt[] = [];
    let glitchBars: GlitchBar[] = [];
    let flashAlpha = 0;
    let pillarAlpha = 0;
    let shake = 0;
    let quenchWave = 0;
    let time = 0;

    const spawn = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      life: number,
      size: number,
      color: string,
      shape: Particle['shape'] = 'dot',
      gravity = 0,
      inward = false,
    ) => {
      const p = pool[cursor];
      cursor = (cursor + 1) % POOL_SIZE;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.life = 0;
      p.maxLife = life;
      p.size = size;
      p.color = color;
      p.shape = shape;
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 6;
      p.gravity = gravity;
      p.inward = inward;
    };

    const spawnBolt = (x1: number, y1: number, x2: number, y2: number, color: string, widthPx = 2.6) => {
      const steps = 8;
      const points: { x: number; y: number }[] = [{ x: x1, y: y1 }];
      for (let i = 1; i < steps; i++) {
        const f = i / steps;
        points.push({
          x: x1 + (x2 - x1) * f + (Math.random() - 0.5) * 44,
          y: y1 + (y2 - y1) * f + (Math.random() - 0.5) * 44,
        });
      }
      points.push({ x: x2, y: y2 });
      bolts.push({ points, alpha: 1, color, width: widthPx });
    };

    const burst = (
      count: number,
      colorA: string,
      colorB: string,
      speed: number,
      shape: Particle['shape'],
      gravity = 0,
    ) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const mag = speed * (0.4 + Math.random() * 0.9);
        spawn(
          cx,
          cy,
          Math.cos(angle) * mag,
          Math.sin(angle) * mag,
          0.5 + Math.random() * 0.65,
          2.5 + Math.random() * 4.5,
          i % 2 === 0 ? colorA : colorB,
          shape,
          gravity,
        );
      }
    };

    const triggerAnvilImpact = (colorA: string, colorB: string) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      // Overhead anvil slag shower with gravity
      for (let i = 0; i < 32; i++) {
        const angle = -Math.PI + Math.random() * Math.PI;
        const sp = 140 + Math.random() * 290;
        spawn(
          cx + (Math.random() - 0.5) * 20,
          cy + (Math.random() - 0.5) * 14,
          Math.cos(angle) * sp * (Math.random() > 0.5 ? 1 : -1),
          -120 - Math.random() * 220,
          0.45 + Math.random() * 0.55,
          2.5 + Math.random() * 3.2,
          i % 3 === 0 ? '#FFF7D6' : i % 2 === 0 ? colorA : colorB,
          'spark',
          560,
        );
      }
      shockwaves.push({ r: 10, maxR: Math.max(width, height) * 0.48, alpha: 0.95, color: '#FDE68A', width: 5 });
      flashAlpha = Math.max(flashAlpha, 0.36);
      shake = Math.max(shake, 11);
    };

    const triggerQuenchWave = (colorA: string, colorB: string) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      quenchWave = 1;
      for (let i = 0; i < 24; i++) {
        spawn(
          cx + (Math.random() - 0.5) * 180,
          cy + 40 + Math.random() * 50,
          (Math.random() - 0.5) * 54,
          -95 - Math.random() * 145,
          0.8 + Math.random() * 0.8,
          16 + Math.random() * 20,
          i % 2 === 0 ? '#E2F1F8' : colorA,
          'steam',
          -20,
        );
      }
      shockwaves.push({ r: 18, maxR: Math.max(width, height) * 0.42, alpha: 0.8, color: colorB, width: 3.5 });
      flashAlpha = Math.max(flashAlpha, 0.22);
      shake = Math.max(shake, 4);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(120, rect.width);
      height = Math.max(120, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastTs = performance.now();
    let ambientTimer = 0;
    let specialTimer = 0;

    const drawHeart = (x: number, y: number, s: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.45);
      ctx.bezierCurveTo(x - s * 1.15, y - s * 0.25, x - s * 0.65, y - s * 1.15, x, y - s * 0.36);
      ctx.bezierCurveTo(x + s * 0.65, y - s * 1.15, x + s * 1.15, y - s * 0.25, x, y + s * 0.45);
      ctx.fill();
    };

    const drawPetal = (x: number, y: number, s: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(s * 0.9, -s * 0.1, 0, s);
      ctx.quadraticCurveTo(-s * 0.9, -s * 0.1, 0, -s);
      ctx.fill();
      ctx.restore();
    };

    const drawAstrolabe = (cx: number, cy: number, colorA: string, colorB: string, spin: number, scale: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      // Inner tick ring
      ctx.strokeStyle = colorA;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 108 * scale, 0, Math.PI * 2);
      ctx.stroke();

      // Brass clockwork ticks
      ctx.save();
      ctx.rotate(spin * 0.25);
      const tickCount = 24;
      for (let i = 0; i < tickCount; i++) {
        const a = (Math.PI * 2 * i) / tickCount;
        const inner = i % 3 === 0 ? 112 * scale : 118 * scale;
        const outer = 124 * scale;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();

      // Dashed rotating arc
      ctx.save();
      ctx.rotate(-spin * 0.6);
      ctx.setLineDash(DASH_ROLL);
      ctx.strokeStyle = colorA;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, 140 * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Outer secondary ring
      ctx.save();
      ctx.rotate(spin * 0.4);
      ctx.setLineDash(DASH_IDLE_B);
      ctx.strokeStyle = colorB;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.arc(0, 0, 168 * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      time += dt;

      const {
        mode: m,
        stage: st,
        accentColor: cA,
        secondaryColor: cB,
        aura: currentAura,
        tier: currentTier,
        pulseKey: pk,
      } = propsRef.current;

      const cx = st === 'title' ? width * 0.68 : width * 0.5;
      const cy = st === 'title' ? height * 0.48 : height * 0.5;

      // Stage transitions trigger unique theatrical impacts
      if (st !== lastStageRef.current) {
        const prev = lastStageRef.current;
        lastStageRef.current = st;
        if (st === 'weapon') {
          triggerAnvilImpact(cA, cB);
        } else if (st === 'material') {
          triggerQuenchWave(cA, cB);
        } else if (st === 'aura' && prev !== 'aura') {
          shockwaves.push({ r: Math.max(width, height) * 0.55, maxR: 24, alpha: 0.75, color: cA, width: 3 });
        }
      }

      // Pulse burst (on lock or reveal)
      if (pk !== lastPulseRef.current) {
        lastPulseRef.current = pk;
        const isGrand =
          m === 'reveal' &&
          (currentTier === 'Epic' ||
            currentTier === 'Legendary' ||
            currentTier === 'Mythic' ||
            currentTier === 'Secret' ||
            currentTier === 'Custom');
        const isMythicPlus =
          m === 'reveal' &&
          (currentTier === 'Legendary' || currentTier === 'Mythic' || currentTier === 'Secret' || currentTier === 'Custom');
        const style = currentAura?.style;
        const shape: Particle['shape'] =
          style === 'hearts'
            ? 'heart'
            : style === 'petals'
              ? 'petal'
              : m === 'reveal'
                ? 'diamond'
                : 'spark';

        if (st === 'weapon') {
          triggerAnvilImpact(cA, cB);
        } else if (st === 'material') {
          triggerQuenchWave(cA, cB);
        } else {
          burst(isMythicPlus ? 64 : isGrand ? 44 : 26, cA, cB, isMythicPlus ? 380 : isGrand ? 290 : 210, shape, style === 'petals' ? 40 : 0);
          shockwaves.push({
            r: 14,
            maxR: Math.max(width, height) * (isMythicPlus ? 0.68 : 0.52),
            alpha: 0.95,
            color: cA,
            width: isMythicPlus ? 6 : 4,
          });
          if (isMythicPlus) {
            shockwaves.push({
              r: 4,
              maxR: Math.max(width, height) * 0.56,
              alpha: 0.85,
              color: '#FFFFFF',
              width: 3,
            });
            pillarAlpha = 1;
            flashAlpha = 0.62;
            shake = 16;
            spawnBolt(cx, 0, cx, height, '#FFFFFF', 3);
            spawnBolt(0, cy, width, cy, cA, 2.2);
          } else if (isGrand) {
            pillarAlpha = 0.7;
            flashAlpha = 0.4;
            shake = 10;
          } else {
            flashAlpha = m === 'reveal' ? 0.28 : 0.16;
            shake = m === 'reveal' ? 5 : 3;
          }
        }
      }

      // Ambient emitters tailored to stage & aura style
      ambientTimer += dt;
      specialTimer += dt;
      const style = currentAura?.style;
      const emitInterval = m === 'rolling' ? 0.022 : m === 'reveal' ? 0.042 : 0.085;
      if (ambientTimer >= emitInterval) {
        ambientTimer = 0;
        const a = Math.random() * Math.PI * 2;
        if (st === 'aura') {
          const rad = 160 + Math.random() * 80;
          spawn(
            cx + Math.cos(a) * rad,
            cy + Math.sin(a) * rad,
            -Math.cos(a) * 210,
            -Math.sin(a) * 210,
            0.52,
            3 + Math.random() * 3,
            Math.random() > 0.4 ? cA : cB,
            style === 'hearts' ? 'heart' : style === 'petals' ? 'petal' : 'diamond',
            0,
            true,
          );
        } else if (st === 'material') {
          spawn(
            cx + (Math.random() - 0.5) * 220,
            cy + 75,
            (Math.random() - 0.5) * 40,
            -90 - Math.random() * 100,
            0.9,
            12 + Math.random() * 14,
            Math.random() > 0.45 ? cA : '#D8EBF5',
            'steam',
            -18,
          );
        } else if (style === 'hearts' && m === 'reveal') {
          spawn(
            cx + (Math.random() - 0.5) * 200,
            cy + 70,
            (Math.random() - 0.5) * 32,
            -60 - Math.random() * 75,
            1.4,
            4 + Math.random() * 3.5,
            Math.random() > 0.35 ? cA : cB,
            'heart',
          );
        } else if (style === 'petals' && m === 'reveal') {
          spawn(
            cx + (Math.random() - 0.5) * 280,
            cy - 130,
            (Math.random() - 0.5) * 65 + 28,
            42 + Math.random() * 55,
            2.1,
            5 + Math.random() * 4,
            Math.random() > 0.35 ? cA : cB,
            'petal',
            12,
          );
        } else if (style === 'void' && m === 'reveal') {
          const rad = 140 + Math.random() * 40;
          spawn(
            cx + Math.cos(a) * rad,
            cy + Math.sin(a) * rad,
            -Math.cos(a) * 110,
            -Math.sin(a) * 110,
            0.95,
            3 + Math.random() * 3.5,
            Math.random() > 0.5 ? cA : '#A855F7',
            'dot',
            0,
            true,
          );
        } else {
          spawn(
            cx + (Math.random() - 0.5) * (st === 'title' ? width * 0.5 : 230),
            st === 'title' ? height * 0.88 : cy + 68 + (Math.random() - 0.5) * 36,
            (Math.random() - 0.5) * 26,
            -38 - Math.random() * 62,
            1.4 + Math.random() * 0.8,
            2 + Math.random() * 2.8,
            Math.random() > 0.38 ? cA : cB,
            style === 'sparks' ? 'spark' : 'dot',
          );
        }
      }

      // Special aura ambient FX (lightning bolts, glitch bars)
      if ((m === 'reveal' || st === 'aura') && style === 'lightning' && specialTimer > 0.24) {
        specialTimer = 0;
        const a1 = Math.random() * Math.PI * 2;
        const a2 = a1 + Math.PI + (Math.random() - 0.5) * 1.1;
        spawnBolt(
          cx + Math.cos(a1) * 135,
          cy + Math.sin(a1) * 135,
          cx + Math.cos(a2) * 135,
          cy + Math.sin(a2) * 135,
          Math.random() > 0.3 ? cA : '#FFFFFF',
          2.2,
        );
      } else if ((m === 'reveal' || st === 'aura') && style === 'glitch' && specialTimer > 0.14) {
        specialTimer = 0;
        glitchBars.push({
          x: cx + (Math.random() - 0.5) * 280,
          y: cy + (Math.random() - 0.5) * 220,
          w: 36 + Math.random() * 140,
          h: 3 + Math.random() * 7,
          color: Math.random() > 0.5 ? cA : cB,
          life: 0.18 + Math.random() * 0.12,
        });
      }

      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        shake *= Math.pow(0.045, dt);
      } else {
        shake = 0;
      }

      const glowHue = m === 'reveal' ? TIER_COLORS[currentTier] || cA : cA;

      // Painted backdrop with mood scrim
      ctx.fillStyle = '#080B10';
      ctx.fillRect(0, 0, width, height);
      if (bgImgRef.current) {
        drawCoverImage(ctx, bgImgRef.current, width, height, st === 'title' ? 0.92 : 0.44);
      }

      // Vignette + tinted atmospheric chamber glow
      const bg = ctx.createRadialGradient(cx, cy, 14, cx, cy, Math.max(width, height) * 0.7);
      bg.addColorStop(0, `${glowHue}${st === 'aura' ? '38' : m === 'reveal' ? '34' : '22'}`);
      bg.addColorStop(0.45, st === 'title' ? 'rgba(9,13,19,0.28)' : 'rgba(9,13,19,0.58)');
      bg.addColorStop(1, 'rgba(6,9,13,0.9)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Left-third dark gradient on Title Screen so display typography stays super legible
      if (st === 'title') {
        const leftScrim = ctx.createLinearGradient(0, 0, width * 0.62, 0);
        leftScrim.addColorStop(0, 'rgba(6,8,12,0.92)');
        leftScrim.addColorStop(0.65, 'rgba(6,8,12,0.68)');
        leftScrim.addColorStop(1, 'rgba(6,8,12,0)');
        ctx.fillStyle = leftScrim;
        ctx.fillRect(0, 0, width * 0.66, height);
      }

      // Sunbeams
      const beamCount = m === 'reveal' ? 14 : st === 'aura' ? 12 : 8;
      const beamAlpha = m === 'reveal' ? 0.14 : st === 'aura' ? 0.13 : 0.055;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * (st === 'aura' ? 1.55 : m === 'rolling' ? 0.85 : 0.14));
      const beamLen = Math.max(width, height) * 0.78;
      for (let i = 0; i < beamCount; i++) {
        ctx.rotate((Math.PI * 2) / beamCount);
        ctx.fillStyle = i % 2 === 0 ? cA : cB;
        ctx.globalAlpha = beamAlpha;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-22, -beamLen);
        ctx.lineTo(22, -beamLen);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;

      // Vertical pillar of light on mythic/legendary reveal
      if (pillarAlpha > 0.01) {
        const pw = 140 * pillarAlpha + 56;
        const pGrad = ctx.createLinearGradient(cx - pw * 0.5, 0, cx + pw * 0.5, 0);
        pGrad.addColorStop(0, 'rgba(255,255,255,0)');
        pGrad.addColorStop(0.35, `${cA}${Math.round(pillarAlpha * 95).toString(16).padStart(2, '0')}`);
        pGrad.addColorStop(0.5, `rgba(255,255,255,${(pillarAlpha * 0.72).toString()})`);
        pGrad.addColorStop(0.65, `${cB}${Math.round(pillarAlpha * 95).toString(16).padStart(2, '0')}`);
        pGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = pGrad;
        ctx.fillRect(cx - pw * 0.5, 0, pw, height);
        pillarAlpha *= Math.pow(0.18, dt);
      }

      // Material quench hex sigil
      if (st === 'material' || quenchWave > 0.02) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(time * 0.8);
        ctx.strokeStyle = cA;
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = st === 'material' ? 0.65 : quenchWave * 0.6;
        ctx.setLineDash(DASH_HEX);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const r = 92 + (1 - quenchWave) * 44;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
        quenchWave *= Math.pow(0.25, dt);
      }

      // Unique aura-style chamber rings
      drawAstrolabe(cx, cy, cA, cB, time * (st === 'aura' ? 2.8 : m === 'rolling' ? 1.4 : 0.45), st === 'title' ? 1.18 : 1);

      if ((m === 'reveal' || st === 'aura') && style === 'void') {
        // Dark eclipse core pulling light inward
        ctx.save();
        ctx.translate(cx, cy);
        const eclipse = ctx.createRadialGradient(0, 0, 18, 0, 0, 118);
        eclipse.addColorStop(0, 'rgba(4,4,8,0.88)');
        eclipse.addColorStop(0.55, `${cA}44`);
        eclipse.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = eclipse;
        ctx.beginPath();
        ctx.arc(0, 0, 118, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = cA;
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(0, 0, 56 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if ((m === 'reveal' || st === 'aura') && style === 'orbit') {
        // Tilted 3D-projected orbital rings & shards
        for (let r = 0; r < 2; r++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(r === 0 ? 0.35 : -0.45);
          ctx.strokeStyle = r === 0 ? cA : cB;
          ctx.lineWidth = 1.8;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.ellipse(0, 0, 144, 48, 0, 0, Math.PI * 2);
          ctx.stroke();
          const a = time * (r === 0 ? 2.4 : -1.9) + r * 2;
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 144, Math.sin(a) * 48, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if ((m === 'reveal' || st === 'aura') && style === 'hearts') {
        // Pulsing determination soul ring behind weapon
        const pulse = 1 + Math.sin(time * 5.2) * 0.08;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = cA;
        ctx.globalAlpha = 0.14;
        drawHeart(0, 8, 92);
        ctx.restore();
      }

      // Title screen centerpiece relic greatsword
      if (st === 'title') {
        const ty = cy + Math.sin(time * 1.35) * 9;
        ctx.save();
        ctx.translate(cx, ty);
        const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 210);
        halo.addColorStop(0, 'rgba(245,210,118,0.34)');
        halo.addColorStop(0.5, 'rgba(220,98,38,0.14)');
        halo.addColorStop(1, 'rgba(8,11,16,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 210, 0, Math.PI * 2);
        ctx.fill();

        // Orbiting gilded shards
        for (let s = 0; s < 3; s++) {
          const sa = time * 0.85 + (s * Math.PI * 2) / 3;
          ctx.save();
          ctx.translate(Math.cos(sa) * 158, Math.sin(sa) * 60);
          ctx.rotate(sa + Math.PI / 4);
          ctx.fillStyle = s === 1 ? '#38BDF8' : '#F5D276';
          ctx.globalAlpha = 0.9;
          ctx.fillRect(-5.5, -5.5, 11, 11);
          ctx.restore();
        }

        ctx.rotate(-0.34 + Math.sin(time * 0.7) * 0.035);
        ctx.strokeStyle = '#07090D';
        ctx.lineWidth = 4;
        // Blade
        const bGrad = ctx.createLinearGradient(-20, -140, 20, 34);
        bGrad.addColorStop(0, '#FFF6D6');
        bGrad.addColorStop(0.5, '#F5C452');
        bGrad.addColorStop(1, '#A97518');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.moveTo(0, -158);
        ctx.lineTo(23, -108);
        ctx.lineTo(18, 36);
        ctx.lineTo(-18, 36);
        ctx.lineTo(-23, -108);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bevel shadow
        ctx.fillStyle = 'rgba(20,12,2,0.28)';
        ctx.beginPath();
        ctx.moveTo(0, -154);
        ctx.lineTo(21, -108);
        ctx.lineTo(16, 34);
        ctx.lineTo(0, 34);
        ctx.closePath();
        ctx.fill();

        // Radiant fuller
        ctx.fillStyle = '#FFFBEA';
        ctx.beginPath();
        ctx.moveTo(0, -124);
        ctx.lineTo(4.5, -94);
        ctx.lineTo(3, 26);
        ctx.lineTo(-3, 26);
        ctx.lineTo(-4.5, -94);
        ctx.closePath();
        ctx.fill();

        // Winged crossguard
        ctx.fillStyle = '#E8B84B';
        ctx.beginPath();
        ctx.moveTo(-64, 28);
        ctx.lineTo(0, 38);
        ctx.lineTo(64, 28);
        ctx.lineTo(50, 49);
        ctx.lineTo(0, 56);
        ctx.lineTo(-50, 49);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Central crossguard rune gem
        ctx.fillStyle = '#2DD4BF';
        ctx.beginPath();
        ctx.moveTo(0, 31);
        ctx.lineTo(9, 43);
        ctx.lineTo(0, 55);
        ctx.lineTo(-9, 43);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wrapped leather grip
        ctx.fillStyle = '#4A2F1C';
        ctx.fillRect(-10, 55, 20, 50);
        ctx.strokeRect(-10, 55, 20, 50);
        ctx.strokeStyle = '#C99C3B';
        ctx.lineWidth = 2;
        for (let g = 62; g <= 98; g += 11) {
          ctx.beginPath();
          ctx.moveTo(-10, g);
          ctx.lineTo(10, g + 5);
          ctx.stroke();
        }

        // Pommel
        ctx.fillStyle = '#E8B84B';
        ctx.strokeStyle = '#07090D';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 114, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 114, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#38BDF8';
        ctx.fill();
        ctx.restore();
      }

      // Shockwaves
      shockwaves = shockwaves.filter((sw) => sw.alpha > 0.02);
      for (const sw of shockwaves) {
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 6.5) + (sw.maxR > sw.r ? 120 * dt : -140 * dt);
        sw.alpha *= Math.pow(0.08, dt);
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = sw.alpha;
        ctx.lineWidth = sw.width;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, sw.r), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Forked lightning bolts
      bolts = bolts.filter((b) => b.alpha > 0.04);
      for (const b of bolts) {
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = b.alpha;
        ctx.lineWidth = b.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        b.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();
        b.alpha *= Math.pow(0.008, dt);
      }

      // Glitch scanline bars (Lobotomy / GD style)
      glitchBars = glitchBars.filter((gb) => gb.life > 0);
      for (const gb of glitchBars) {
        ctx.save();
        ctx.fillStyle = gb.color;
        ctx.globalAlpha = Math.min(0.65, gb.life * 3.2);
        ctx.fillRect(gb.x - gb.w * 0.5, gb.y, gb.w, gb.h);
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = Math.min(0.35, gb.life * 1.6);
        ctx.fillRect(gb.x - gb.w * 0.5 + 8, gb.y + 1, gb.w * 0.7, Math.max(1, gb.h - 2));
        ctx.restore();
        gb.life -= dt;
      }

      // Pooled particles
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.inward) {
          p.vx *= Math.pow(0.55, dt);
          if (p.gravity === 0) p.vy *= Math.pow(0.55, dt);
        }
        p.rot += p.vrot * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.shape === 'steam' ? alpha * 0.22 : alpha);
        ctx.fillStyle = p.color;
        if (p.shape === 'heart') {
          drawHeart(p.x, p.y, p.size * 1.45);
        } else if (p.shape === 'petal') {
          drawPetal(p.x, p.y, p.size * 1.4, p.rot);
        } else if (p.shape === 'steam') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 + (1 - alpha) * 1.2), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'spark') {
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.fillRect(-p.size * 2.1, -p.size * 0.45, p.size * 4.2, p.size * 0.9);
        } else if (p.shape === 'diamond') {
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.PI / 4 + p.rot * 0.2);
          ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Flash wash on impact / mythic reveal
      if (flashAlpha > 0.01) {
        ctx.fillStyle = glowHue;
        ctx.globalAlpha = flashAlpha;
        ctx.fillRect(0, 0, width, height);
        flashAlpha *= Math.pow(0.025, dt);
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="roll-canvas"
      className={`block h-full w-full ${className}`}
    />
  );
}
