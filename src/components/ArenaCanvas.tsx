import { useEffect, useRef } from 'react';
import { ArenaDef, AbilityEffect, OpponentTemplate, RolledItem, WeaponArchetype } from '../game/types';

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  vx: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface SlashArc {
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
  angle: number;
  scale: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'dot' | 'spark' | 'heart' | 'rock' | 'ember';
}

interface GroundCrack {
  x: number;
  y: number;
  alpha: number;
  size: number;
  seed: number;
}

interface SiphonOrb {
  x: number;
  y: number;
  tx: number;
  ty: number;
  t: number;
  color: string;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface ArenaCanvasProps {
  arena: ArenaDef;
  equipped: RolledItem;
  opponent: OpponentTemplate;
  strikePulse: number;
  strikeDamage: number;
  strikeCrit: boolean;
  enemyPulse: number;
  enemyDamage: number;
  enemyTelegraph: number; // 0..1 progress to attack
  victoryState: 'fighting' | 'win' | 'loss';
  abilityPulse?: number;
  abilityEffect?: AbilityEffect | null;
  isBurning?: boolean;
  isStunned?: boolean;
  className?: string;
}

const ARENA_BG_SRC = '/src/assets/images/arena_colosseum_bg_1798084867773.jpg';

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, width: number, height: number, alpha = 1) {
  if (!img.complete || img.naturalWidth === 0) return;
  const ir = img.naturalWidth / img.naturalHeight;
  const br = width / height;
  let dw = width;
  let dh = height;
  let dx = 0;
  let dy = 0;
  if (ir > br) {
    dw = height * ir;
    dx = (width - dw) * 0.5;
  } else {
    dh = width / ir;
    dy = (height - dh) * 0.5;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function drawWeaponSilhouette(
  ctx: CanvasRenderingContext2D,
  archetype: WeaponArchetype,
  color: string,
  highlight: string,
  trim: string,
  auraColor: string,
  isEvolved: boolean,
) {
  ctx.strokeStyle = '#080B10';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const bladeFill = ctx.createLinearGradient(-8, -58, 8, 4);
  bladeFill.addColorStop(0, highlight);
  bladeFill.addColorStop(0.55, color);
  bladeFill.addColorStop(1, color);

  if (isEvolved) {
    ctx.save();
    ctx.strokeStyle = '#2DD4BF';
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, -56);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#080B10';
    ctx.lineWidth = 2.4;
  }

  switch (archetype) {
    case 'greatsword':
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(9, -54);
      ctx.lineTo(7, -2);
      ctx.lineTo(-7, -2);
      ctx.lineTo(-9, -54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.fillRect(-15, -4, 30, 7);
      ctx.strokeRect(-15, -4, 30, 7);
      ctx.fillStyle = '#3F2818';
      ctx.fillRect(-3.5, 3, 7, 14);
      break;
    case 'katana':
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.moveTo(-2, -2);
      ctx.quadraticCurveTo(8, -32, 3, -68);
      ctx.lineTo(-2, -64);
      ctx.quadraticCurveTo(2, -32, -5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.ellipse(-2, -1, 10, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'hammer':
      ctx.fillStyle = '#4B3220';
      ctx.fillRect(-3, -44, 6, 56);
      ctx.strokeRect(-3, -44, 6, 56);
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.roundRect(-18, -56, 36, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.fillRect(-12, -56, 4, 20);
      ctx.fillRect(8, -56, 4, 20);
      break;
    case 'axe':
    case 'halberd':
      ctx.fillStyle = '#4B3220';
      ctx.fillRect(-3, -54, 6, 66);
      ctx.strokeRect(-3, -54, 6, 66);
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.moveTo(2, -52);
      ctx.quadraticCurveTo(24, -56, 22, -28);
      ctx.quadraticCurveTo(10, -32, 2, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (archetype === 'halberd') {
        ctx.beginPath();
        ctx.moveTo(0, -68);
        ctx.lineTo(5, -50);
        ctx.lineTo(-5, -50);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    case 'scythe':
      ctx.fillStyle = '#4B3220';
      ctx.fillRect(-3, -56, 6, 68);
      ctx.strokeRect(-3, -56, 6, 68);
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.quadraticCurveTo(36, -64, 34, -30);
      ctx.quadraticCurveTo(22, -46, 2, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'spear':
    case 'glaive':
      ctx.fillStyle = '#4B3220';
      ctx.fillRect(-2.5, -42, 5, 58);
      ctx.strokeRect(-2.5, -42, 5, 58);
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.moveTo(0, -72);
      ctx.lineTo(7, -40);
      ctx.lineTo(0, -35);
      ctx.lineTo(-7, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'trident':
      ctx.fillStyle = '#4B3220';
      ctx.fillRect(-2.5, -38, 5, 52);
      ctx.strokeRect(-2.5, -38, 5, 52);
      ctx.strokeStyle = bladeFill;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-12, -38);
      ctx.lineTo(12, -38);
      ctx.moveTo(-11, -38);
      ctx.lineTo(-11, -60);
      ctx.moveTo(11, -38);
      ctx.lineTo(11, -60);
      ctx.moveTo(0, -38);
      ctx.lineTo(0, -68);
      ctx.stroke();
      break;
    case 'staff':
      ctx.fillStyle = '#4B3220';
      ctx.fillRect(-3, -44, 6, 56);
      ctx.strokeRect(-3, -44, 6, 56);
      ctx.strokeStyle = trim;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, -52, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.arc(0, -52, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'bow':
    case 'crossbow':
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.quadraticCurveTo(22, -22, 0, 4);
      ctx.stroke();
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(0, 4);
      ctx.stroke();
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -22);
      ctx.lineTo(24, -22);
      ctx.stroke();
      break;
    case 'chakram':
      ctx.strokeStyle = bladeFill;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(6, -24, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(6, -24, 11, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'blaster':
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.roundRect(-6, -34, 34, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = auraColor;
      ctx.fillRect(26, -31, 6, 8);
      ctx.fillStyle = '#3F2818';
      ctx.fillRect(-2, -20, 8, 13);
      break;
    case 'dagger':
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(6, -4);
      ctx.lineTo(-6, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.fillRect(-10, -5, 20, 5);
      break;
    default: // sword, rapier, gauntlet, flail, whip
      ctx.fillStyle = bladeFill;
      ctx.beginPath();
      ctx.moveTo(0, -58);
      ctx.lineTo(6.5, -42);
      ctx.lineTo(5.5, -2);
      ctx.lineTo(-5.5, -2);
      ctx.lineTo(-6.5, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.fillRect(-12, -4, 24, 6);
      ctx.strokeRect(-12, -4, 24, 6);
      ctx.fillStyle = '#3F2818';
      ctx.fillRect(-3, 2, 6, 12);
      break;
  }
}

export function ArenaCanvas({
  arena,
  equipped,
  opponent,
  strikePulse,
  strikeDamage,
  strikeCrit,
  enemyPulse,
  enemyDamage,
  enemyTelegraph,
  victoryState,
  abilityPulse = 0,
  abilityEffect = null,
  isBurning = false,
  isStunned = false,
  className = '',
}: ArenaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  const propsRef = useRef({
    arena,
    equipped,
    opponent,
    strikePulse,
    strikeDamage,
    strikeCrit,
    enemyPulse,
    enemyDamage,
    enemyTelegraph,
    victoryState,
    abilityPulse,
    abilityEffect,
    isBurning,
    isStunned,
  });
  const lastStrikeRef = useRef(strikePulse);
  const lastEnemyRef = useRef(enemyPulse);
  const lastAbilityRef = useRef(abilityPulse);

  useEffect(() => {
    const img = new Image();
    img.src = ARENA_BG_SRC;
    bgImgRef.current = img;
    return () => {
      if (bgImgRef.current === img) bgImgRef.current = null;
    };
  }, []);

  useEffect(() => {
    propsRef.current = {
      arena,
      equipped,
      opponent,
      strikePulse,
      strikeDamage,
      strikeCrit,
      enemyPulse,
      enemyDamage,
      enemyTelegraph,
      victoryState,
      abilityPulse,
      abilityEffect,
      isBurning,
      isStunned,
    };
  }, [
    arena,
    equipped,
    opponent,
    strikePulse,
    strikeDamage,
    strikeCrit,
    enemyPulse,
    enemyDamage,
    enemyTelegraph,
    victoryState,
    abilityPulse,
    abilityEffect,
    isBurning,
    isStunned,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 760;
    let height = 340;
    let playerLunge = 0;
    let enemyLunge = 0;
    let playerRecoil = 0;
    let enemyRecoil = 0;
    let playerFlash = 0;
    let enemyFlash = 0;
    let shake = 0;
    let hitstop = 0;
    let t = 0;
    let auraTimer = 0;
    let burnTimer = 0;
    let emberTimer = 0;

    const floats: FloatingText[] = [];
    const slashes: SlashArc[] = [];
    const particles: Particle[] = [];
    const cracks: GroundCrack[] = [];
    const siphons: SiphonOrb[] = [];
    const shockRings: ShockRing[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(220, rect.width);
      height = Math.max(190, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let raf = 0;
    let lastTs = performance.now();

    const drawHeart = (x: number, y: number, s: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.45);
      ctx.bezierCurveTo(x - s * 1.1, y - s * 0.25, x - s * 0.65, y - s * 1.1, x, y - s * 0.35);
      ctx.bezierCurveTo(x + s * 0.65, y - s * 1.1, x + s * 1.1, y - s * 0.25, x, y + s * 0.45);
      ctx.fill();
    };

    const drawFighter = (
      x: number,
      y: number,
      bodyColor: string,
      trimColor: string,
      capeColor: string,
      isPlayer: boolean,
      flash: number,
      auraColor: string,
      telegraph: number,
      koTilt: number,
      lunge: number,
      recoil: number,
      weaponArchetype: WeaponArchetype,
      weaponColor: string,
      weaponHighlight: string,
      isEvolved: boolean,
      stunned: boolean,
    ) => {
      const dir = isPlayer ? 1 : -1;
      const crouch = !isPlayer && telegraph > 0.55 ? (telegraph - 0.55) * 22 : 0;
      const hop = lunge > 0.15 ? -Math.sin(lunge * Math.PI) * 16 : 0;
      const bob = Math.sin(t * 4.4 + (isPlayer ? 0 : 2.1)) * 2.6 + crouch * 0.55 + hop;
      const lean = dir * (lunge * 0.22 - recoil * 0.24 - (!isPlayer && telegraph > 0.6 ? 0.16 : 0));

      ctx.save();
      ctx.translate(x, y);

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 48, 36 + crouch * 0.3, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Enemy crimson telegraph ground danger ring
      if (!isPlayer && telegraph > 0.58 && koTilt === 0) {
        const pulse = (telegraph - 0.58) / 0.42;
        ctx.save();
        ctx.strokeStyle = `rgba(244,63,94,${0.35 + pulse * 0.65})`;
        ctx.fillStyle = `rgba(244,63,94,${0.08 + pulse * 0.16})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 46, 46 + (1 - pulse) * 28, 13 + (1 - pulse) * 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Grounded aura halo
      if (auraColor) {
        const g = ctx.createRadialGradient(0, -2, 8, 0, -2, isEvolved ? 74 : 60);
        g.addColorStop(0, `${auraColor}${isEvolved ? '66' : '48'}`);
        g.addColorStop(1, `${auraColor}00`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, -2, isEvolved ? 74 : 60, 0, Math.PI * 2);
        ctx.fill();
      }

      if (koTilt !== 0) {
        ctx.translate(0, 32);
        ctx.rotate(koTilt);
        ctx.translate(0, -32);
      }

      ctx.translate(0, bob);
      ctx.rotate(lean);

      // Dynamic billowing 3-segment cape
      const capeWave = Math.sin(t * 6.5 + (isPlayer ? 0 : 1.7)) * 7 + lunge * 28;
      ctx.save();
      ctx.fillStyle = flash > 0.08 ? '#FFFFFF' : capeColor;
      ctx.strokeStyle = '#080B10';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-dir * 10, -16);
      ctx.quadraticCurveTo(-dir * (28 + capeWave * 0.5), 10, -dir * (38 + capeWave), 42);
      ctx.lineTo(-dir * (16 + capeWave * 0.3), 40);
      ctx.quadraticCurveTo(-dir * 12, 16, -dir * 4, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const fillArmor = flash > 0.08 ? '#FFFFFF' : bodyColor;

      // Armored legs & greaves
      ctx.fillStyle = '#0E131B';
      ctx.strokeStyle = '#080B10';
      ctx.lineWidth = 2.5;
      const stride = lunge * 12;
      ctx.beginPath();
      ctx.roundRect(-14 - stride * 0.5, 22, 11, 24, 4);
      ctx.roundRect(3 + stride * 0.6, 22, 11, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trimColor;
      ctx.fillRect(-13 - stride * 0.5, 36, 9, 4);
      ctx.fillRect(4 + stride * 0.6, 36, 9, 4);

      // Back arm
      ctx.save();
      ctx.translate(-dir * 15, -6);
      ctx.rotate(-dir * 0.35);
      ctx.fillStyle = fillArmor;
      ctx.beginPath();
      ctx.roundRect(-5, 0, 10, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Cuirass torso
      ctx.fillStyle = fillArmor;
      ctx.beginPath();
      ctx.moveTo(-18, -12);
      ctx.lineTo(18, -12);
      ctx.lineTo(14, 24);
      ctx.lineTo(-14, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brass belt & chest chevron
      ctx.fillStyle = trimColor;
      ctx.fillRect(-15, 16, 30, 5);
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.lineTo(0, 6);
      ctx.lineTo(9, -4);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = trimColor;
      ctx.stroke();
      ctx.strokeStyle = '#080B10';

      // Pauldrons (shoulders)
      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.arc(-18, -10, 9.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(18, -10, 9.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.stroke();

      // Helmet + plume crest
      ctx.save();
      ctx.translate(0, -28);
      // Plume crest
      ctx.fillStyle = isPlayer ? (isEvolved ? '#2DD4BF' : auraColor) : '#F43F5E';
      ctx.beginPath();
      ctx.moveTo(-dir * 4, -14);
      ctx.quadraticCurveTo(-dir * 26, -24 + Math.sin(t * 7) * 3, -dir * 24, -4);
      ctx.quadraticCurveTo(-dir * 12, -10, 0, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Helm dome
      ctx.fillStyle = flash > 0.08 ? '#FFFFFF' : isPlayer ? '#EAE2D0' : trimColor;
      ctx.beginPath();
      ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Visor slit & glowing eyes
      ctx.fillStyle = '#080B10';
      ctx.fillRect(dir * 2 - 6, -4, 15, 6.5);
      ctx.fillStyle = !isPlayer && telegraph > 0.58 ? '#FF2B55' : isPlayer ? '#F5D276' : '#FB7185';
      ctx.fillRect(dir * 5 - 1, -3, 5, 4.5);
      ctx.restore();

      // Orbiting stun stars
      if (stunned) {
        for (let s = 0; s < 3; s++) {
          const sa = t * 5 + (s * Math.PI * 2) / 3;
          const sx = Math.cos(sa) * 20;
          const sy = -52 + Math.sin(sa) * 6;
          ctx.fillStyle = '#FDE047';
          ctx.strokeStyle = '#080B10';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sx, sy, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Front arm + actual weapon silhouette
      ctx.save();
      ctx.translate(dir * 16, -2);
      const swingRot = dir * (0.48 + lunge * 1.15 - telegraph * 0.72);
      ctx.rotate(swingRot);
      ctx.fillStyle = fillArmor;
      ctx.strokeStyle = '#080B10';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-4.5, -2, 9, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(0, 4);
      if (!isPlayer) ctx.scale(-1, 1);
      drawWeaponSilhouette(ctx, weaponArchetype, weaponColor, weaponHighlight, trimColor, auraColor, isEvolved);
      ctx.restore();

      ctx.restore();
      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const p = propsRef.current;

      const playerBaseX = width * 0.27;
      const enemyBaseX = width * 0.73;
      const playerX = playerBaseX + playerLunge * (width * 0.24) - playerRecoil * 22;
      const enemyX = enemyBaseX - enemyLunge * (width * 0.24) + enemyRecoil * 22;
      const groundY = height * 0.67;

      // Ambient brazier embers
      emberTimer += rawDt;
      if (emberTimer > 0.14) {
        emberTimer = 0;
        particles.push({
          x: Math.random() > 0.5 ? width * 0.11 + (Math.random() - 0.5) * 18 : width * 0.89 + (Math.random() - 0.5) * 18,
          y: groundY - 22,
          vx: (Math.random() - 0.5) * 24,
          vy: -45 - Math.random() * 55,
          color: Math.random() > 0.4 ? '#F59E0B' : '#FDE68A',
          size: 1.8 + Math.random() * 2.2,
          life: 0,
          maxLife: 1.2 + Math.random() * 0.8,
          gravity: -10,
          shape: 'ember',
        });
      }

      // Ambient aura particles around player matching rolled aura style
      auraTimer += rawDt;
      if (auraTimer > 0.16 && p.victoryState !== 'loss') {
        auraTimer = 0;
        const aStyle = p.equipped.aura.style;
        particles.push({
          x: playerX + (Math.random() - 0.5) * 44,
          y: groundY + 12 + Math.random() * 20,
          vx: (Math.random() - 0.5) * 22,
          vy: -36 - Math.random() * 44,
          color: Math.random() > 0.4 ? p.equipped.aura.color : p.equipped.aura.secondaryColor,
          size: aStyle === 'hearts' ? 4.2 : 2.6 + Math.random() * 2.2,
          life: 0,
          maxLife: 0.78,
          gravity: -12,
          shape: aStyle === 'hearts' ? 'heart' : 'dot',
        });
      }

      // Burn flame ticks over enemy
      burnTimer += rawDt;
      if (p.isBurning && p.victoryState === 'fighting' && burnTimer > 0.08) {
        burnTimer = 0;
        particles.push({
          x: enemyX + (Math.random() - 0.5) * 34,
          y: groundY + 10 + (Math.random() - 0.5) * 20,
          vx: (Math.random() - 0.5) * 28,
          vy: -65 - Math.random() * 60,
          color: Math.random() > 0.4 ? '#F97316' : '#FDE047',
          size: 3.5 + Math.random() * 3.5,
          life: 0,
          maxLife: 0.42,
          gravity: -40,
          shape: 'ember',
        });
      }

      // Handle player strike impulse
      if (p.strikePulse !== lastStrikeRef.current) {
        lastStrikeRef.current = p.strikePulse;
        playerLunge = 1;
        enemyFlash = 1;
        enemyRecoil = p.strikeCrit ? 1 : 0.48;
        hitstop = p.strikeCrit ? 0.048 : 0.02;
        shake = Math.max(shake, p.strikeCrit ? 12 : 5);
        slashes.push({
          x: enemyBaseX - 18,
          y: groundY - 6,
          color: p.strikeCrit ? '#FDE047' : p.equipped.aura.color,
          life: 0,
          maxLife: 0.24,
          angle: (Math.random() - 0.5) * 1.1,
          scale: p.strikeCrit ? 1.25 : 1,
        });
        floats.push({
          x: enemyBaseX + (Math.random() - 0.5) * 44,
          y: groundY - 64 + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 26,
          vy: p.strikeCrit ? -110 : -82,
          text: p.strikeCrit ? `${p.strikeDamage.toLocaleString()}!` : `${p.strikeDamage.toLocaleString()}`,
          color: p.strikeCrit ? '#FDE047' : '#FFF7E6',
          life: 0,
          maxLife: 0.72,
          scale: p.strikeCrit ? 1.45 : 1.02,
        });
        if (p.strikeCrit) {
          cracks.push({ x: enemyBaseX, y: groundY + 46, alpha: 0.85, size: 32, seed: Math.random() });
        }
        const count = p.strikeCrit ? 18 : 10;
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 110 + Math.random() * 210;
          particles.push({
            x: enemyBaseX - 12,
            y: groundY - 8,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 40,
            color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? p.equipped.aura.color : p.equipped.aura.secondaryColor,
            size: 2.5 + Math.random() * 3.5,
            life: 0,
            maxLife: 0.36 + Math.random() * 0.22,
            gravity: 340,
            shape: 'spark',
          });
        }
      }

      // Handle unique ability proc VFX
      if (p.abilityPulse !== lastAbilityRef.current) {
        lastAbilityRef.current = p.abilityPulse;
        if (p.abilityEffect === 'shockwave') {
          shockRings.push({ x: enemyBaseX, y: groundY + 42, r: 10, maxR: 155, alpha: 0.95, color: '#F59E0B' });
          cracks.push({ x: enemyBaseX, y: groundY + 46, alpha: 1, size: 54, seed: Math.random() });
          shake = Math.max(shake, 16);
          for (let i = 0; i < 16; i++) {
            particles.push({
              x: enemyBaseX + (Math.random() - 0.5) * 40,
              y: groundY + 44,
              vx: (Math.random() - 0.5) * 280,
              vy: -140 - Math.random() * 190,
              color: '#94A3B8',
              size: 4 + Math.random() * 4,
              life: 0,
              maxLife: 0.65,
              gravity: 540,
              shape: 'rock',
            });
          }
        } else if (p.abilityEffect === 'vampiric') {
          for (let i = 0; i < 4; i++) {
            siphons.push({
              x: enemyBaseX + (Math.random() - 0.5) * 24,
              y: groundY - 12 + (Math.random() - 0.5) * 24,
              tx: playerBaseX,
              ty: groundY - 10,
              t: -i * 0.08,
              color: '#FB7185',
            });
          }
        } else if (p.abilityEffect === 'execute') {
          slashes.push({ x: enemyBaseX - 10, y: groundY - 10, color: '#F43F5E', life: 0, maxLife: 0.34, angle: 0.72, scale: 1.5 });
          slashes.push({ x: enemyBaseX - 10, y: groundY - 10, color: '#FDE047', life: 0, maxLife: 0.34, angle: -0.72, scale: 1.5 });
          shake = Math.max(shake, 15);
        } else if (p.abilityEffect === 'double_strike') {
          slashes.push({ x: enemyBaseX - 24, y: groundY - 16, color: '#38BDF8', life: 0, maxLife: 0.28, angle: -0.35, scale: 1.15 });
          slashes.push({ x: enemyBaseX + 6, y: groundY + 2, color: '#FFFFFF', life: 0, maxLife: 0.28, angle: 0.35, scale: 1.15 });
        } else if (p.abilityEffect === 'stun' || p.abilityEffect === 'shield_bash') {
          shockRings.push({ x: enemyBaseX, y: groundY - 8, r: 8, maxR: 92, alpha: 0.9, color: '#FDE047' });
        }
      }

      // Enemy strike impulse
      if (p.enemyPulse !== lastEnemyRef.current) {
        lastEnemyRef.current = p.enemyPulse;
        enemyLunge = 1;
        playerFlash = 1;
        playerRecoil = 0.8;
        shake = Math.max(shake, 9);
        floats.push({
          x: playerBaseX + (Math.random() - 0.5) * 28,
          y: groundY - 62,
          vx: -18,
          vy: -76,
          text: `-${p.enemyDamage.toLocaleString()}`,
          color: '#FB7185',
          life: 0,
          maxLife: 0.72,
          scale: 1.12,
        });
      }

      if (hitstop > 0) {
        hitstop -= rawDt;
      } else {
        t += rawDt;
        playerLunge *= Math.pow(0.0018, rawDt);
        enemyLunge *= Math.pow(0.0018, rawDt);
        playerRecoil *= Math.pow(0.004, rawDt);
        enemyRecoil *= Math.pow(0.004, rawDt);
      }
      playerFlash *= Math.pow(0.001, rawDt);
      enemyFlash *= Math.pow(0.001, rawDt);

      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        shake *= Math.pow(0.035, rawDt);
      } else {
        shake = 0;
      }

      // Arena sky base gradient
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, p.arena.bgTop);
      sky.addColorStop(1, p.arena.bgBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Painted colosseum key art tinted by current arena colors
      if (bgImgRef.current) {
        drawCover(ctx, bgImgRef.current, width, height, 0.78);
      }
      const tint = ctx.createLinearGradient(0, 0, 0, height);
      tint.addColorStop(0, `${p.arena.bgTop}88`);
      tint.addColorStop(0.55, `${p.arena.accent}1E`);
      tint.addColorStop(1, `${p.arena.floorColor}BB`);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, width, height);

      // Warm torchlight pools flanking the combat stage
      const leftTorch = ctx.createRadialGradient(width * 0.12, groundY - 24, 6, width * 0.12, groundY - 24, 140);
      leftTorch.addColorStop(0, `rgba(251,146,60,${0.24 + Math.sin(t * 9) * 0.04})`);
      leftTorch.addColorStop(1, 'rgba(251,146,60,0)');
      ctx.fillStyle = leftTorch;
      ctx.fillRect(0, 0, width * 0.4, height);

      const rightTorch = ctx.createRadialGradient(width * 0.88, groundY - 24, 6, width * 0.88, groundY - 24, 140);
      rightTorch.addColorStop(0, `rgba(251,146,60,${0.24 + Math.cos(t * 8.4) * 0.04})`);
      rightTorch.addColorStop(1, 'rgba(251,146,60,0)');
      ctx.fillStyle = rightTorch;
      ctx.fillRect(width * 0.6, 0, width * 0.4, height);

      // Stone combat deck bevel line
      const floorTop = groundY + 42;
      ctx.fillStyle = 'rgba(8,11,16,0.52)';
      ctx.fillRect(0, floorTop, width, height - floorTop);
      const deckGrad = ctx.createLinearGradient(0, floorTop, width, floorTop);
      deckGrad.addColorStop(0, 'rgba(232,184,75,0)');
      deckGrad.addColorStop(0.5, `${p.arena.accent}99`);
      deckGrad.addColorStop(1, 'rgba(232,184,75,0)');
      ctx.fillStyle = deckGrad;
      ctx.fillRect(0, floorTop, width, 2);

      // Persistent fading ground cracks
      for (let i = cracks.length - 1; i >= 0; i--) {
        const c = cracks[i];
        c.alpha -= rawDt * 0.35;
        if (c.alpha <= 0) {
          cracks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.strokeStyle = `rgba(10,12,16,${c.alpha})`;
        ctx.lineWidth = 2.4;
        for (let r = 0; r < 5; r++) {
          const a = (Math.PI * 2 * r) / 5 + c.seed;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * c.size * 0.55, Math.sin(a) * c.size * 0.22);
          ctx.lineTo(Math.cos(a + 0.2) * c.size, Math.sin(a) * c.size * 0.3);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Shockwave rings
      for (let i = shockRings.length - 1; i >= 0; i--) {
        const sr = shockRings[i];
        sr.r += (sr.maxR - sr.r) * Math.min(1, rawDt * 9) + 180 * rawDt;
        sr.alpha -= rawDt * 2.2;
        if (sr.alpha <= 0) {
          shockRings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = sr.color;
        ctx.globalAlpha = sr.alpha;
        ctx.lineWidth = 4 * sr.alpha + 1;
        ctx.beginPath();
        ctx.ellipse(sr.x, sr.y, sr.r, sr.r * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Player & Opponent Duelists
      const enemyArchetype: WeaponArchetype = p.opponent.weaponArchetype;

      drawFighter(
        playerX,
        groundY,
        '#1F2937',
        '#E8B84B',
        p.equipped.aura.secondaryColor,
        true,
        playerFlash,
        p.equipped.aura.color,
        0,
        p.victoryState === 'loss' ? -1.3 : 0,
        playerLunge,
        playerRecoil,
        p.equipped.weapon.archetype,
        p.equipped.material.color,
        p.equipped.material.highlight,
        Boolean(p.equipped.isEvolved),
        false,
      );

      drawFighter(
        enemyX,
        groundY,
        p.opponent.bodyColor,
        p.opponent.trimColor,
        '#3B1822',
        false,
        enemyFlash,
        p.arena.accent,
        p.victoryState === 'fighting' ? p.enemyTelegraph : 0,
        p.victoryState === 'win' ? 1.3 : 0,
        enemyLunge,
        enemyRecoil,
        enemyArchetype,
        p.opponent.trimColor,
        '#F1ECE1',
        false,
        p.isStunned && p.victoryState === 'fighting',
      );

      // Life-steal siphon orbs arcing enemy -> player
      for (let i = siphons.length - 1; i >= 0; i--) {
        const o = siphons[i];
        o.t += rawDt * 2.6;
        if (o.t >= 1) {
          siphons.splice(i, 1);
          continue;
        }
        if (o.t < 0) continue;
        const ox = o.x + (o.tx - o.x) * o.t;
        const oy = o.y + (o.ty - o.y) * o.t - Math.sin(o.t * Math.PI) * 58;
        ctx.save();
        ctx.fillStyle = o.color;
        ctx.beginPath();
        ctx.arc(ox, oy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ox, oy, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Layered crescent slash arcs
      for (let i = slashes.length - 1; i >= 0; i--) {
        const s = slashes[i];
        s.life += rawDt;
        if (s.life >= s.maxLife) {
          slashes.splice(i, 1);
          continue;
        }
        const alpha = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.scale(s.scale, s.scale);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 12 * alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, 54 + (1 - alpha) * 18, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4.5 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, 56 + (1 - alpha) * 18, -Math.PI * 0.38, Math.PI * 0.38);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += rawDt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.vy += pt.gravity * rawDt;
        pt.x += pt.vx * rawDt;
        pt.y += pt.vy * rawDt;
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = pt.color;
        if (pt.shape === 'heart') {
          drawHeart(pt.x, pt.y, pt.size);
        } else if (pt.shape === 'spark') {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(Math.atan2(pt.vy, pt.vx));
          ctx.fillRect(-pt.size * 2, -pt.size * 0.4, pt.size * 4, pt.size * 0.8);
        } else if (pt.shape === 'rock') {
          ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * (pt.shape === 'ember' ? alpha : 1), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Floating damage numbers
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i];
        f.life += rawDt;
        if (f.life >= f.maxLife) {
          floats.splice(i, 1);
          continue;
        }
        f.x += f.vx * rawDt;
        f.y += f.vy * rawDt;
        f.vy *= Math.pow(0.2, rawDt);
        const alpha = 1 - Math.pow(f.life / f.maxLife, 1.9);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = `800 ${Math.round(22 * f.scale)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#080B10';
        ctx.lineWidth = 5.5;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      ctx.restore();
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="arena-canvas"
      className={`block h-full w-full ${className}`}
    />
  );
}
