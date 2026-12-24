import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Clock,
  Coins,
  FastForward,
  FlaskConical,
  Gem,
  Lock,
  Shield,
  Sparkles,
  Sword,
  Trash2,
} from 'lucide-react';
import { AURAS, CRATES, MATERIALS, TIER_COLORS, WEAPONS } from '../game/catalog';
import { soundEngine } from '../game/audio';
import {
  canEvolveItem,
  canStoreItem,
  formatCooldown,
  formatOdds,
  getCrateCooldownRemainingMs,
  getEffectiveLuck,
  getEvoForItem,
  getItemActiveAbility,
  getItemDisplayName,
  hasAnyCrateOnCooldown,
  isCrateReady,
  rollCombination,
  rollCrateDrop,
} from '../game/rules';
import { CrateDef, CrateOpenResult, MAX_STORAGE_SLOTS, RolledItem, SaveState } from '../game/types';
import { RollCanvas } from './RollCanvas';
import { WeaponArtwork } from './WeaponArtwork';

interface ForgeViewProps {
  save: SaveState;
  onRollComplete: (item: RolledItem, usedGolden: boolean) => void;
  onCrateOpened: (result: CrateOpenResult, openedAt: number) => void;
  onUseDaySkipPotion: () => void;
  onEquipPending: (item: RolledItem) => void;
  onStorePending: (item: RolledItem, replaceIndex?: number) => void;
  onSellPending: (item: RolledItem) => void;
  onEquipStored: (index: number) => void;
  onSellStored: (index: number) => void;
  onEvolveEquipped: () => void;
  onEvolveStored: (index: number) => void;
  onGoArena: () => void;
}

type RollPhase = 'idle' | 'weapon' | 'material' | 'aura' | 'reveal';

const FORGE_BG = '/src/assets/images/forge_chamber_bg_1798084869058.jpg';

const CRATE_SHORT_NAME: Record<CrateDef['id'], string> = {
  standard: 'Standard',
  gold: 'Gold',
  black: 'Black',
  ultra: 'Ultra',
  singularity: 'Singularity',
};

function MiniCrateIcon({ crate, ready }: { crate: CrateDef; ready: boolean }) {
  const seam = ready ? crate.accentColor : '#334155';
  return (
    <svg viewBox="0 0 40 34" className={`h-7 w-8 shrink-0 ${ready ? '' : 'opacity-50 grayscale-[0.4]'}`} aria-hidden="true">
      <rect x="4" y="14" width="32" height="17" rx="3" fill={crate.color} stroke="#07090D" strokeWidth="2" />
      <path d="M3 14 Q6 5 20 5 Q34 5 37 14 Z" fill={crate.color} stroke="#07090D" strokeWidth="2" />
      <rect x="4" y="13" width="32" height="3" fill={seam} />
      <rect x="10" y="6" width="3.5" height="25" fill={crate.trimColor} stroke="#07090D" strokeWidth="1" />
      <rect x="26.5" y="6" width="3.5" height="25" fill={crate.trimColor} stroke="#07090D" strokeWidth="1" />
      <circle cx="20" cy="14.5" r="3.4" fill={crate.trimColor} stroke="#07090D" strokeWidth="1.2" />
      {ready && <circle cx="20" cy="14.5" r="1.4" fill={seam} />}
    </svg>
  );
}

export function ForgeView({
  save,
  onRollComplete,
  onCrateOpened,
  onUseDaySkipPotion,
  onEquipPending,
  onStorePending,
  onSellPending,
  onEquipStored,
  onSellStored,
  onEvolveEquipped,
  onEvolveStored,
  onGoArena,
}: ForgeViewProps) {
  const [phase, setPhase] = useState<RollPhase>('idle');
  const [now, setNow] = useState(() => Date.now());
  const [pendingItem, setPendingItem] = useState<RolledItem | null>(null);
  const [pendingCrateResult, setPendingCrateResult] = useState<CrateOpenResult | null>(null);
  const [rollingCrate, setRollingCrate] = useState<CrateDef | null>(null);
  const [recentRolls, setRecentRolls] = useState<RolledItem[]>([]);
  const [pulseKey, setPulseKey] = useState(0);
  const [replaceMode, setReplaceMode] = useState(false);

  // Rapidly cycling preview values during roll animation
  const [spinWeaponName, setSpinWeaponName] = useState(save.equipped.weapon.name);
  const [spinMatName, setSpinMatName] = useState(save.equipped.material.name);
  const [spinMatColor, setSpinMatColor] = useState(save.equipped.material.color);
  const [spinAuraName, setSpinAuraName] = useState(save.equipped.aura.name);
  const [spinAuraColor, setSpinAuraColor] = useState(save.equipped.aura.color);

  const timersRef = useRef<number[]>([]);
  const targetItemRef = useRef<RolledItem | null>(null);
  const targetCrateRef = useRef<CrateOpenResult | null>(null);
  const usedGoldenRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const isRolling = phase === 'weapon' || phase === 'material' || phase === 'aura';
  const readyCount = CRATES.filter((c) => isCrateReady(c, save.crateLastOpenedAt[c.id], now)).length;
  const anyCooling = hasAnyCrateOnCooldown(save.crateLastOpenedAt, now);

  const finishRollNow = () => {
    clearTimers();
    const rolled = targetItemRef.current;
    const crateDrop = targetCrateRef.current;
    if (!rolled) return;

    setSpinWeaponName(rolled.weapon.name);
    setSpinMatName(rolled.material.name);
    setSpinMatColor(rolled.material.color);
    setSpinAuraName(rolled.aura.name);
    setSpinAuraColor(rolled.aura.color);
    setPhase('reveal');
    setPendingItem(rolled);
    setPendingCrateResult(crateDrop);
    setRollingCrate(null);
    setRecentRolls((prev) => [rolled, ...prev].slice(0, 5));
    setReplaceMode(false);
    setPulseKey((k) => k + 1);

    if (crateDrop) {
      const revealTier =
        crateDrop.crate.id === 'singularity'
          ? 'Secret'
          : crateDrop.crate.id === 'ultra'
            ? 'Mythic'
            : crateDrop.crate.id === 'black'
              ? 'Epic'
              : rolled.tier;
      soundEngine.playReveal(revealTier);
      const openedAt = Date.now();
      setNow(openedAt);
      onCrateOpened(crateDrop, openedAt);
    } else {
      soundEngine.playReveal(rolled.tier);
      onRollComplete(rolled, usedGoldenRef.current);
    }
  };

  const runRollAnimation = (rolled: RolledItem, crateDef: CrateDef | null) => {
    const weaponPool = [...WEAPONS, ...save.customWeapons];
    const auraPool = [...AURAS, ...save.customAuras];

    setRollingCrate(crateDef);
    setPhase('weapon');
    soundEngine.playClick();

    // Stage 1: Weapon roll (anvil strike on lock)
    let step = 0;
    const weaponInterval = () => {
      step++;
      const w = weaponPool[Math.floor(Math.random() * weaponPool.length)];
      setSpinWeaponName(w.name);
      soundEngine.playRollTick(step);
      if (step < 10) {
        timersRef.current.push(window.setTimeout(weaponInterval, 54 + step * 6));
      } else {
        setSpinWeaponName(rolled.weapon.name);
        setPulseKey((k) => k + 1);
        soundEngine.playAnvilStrike();
        setPhase('material');
        matStage(0);
      }
    };

    // Stage 2: Material roll (steam quench on lock)
    const matStage = (mStep: number) => {
      const m = MATERIALS[Math.floor(Math.random() * MATERIALS.length)];
      setSpinMatName(m.name);
      setSpinMatColor(m.color);
      soundEngine.playRollTick(mStep + 3);
      if (mStep < 9) {
        timersRef.current.push(window.setTimeout(() => matStage(mStep + 1), 56 + mStep * 7));
      } else {
        setSpinMatName(rolled.material.name);
        setSpinMatColor(rolled.material.color);
        setPulseKey((k) => k + 1);
        soundEngine.playQuench();
        soundEngine.playRiser();
        setPhase('aura');
        auraStage(0);
      }
    };

    // Stage 3: Aura roll (dramatic awakening)
    const auraStage = (aStep: number) => {
      const a = auraPool[Math.floor(Math.random() * auraPool.length)];
      setSpinAuraName(a.name);
      setSpinAuraColor(a.color);
      soundEngine.playRollTick(aStep + 6);
      if (aStep < 12) {
        timersRef.current.push(window.setTimeout(() => auraStage(aStep + 1), 58 + aStep * 8));
      } else {
        finishRollNow();
      }
    };

    weaponInterval();
  };

  const triggerCrateOpen = (crate: CrateDef) => {
    if (isRolling || pendingItem) return;
    const currentNow = Date.now();
    setNow(currentNow);
    if (!isCrateReady(crate, save.crateLastOpenedAt[crate.id], currentNow)) return;

    clearTimers();
    setPendingItem(null);
    setPendingCrateResult(null);
    setReplaceMode(false);
    usedGoldenRef.current = false;

    const drop = rollCrateDrop(crate, save.customWeapons, save.customAuras, save.permLuckLevel, save.activeBuff);
    targetItemRef.current = drop.item;
    targetCrateRef.current = drop;
    runRollAnimation(drop.item, crate);
  };

  const triggerGoldenRoll = () => {
    if (isRolling || pendingItem || save.luckyRolls <= 0) return;

    clearTimers();
    setPendingItem(null);
    setPendingCrateResult(null);
    setReplaceMode(false);
    usedGoldenRef.current = true;

    const luck = getEffectiveLuck(save, true);
    const rolled = rollCombination(save.customWeapons, save.customAuras, luck);
    targetItemRef.current = rolled;
    targetCrateRef.current = null;
    runRollAnimation(rolled, null);
  };

  const currentLuck = getEffectiveLuck(save, false);
  const displayItem = pendingItem ?? save.equipped;
  const activeTier = pendingItem ? pendingItem.tier : save.equipped.tier;
  const canvasAccent = isRolling
    ? phase === 'aura'
      ? spinAuraColor
      : phase === 'material'
        ? spinMatColor
        : rollingCrate
          ? rollingCrate.accentColor
          : '#E8B84B'
    : pendingItem
      ? pendingItem.aura.color
      : save.equipped.aura.color;
  const canvasSecondary = isRolling
    ? rollingCrate
      ? rollingCrate.trimColor
      : '#F5D276'
    : pendingItem
      ? pendingItem.aura.secondaryColor
      : save.equipped.aura.secondaryColor;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_332px]">
      {/* Primary Forge Chamber */}
      <section className="forge-plate flex flex-col overflow-hidden rounded-xl">
        {/* Top Engraved Readout Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8B84B]/18 bg-[#0C1017]/90 px-5 py-2.5 text-xs md:text-sm">
          <div className="flex flex-wrap items-center gap-2 text-[#CFC8B9]">
            <span className="font-semibold text-[#F8F3E6]">Luck {currentLuck.toFixed(2)}x</span>
            <span className="text-[#E8B84B]/45" aria-hidden="true">·</span>
            <span className="font-mono-num text-[#F5D276]">
              Crates {readyCount}/{CRATES.length} ready
            </span>
            <span className="text-[#E8B84B]/45" aria-hidden="true">·</span>
            <span className="font-mono-num">Opened {save.totalCratesOpened.toLocaleString()}</span>
            {save.activeBuff && save.activeBuff.remainingRolls > 0 && (
              <>
                <span className="text-[#E8B84B]/45" aria-hidden="true">·</span>
                <span className="font-medium text-[#F5D276]">
                  {save.activeBuff.name} ({save.activeBuff.remainingRolls} left)
                </span>
              </>
            )}
          </div>
          <div className="text-xs text-[#A5A095]">
            Best <strong className="font-mono-num text-[#F5D276]">1 in {formatOdds(save.bestRarity)}</strong>
          </div>
        </div>

        {/* Live Canvas Forge Chamber */}
        <div className="relative h-[340px] w-full md:h-[385px]">
          <RollCanvas
            mode={isRolling ? 'rolling' : pendingItem ? 'reveal' : 'idle'}
            stage={phase}
            accentColor={canvasAccent}
            secondaryColor={canvasSecondary}
            aura={displayItem.aura}
            tier={activeTier}
            pulseKey={pulseKey}
            backdropSrc={FORGE_BG}
          />

          {/* Centered Overlay Stage Visual */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            {isRolling ? (
              <div className={`space-y-3.5 ${phase === 'aura' ? 'animate-forge-anticipate' : ''}`}>
                {rollingCrate && (
                  <div
                    className="text-[11px] font-bold tracking-[0.26em] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                    style={{ color: rollingCrate.accentColor }}
                  >
                    Opening {rollingCrate.name} · {rollingCrate.luckMultiplier}x Luck
                  </div>
                )}
                <div className="text-xs font-bold tracking-[0.28em] text-[#F5D276] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                  {phase === 'weapon' ? 'STEP I · SHAPING WEAPON' : phase === 'material' ? 'STEP II · QUENCHING METAL' : 'STEP III · AWAKENING AURA'}
                </div>
                <div className="space-y-1.5 drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]">
                  <div
                    className={`font-display text-2xl font-bold transition-transform md:text-4xl ${phase === 'weapon' ? 'scale-105 text-white' : 'text-[#F5D276]'}`}
                  >
                    {spinWeaponName}
                  </div>
                  <div
                    className={`text-lg font-bold transition-transform md:text-2xl ${phase === 'material' ? 'scale-105' : ''}`}
                    style={{ color: phase === 'weapon' ? '#707A8C' : spinMatColor }}
                  >
                    {phase === 'weapon' ? 'Heating crucible...' : spinMatName}
                  </div>
                  <div
                    className={`text-base font-bold transition-transform md:text-xl ${phase === 'aura' ? 'scale-110' : ''}`}
                    style={{ color: phase === 'aura' ? spinAuraColor : '#707A8C' }}
                  >
                    {phase === 'aura' ? spinAuraName : 'Binding essence...'}
                  </div>
                </div>
              </div>
            ) : pendingItem ? (
              <div className="animate-forge-reveal flex flex-col items-center">
                <div
                  className="mb-1 text-xs font-bold tracking-[0.24em] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                  style={{ color: pendingCrateResult ? pendingCrateResult.crate.accentColor : TIER_COLORS[pendingItem.tier] }}
                >
                  {pendingCrateResult ? `${pendingCrateResult.crate.name.toUpperCase()} · ` : ''}
                  {pendingItem.tier.toUpperCase()}
                  {pendingItem.aura.indieRef ? ` · ${pendingItem.aura.indieRef.toUpperCase()}` : ''}
                </div>
                <WeaponArtwork
                  archetype={pendingItem.weapon.archetype}
                  material={pendingItem.material}
                  aura={pendingItem.aura}
                  isEvolved={pendingItem.isEvolved}
                  size={146}
                  className="drop-shadow-[0_12px_24px_rgba(0,0,0,0.75)]"
                />
                <h2 className="font-display mt-0.5 text-2xl font-bold text-[#FFF9E8] drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)] md:text-3xl">
                  {getItemDisplayName(pendingItem)}
                </h2>
                <div
                  className="text-sm font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] md:text-base"
                  style={{ color: pendingItem.aura.color }}
                >
                  Aura: {pendingItem.aura.name}
                </div>
                <div className="font-mono-num mt-1 text-lg font-extrabold text-[#F5D276] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] md:text-2xl">
                  1 in {formatOdds(pendingItem.totalRarity)}
                </div>
                <div className="mt-0.5 text-xs text-[#E4DEC9] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                  DMG <strong className="font-mono-num text-white">{pendingItem.damage.toLocaleString()}</strong>
                  <span className="mx-2 text-[#E8B84B]/50" aria-hidden="true">·</span>
                  Sell <strong className="font-mono-num text-[#F5D276]">{pendingItem.sellValue.toLocaleString()}g</strong>
                  {getEvoForItem(pendingItem) && (
                    <>
                      <span className="mx-2 text-[#E8B84B]/50" aria-hidden="true">·</span>
                      <strong className="text-[#2DD4BF]">Evo Ready</strong>
                    </>
                  )}
                </div>
                {getItemActiveAbility(pendingItem) && (
                  <div
                    className="mt-1 text-xs font-semibold drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                    style={{ color: getItemActiveAbility(pendingItem)!.color }}
                  >
                    Ability: {getItemActiveAbility(pendingItem)!.name} — {getItemActiveAbility(pendingItem)!.description}
                  </div>
                )}
                {pendingItem.aura.flavor && (
                  <p className="mt-1 max-w-md text-xs italic text-[#C5C0B2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                    “{pendingItem.aura.flavor}”
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <WeaponArtwork
                  archetype={save.equipped.weapon.archetype}
                  material={save.equipped.material}
                  aura={save.equipped.aura}
                  isEvolved={save.equipped.isEvolved}
                  size={154}
                  className="drop-shadow-[0_12px_24px_rgba(0,0,0,0.78)]"
                />
                <div className="mt-1.5 text-xs font-semibold tracking-[0.2em] uppercase text-[#B5AFA0] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                  {save.equipped.isEvolved ? 'Evolved Relic' : 'Equipped Relic'}
                </div>
                <div className="font-display text-xl font-bold text-[#FAF4E4] drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)] md:text-2xl">
                  {getItemDisplayName(save.equipped)}
                </div>
                <div className="text-sm font-semibold drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]" style={{ color: save.equipped.aura.color }}>
                  {save.equipped.aura.name}
                  <span className="mx-2 text-[#808694]" aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#F5D276]">1 in {formatOdds(save.equipped.totalRarity)}</span>
                </div>
                {getItemActiveAbility(save.equipped) && (
                  <div
                    className="mt-1 text-xs font-semibold drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                    style={{ color: getItemActiveAbility(save.equipped)!.color }}
                  >
                    {getItemActiveAbility(save.equipped)!.name}
                  </div>
                )}
              </div>
            )}
          </div>

          {isRolling && (
            <button
              type="button"
              onClick={finishRollNow}
              className="forge-btn-iron absolute right-4 bottom-4 flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <FastForward className="h-3.5 w-3.5" />
              Skip
            </button>
          )}
        </div>

        {/* Action Bar: Reveal Choices OR Timed Crate Roll Selector */}
        <div className="border-t border-[#E8B84B]/18 bg-[#0E131B] px-4 py-3.5 md:px-5">
          {pendingItem && !isRolling ? (
            <div className="space-y-3">
              {pendingCrateResult && (
                <div className="mx-auto flex max-w-md flex-wrap items-center justify-center gap-3 text-xs font-bold">
                  <span className="forge-well font-mono-num flex items-center gap-1.5 rounded px-3 py-1 text-[#F5D276]">
                    <Coins className="h-3.5 w-3.5" />+{pendingCrateResult.goldEarned.toLocaleString()}g
                  </span>
                  <span className="forge-well font-mono-num flex items-center gap-1.5 rounded px-3 py-1 text-[#2DD4BF]">
                    <Gem className="h-3.5 w-3.5" />+{pendingCrateResult.shardsEarned}{' '}
                    {pendingCrateResult.shardsEarned === 1 ? 'Shard' : 'Shards'}
                  </span>
                  {pendingCrateResult.rollsEarned > 0 && (
                    <span className="forge-well font-mono-num flex items-center gap-1.5 rounded px-3 py-1 text-[#38BDF8]">
                      <Sparkles className="h-3.5 w-3.5" />+{pendingCrateResult.rollsEarned} Golden{' '}
                      {pendingCrateResult.rollsEarned === 1 ? 'Roll' : 'Rolls'}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onEquipPending(pendingItem);
                    setPendingItem(null);
                    setPendingCrateResult(null);
                    setReplaceMode(false);
                  }}
                  className="forge-btn-gold flex cursor-pointer items-center gap-2 rounded-md px-6 py-2.5 text-sm font-bold whitespace-nowrap shrink-0"
                >
                  <Sword className="h-4 w-4" />
                  Equip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (canStoreItem(save.storage)) {
                      onStorePending(pendingItem);
                      setPendingItem(null);
                      setPendingCrateResult(null);
                      setReplaceMode(false);
                    } else {
                      setReplaceMode((prev) => !prev);
                    }
                  }}
                  className="forge-btn-iron flex cursor-pointer items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <Archive className="h-4 w-4 text-[#E8B84B]" />
                  {canStoreItem(save.storage) ? `Store (${save.storage.length}/${MAX_STORAGE_SLOTS})` : 'Storage Full · Replace'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSellPending(pendingItem);
                    setPendingItem(null);
                    setPendingCrateResult(null);
                    setReplaceMode(false);
                  }}
                  className="forge-btn-iron flex cursor-pointer items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold text-[#F5D276] whitespace-nowrap shrink-0"
                >
                  <Coins className="h-4 w-4" />
                  Sell (+{pendingItem.sellValue.toLocaleString()}g)
                </button>
              </div>
              {replaceMode && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs text-[#CFC8B9]">
                  <span>Pick a slot to replace (old item is sold):</span>
                  {save.storage.map((s, idx) => (
                    <button
                      key={s.uid}
                      type="button"
                      onClick={() => {
                        onStorePending(pendingItem, idx);
                        setPendingItem(null);
                        setPendingCrateResult(null);
                        setReplaceMode(false);
                      }}
                      className="forge-btn-iron cursor-pointer rounded px-3 py-1.5 font-medium"
                    >
                      Slot {idx + 1}: {s.weapon.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* 5 Timed Crate Roll Buttons (replacing normal rolling) */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                {CRATES.map((crate) => {
                  const remaining = getCrateCooldownRemainingMs(crate, save.crateLastOpenedAt[crate.id], now);
                  const ready = remaining <= 0;
                  const pct = ready ? 100 : Math.max(3, Math.min(100, ((crate.cooldownMs - remaining) / crate.cooldownMs) * 100));

                  return (
                    <button
                      key={crate.id}
                      type="button"
                      disabled={isRolling || !ready}
                      onClick={() => triggerCrateOpen(crate)}
                      className={`group relative flex flex-col items-center gap-1 overflow-hidden rounded-lg border px-2 py-2 text-center transition-all ${
                        ready && !isRolling
                          ? 'cursor-pointer bg-[#141A25] hover:-translate-y-0.5 hover:bg-[#1A2230]'
                          : 'cursor-not-allowed border-white/8 bg-[#0A0E14] opacity-80'
                      }`}
                      style={
                        ready
                          ? {
                              borderColor: `${crate.accentColor}88`,
                              boxShadow: `inset 0 1px 0 rgba(255,245,215,0.12), 0 0 16px -8px ${crate.accentColor}99`,
                            }
                          : undefined
                      }
                    >
                      <MiniCrateIcon crate={crate} ready={ready} />
                      <div className="font-display text-xs font-bold leading-tight text-[#F8F3E6]">
                        {CRATE_SHORT_NAME[crate.id]}
                      </div>
                      <div className="font-mono-num text-[10px] font-bold" style={{ color: ready ? crate.accentColor : '#7E8799' }}>
                        {crate.luckMultiplier}x · {crate.cooldownLabel.replace('Every ', '')}
                      </div>
                      {ready ? (
                        <div
                          className="mt-0.5 w-full rounded py-0.5 text-[10px] font-extrabold tracking-wide uppercase text-[#090C11]"
                          style={{ backgroundColor: crate.accentColor }}
                        >
                          {isRolling && rollingCrate?.id === crate.id ? 'Rolling...' : 'Open'}
                        </div>
                      ) : (
                        <div className="mt-0.5 flex w-full items-center justify-center gap-1 rounded bg-black/45 py-0.5 text-[10px] font-bold text-[#9CA6B8]">
                          <Lock className="h-2.5 w-2.5 shrink-0" />
                          <span className="font-mono-num" data-testid={`cooldown-${crate.id}`}>
                            {formatCooldown(remaining)}
                          </span>
                        </div>
                      )}
                      <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-black/50">
                        <div
                          className="h-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: ready ? crate.accentColor : '#475569' }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Secondary Forge Controls: Day-Skip Potion, Golden Roll Token, Fight */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={isRolling || save.daySkipPotions <= 0 || !anyCooling}
                  onClick={onUseDaySkipPotion}
                  className="forge-btn-teal flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-extrabold tracking-wide uppercase disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-[#F5D0FE]" />
                  <Clock className="h-3.5 w-3.5" />
                  Skip 1 Day ({save.daySkipPotions})
                </button>
                <button
                  type="button"
                  disabled={isRolling || save.luckyRolls <= 0}
                  onClick={triggerGoldenRoll}
                  className="forge-btn-gold flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Golden Roll ({save.luckyRolls})
                </button>
                <button
                  type="button"
                  onClick={onGoArena}
                  className="forge-btn-crimson flex cursor-pointer items-center gap-1.5 rounded-md px-5 py-2 text-xs font-bold tracking-wide whitespace-nowrap shrink-0"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Fight
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Compact Recent Forges History Strip */}
        {recentRolls.length > 0 && (
          <div className="border-t border-white/6 bg-[#090C12] px-5 py-2">
            <div className="flex items-center gap-2 overflow-x-auto text-xs">
              <span className="shrink-0 text-[11px] font-semibold tracking-wider uppercase text-[#7E8594]">Recent</span>
              {recentRolls.map((r) => (
                <div
                  key={r.uid}
                  className="forge-well flex shrink-0 items-center gap-2 rounded px-2.5 py-1 whitespace-nowrap"
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.aura.color }} />
                  <span className="font-medium text-[#ECE6D8]">{r.weapon.name}</span>
                  <span className="font-mono-num text-[11px] text-[#E8B84B]">1/{formatOdds(r.totalRarity)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Right Column: Equipped + 3 Storage Slots */}
      <aside className="flex flex-col gap-5">
        <div className="forge-plate rounded-xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#F8F3E6]">Equipped</h3>
            <span className="font-mono-num text-xs font-bold text-[#F5D276]">
              {save.equipped.damage.toLocaleString()} DMG
            </span>
          </div>
          <div className="flex items-center gap-3.5">
            <div className="forge-well shrink-0 rounded-lg p-1.5">
              <WeaponArtwork
                archetype={save.equipped.weapon.archetype}
                material={save.equipped.material}
                aura={save.equipped.aura}
                isEvolved={save.equipped.isEvolved}
                size={68}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold text-[#F8F3E6]">
                {getItemDisplayName(save.equipped)}
              </div>
              <div className="truncate text-xs font-semibold" style={{ color: save.equipped.aura.color }}>
                {save.equipped.aura.name}
              </div>
              <div className="font-mono-num mt-1 text-xs text-[#9CA3B2]">
                1 in {formatOdds(save.equipped.totalRarity)}
              </div>
            </div>
          </div>
          {getItemActiveAbility(save.equipped) && (
            <div className="forge-well mt-3 rounded px-2.5 py-1.5 text-[11px]">
              <span className="font-semibold" style={{ color: getItemActiveAbility(save.equipped)!.color }}>
                {getItemActiveAbility(save.equipped)!.name}:
              </span>{' '}
              <span className="text-[#B8B2A3]">{getItemActiveAbility(save.equipped)!.description}</span>
            </div>
          )}
          {(() => {
            const evo = getEvoForItem(save.equipped);
            if (!evo) return null;
            const ready = canEvolveItem(save.equipped, save.evoShards);
            return (
              <button
                type="button"
                disabled={!ready}
                onClick={onEvolveEquipped}
                className="forge-btn-teal mt-3 w-full cursor-pointer rounded-md py-2 text-xs font-bold disabled:cursor-not-allowed"
              >
                Evolve → {evo.evolvedName} ({evo.shardCost} Shards)
              </button>
            );
          })()}
        </div>

        <div className="forge-plate rounded-xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#F8F3E6]">Storage</h3>
            <span className="font-mono-num text-xs text-[#A5A095]">
              {save.storage.length} / {MAX_STORAGE_SLOTS}
            </span>
          </div>

          <div className="space-y-3">
            {Array.from({ length: MAX_STORAGE_SLOTS }).map((_, idx) => {
              const item = save.storage[idx];
              if (!item) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="forge-well flex h-[78px] items-center justify-center rounded-lg border-dashed text-xs text-[#6B7280]"
                  >
                    Empty Slot {idx + 1}
                  </div>
                );
              }
              const evo = getEvoForItem(item);
              const ab = getItemActiveAbility(item);
              return (
                <div key={item.uid} className="forge-well rounded-lg p-2.5">
                  <div className="flex items-center gap-3">
                    <WeaponArtwork
                      archetype={item.weapon.archetype}
                      material={item.material}
                      aura={item.aura}
                      isEvolved={item.isEvolved}
                      size={52}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-[#F1ECE1]">
                        {getItemDisplayName(item)}
                      </div>
                      <div className="truncate text-[11px] font-medium" style={{ color: item.aura.color }}>
                        {item.aura.name} · <span className="font-mono-num text-[#F5D276]">{item.damage} DMG</span>
                      </div>
                      <div className="font-mono-num text-[11px] text-[#8D95A5]">
                        1 in {formatOdds(item.totalRarity)}
                        {ab ? ` · ${ab.name}` : ''}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => onEquipStored(idx)}
                        aria-label={`Equip ${item.weapon.name}`}
                        className="forge-btn-gold cursor-pointer rounded px-2.5 py-1 text-[11px] font-bold"
                      >
                        Equip
                      </button>
                      <button
                        type="button"
                        onClick={() => onSellStored(idx)}
                        aria-label={`Sell ${item.weapon.name} for ${item.sellValue} gold`}
                        className="forge-btn-iron flex cursor-pointer items-center justify-center gap-1 rounded px-2 py-1 text-[11px] text-[#A8B0BF] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3 w-3" />
                        {item.sellValue}g
                      </button>
                    </div>
                  </div>
                  {evo && (
                    <button
                      type="button"
                      disabled={!canEvolveItem(item, save.evoShards)}
                      onClick={() => onEvolveStored(idx)}
                      className="forge-btn-teal mt-2 w-full cursor-pointer rounded py-1 text-[11px] font-bold disabled:cursor-not-allowed"
                    >
                      Evolve → {evo.evolvedName} ({evo.shardCost} Shards)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
