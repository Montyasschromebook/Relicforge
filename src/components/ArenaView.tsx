import { useCallback, useEffect, useRef, useState } from 'react';
import { Shield, Swords, Trophy } from 'lucide-react';
import { ARENAS, ARMOR_BY_ID } from '../game/catalog';
import { soundEngine } from '../game/audio';
import {
  applyTrophyDelta,
  BP_XP_LOSS,
  BP_XP_WIN,
  computeBattleRewardGold,
  computeStrikeDamage,
  formatOdds,
  getArenaForTrophies,
  getItemActiveAbility,
  getItemDisplayName,
  getNextArena,
  getPlayerMaxHp,
  pickRandomOpponent,
} from '../game/rules';
import { AbilityEffect, ArenaDef, OpponentTemplate, SaveState } from '../game/types';
import { ArenaCanvas } from './ArenaCanvas';

interface ArenaViewProps {
  save: SaveState;
  onBattleResult: (won: boolean, goldEarned: number, xpEarned: number, newTrophies: number, arenaChangedTo: ArenaDef | null) => void;
  onGoShop: () => void;
  onGoForge: () => void;
}

interface BattleSummary {
  won: boolean;
  goldEarned: number;
  xpEarned: number;
  trophyDelta: number;
  oldTrophies: number;
  newTrophies: number;
  opponentName: string;
  arenaName: string;
  promotedTo: ArenaDef | null;
  hitsLanded: number;
  maxCombo: number;
}

export function ArenaView({ save, onBattleResult, onGoShop, onGoForge }: ArenaViewProps) {
  const arena = getArenaForTrophies(save.trophies);
  const nextArena = getNextArena(save.trophies);
  const maxHp = getPlayerMaxHp(save.equippedArmorId);
  const armor = ARMOR_BY_ID[save.equippedArmorId];
  const activeAbility = getItemActiveAbility(save.equipped);

  const [inBattle, setInBattle] = useState(false);
  const [opponent, setOpponent] = useState<OpponentTemplate>(() => arena.opponents[0]);
  const [playerHp, setPlayerHp] = useState(maxHp);
  const [playerGhostHp, setPlayerGhostHp] = useState(maxHp);
  const [enemyHp, setEnemyHp] = useState(arena.opponents[0].hp);
  const [enemyGhostHp, setEnemyGhostHp] = useState(arena.opponents[0].hp);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [hitsLanded, setHitsLanded] = useState(0);
  const [strikePulse, setStrikePulse] = useState(0);
  const [strikeDamage, setStrikeDamage] = useState(0);
  const [strikeCrit, setStrikeCrit] = useState(false);
  const [abilityPulse, setAbilityPulse] = useState(0);
  const [abilityEffect, setAbilityEffect] = useState<AbilityEffect | null>(null);
  const [isBurning, setIsBurning] = useState(false);
  const [isStunned, setIsStunned] = useState(false);
  const [enemyPulse, setEnemyPulse] = useState(0);
  const [enemyDamageTaken, setEnemyDamageTaken] = useState(0);
  const [enemyTelegraph, setEnemyTelegraph] = useState(0);
  const [abilityBanner, setAbilityBanner] = useState<string | null>(null);
  const [victoryState, setVictoryState] = useState<'fighting' | 'win' | 'loss'>('fighting');
  const [summary, setSummary] = useState<BattleSummary | null>(null);

  const playerHpRef = useRef(playerHp);
  const enemyHpRef = useRef(enemyHp);
  const comboRef = useRef(combo);
  const maxComboRef = useRef(maxCombo);
  const hitsRef = useRef(hitsLanded);
  const finishedRef = useRef(false);
  const lastStrikeAtRef = useRef(0);
  const enemyElapsedRef = useRef(0);
  const burnTicksRef = useRef(0);
  const stunUntilRef = useRef(0);

  useEffect(() => {
    playerHpRef.current = playerHp;
    enemyHpRef.current = enemyHp;
    comboRef.current = combo;
    maxComboRef.current = maxCombo;
    hitsRef.current = hitsLanded;
  }, [playerHp, enemyHp, combo, maxCombo, hitsLanded]);

  // Smooth trailing damage ghost bars for classic fighting game readability
  useEffect(() => {
    const id = window.setTimeout(() => setPlayerGhostHp(playerHp), 220);
    return () => window.clearTimeout(id);
  }, [playerHp]);

  useEffect(() => {
    const id = window.setTimeout(() => setEnemyGhostHp(enemyHp), 220);
    return () => window.clearTimeout(id);
  }, [enemyHp]);

  const finishBattle = useCallback(
    (won: boolean, currentOpponent: OpponentTemplate) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setVictoryState(won ? 'win' : 'loss');
      setIsBurning(false);
      setIsStunned(false);
      const goldEarned = computeBattleRewardGold(arena, won);
      const xpEarned = won ? BP_XP_WIN : BP_XP_LOSS;
      const oldTrophies = save.trophies;
      const newTrophies = applyTrophyDelta(oldTrophies, arena, won);
      const newArena = getArenaForTrophies(newTrophies);
      const promotedTo = newArena.id > arena.id ? newArena : null;

      if (won) soundEngine.playVictory();
      else soundEngine.playDefeat();

      onBattleResult(won, goldEarned, xpEarned, newTrophies, promotedTo);
      setSummary({
        won,
        goldEarned,
        xpEarned,
        trophyDelta: newTrophies - oldTrophies,
        oldTrophies,
        newTrophies,
        opponentName: currentOpponent.name,
        arenaName: arena.name,
        promotedTo,
        hitsLanded: hitsRef.current,
        maxCombo: maxComboRef.current,
      });
    },
    [arena, onBattleResult, save.trophies],
  );

  const flashAbility = useCallback((label: string, effect: AbilityEffect | null = null) => {
    setAbilityBanner(label);
    if (effect) {
      setAbilityEffect(effect);
      setAbilityPulse((p) => p + 1);
    }
  }, []);

  useEffect(() => {
    if (!abilityBanner) return;
    const t = window.setTimeout(() => setAbilityBanner(null), 850);
    return () => window.clearTimeout(t);
  }, [abilityBanner]);

  const startFight = () => {
    const picked = pickRandomOpponent(arena);
    const hp = getPlayerMaxHp(save.equippedArmorId);
    finishedRef.current = false;
    enemyElapsedRef.current = 0;
    burnTicksRef.current = 0;
    stunUntilRef.current = 0;
    setOpponent(picked);
    setPlayerHp(hp);
    setPlayerGhostHp(hp);
    playerHpRef.current = hp;
    setEnemyHp(picked.hp);
    setEnemyGhostHp(picked.hp);
    enemyHpRef.current = picked.hp;
    setCombo(0);
    comboRef.current = 0;
    setMaxCombo(0);
    maxComboRef.current = 0;
    setHitsLanded(0);
    hitsRef.current = 0;
    setEnemyTelegraph(0);
    setIsBurning(false);
    setIsStunned(false);
    setAbilityBanner(null);
    setAbilityEffect(null);
    setVictoryState('fighting');
    setSummary(null);
    setInBattle(true);
    soundEngine.playClick();
  };

  const performStrike = useCallback(() => {
    if (!inBattle || finishedRef.current) return;
    const now = performance.now();
    if (now - lastStrikeAtRef.current < 45) return;
    lastStrikeAtRef.current = now;

    const ab = getItemActiveAbility(save.equipped);
    const nextCombo = comboRef.current + 1;
    const nextHits = hitsRef.current + 1;

    const critChance = 0.16 + (ab?.effect === 'crit_surge' ? ab.power / 100 : 0);
    const isCrit = Math.random() < critChance;
    let dmg = computeStrikeDamage(save.equipped.damage, nextCombo, isCrit);

    // Execute bonus vs low HP enemies
    if (ab?.effect === 'execute' && enemyHpRef.current / Math.max(1, opponent.hp) < 0.45) {
      dmg = Math.round(dmg * (1 + ab.power / 100));
      flashAbility(`${ab.name}! +${ab.power}%`, 'execute');
    }

    // Shockwave burst every Nth hit
    const isShockwave = ab?.effect === 'shockwave' && ab.triggerEvery != null && nextHits % ab.triggerEvery === 0;
    if (isShockwave) {
      dmg = Math.round(dmg * (1 + ab.power / 100));
      flashAbility(`${ab.name}!`, 'shockwave');
      soundEngine.playShockwave();
    }

    // Double strike bonus hit
    if (ab?.effect === 'double_strike' && Math.random() < ab.power / 100) {
      dmg = Math.round(dmg * 1.85);
      flashAbility(`${ab.name}! 2x`, 'double_strike');
    }

    // Burn DoT refresher
    if (ab?.effect === 'burn') {
      burnTicksRef.current = 4;
      setIsBurning(true);
    }

    // Stun resets enemy windup bar
    if (ab?.effect === 'stun' && ab.triggerEvery != null && nextHits % ab.triggerEvery === 0) {
      enemyElapsedRef.current = 0;
      stunUntilRef.current = now + 900;
      setEnemyTelegraph(0);
      setIsStunned(true);
      flashAbility(`${ab.name}! STUN`, 'stun');
    }

    // Vampiric heal
    if (ab?.effect === 'vampiric') {
      const heal = Math.max(1, Math.round(save.equipped.damage * (ab.power / 100)));
      const healedHp = Math.min(maxHp, playerHpRef.current + heal);
      playerHpRef.current = healedHp;
      setPlayerHp(healedHp);
      if (nextHits % 2 === 0) {
        flashAbility(`${ab.name} +${heal} HP`, 'vampiric');
        soundEngine.playHeal();
      }
    }

    const nextEnemyHp = Math.max(0, enemyHpRef.current - dmg);

    comboRef.current = nextCombo;
    hitsRef.current = nextHits;
    if (nextCombo > maxComboRef.current) maxComboRef.current = nextCombo;
    enemyHpRef.current = nextEnemyHp;

    setCombo(nextCombo);
    setHitsLanded(hitsRef.current);
    setMaxCombo(maxComboRef.current);
    setEnemyHp(nextEnemyHp);
    setStrikeDamage(dmg);
    setStrikeCrit(isCrit || isShockwave);
    setStrikePulse((p) => p + 1);
    soundEngine.playStrike(isCrit || isShockwave, nextCombo);

    if (nextEnemyHp <= 0) {
      finishBattle(true, opponent);
    }
  }, [finishBattle, flashAbility, inBattle, maxHp, opponent, save.equipped]);

  // Keyboard spam support (Space / Enter / F)
  useEffect(() => {
    if (!inBattle || summary) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'f') {
        e.preventDefault();
        performStrike();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inBattle, performStrike, summary]);

  // Enemy attack timer loop with telegraph progress + burn DoT + stun + shield bash block
  useEffect(() => {
    if (!inBattle || summary) return;
    let burnTimer = 0;
    const interval = window.setInterval(() => {
      if (finishedRef.current) return;
      const ab = getItemActiveAbility(save.equipped);

      if (stunUntilRef.current > 0 && performance.now() > stunUntilRef.current) {
        stunUntilRef.current = 0;
        setIsStunned(false);
      }

      // Apply Burn ticks every 500ms
      if (burnTicksRef.current > 0 && ab?.effect === 'burn') {
        burnTimer += 50;
        if (burnTimer >= 500) {
          burnTimer = 0;
          burnTicksRef.current -= 1;
          if (burnTicksRef.current <= 0) setIsBurning(false);
          const burnDmg = Math.max(2, Math.round(save.equipped.damage * (ab.power / 100)));
          const nextE = Math.max(0, enemyHpRef.current - burnDmg);
          enemyHpRef.current = nextE;
          setEnemyHp(nextE);
          setStrikeDamage(burnDmg);
          setStrikeCrit(false);
          setStrikePulse((p) => p + 1);
          if (nextE <= 0) {
            finishBattle(true, opponent);
            return;
          }
        }
      }

      if (stunUntilRef.current > performance.now()) return;

      enemyElapsedRef.current += 50;
      const progress = Math.min(1, enemyElapsedRef.current / opponent.attackIntervalMs);
      setEnemyTelegraph((prev) => (progress === 0 || progress === 1 || Math.abs(progress - prev) >= 0.08 ? progress : prev));
      if (enemyElapsedRef.current >= opponent.attackIntervalMs) {
        enemyElapsedRef.current = 0;
        setEnemyTelegraph(0);
        const blockMult = ab?.effect === 'shield_bash' ? 1 - ab.power / 100 : 1;
        const incoming = Math.max(1, Math.round(opponent.damage * blockMult));
        const nextHp = Math.max(0, playerHpRef.current - incoming);
        playerHpRef.current = nextHp;
        setPlayerHp(nextHp);
        setEnemyDamageTaken(incoming);
        setEnemyPulse((p) => p + 1);
        soundEngine.playEnemyHit();
        if (nextHp <= 0) {
          finishBattle(false, opponent);
        }
      }
    }, 50);
    return () => window.clearInterval(interval);
  }, [finishBattle, inBattle, opponent, save.equipped, summary]);

  const progressPct = nextArena
    ? Math.max(0, Math.min(100, ((save.trophies - arena.minTrophies) / (nextArena.minTrophies - arena.minTrophies)) * 100))
    : 100;

  return (
    <div className="space-y-6">
      {/* Clash Royale Style Arena Ladder Header */}
      <section className="forge-plate rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold tracking-[0.18em]" style={{ color: arena.accent }}>
              {arena.subtitle.toUpperCase()} · {save.wins}W / {save.losses}L
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F8F3E6]">{arena.name}</h2>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-xs text-[#A5A095]">Trophies</div>
              <div className="font-mono-num flex items-center gap-1.5 text-2xl font-bold text-[#F5D276]">
                <Trophy className="h-5 w-5" />
                {save.trophies.toLocaleString()}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-[#A5A095]">Reward</div>
              <div className="font-mono-num text-sm font-semibold text-[#F1ECE1]">
                {arena.goldRewardMin}–{arena.goldRewardMax}g
              </div>
            </div>
          </div>
        </div>

        {/* Trophy Progress Track */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-[#A5A095]">
            <span>{arena.minTrophies} trophies</span>
            <span>{nextArena ? `Next: ${nextArena.name} (${nextArena.minTrophies})` : 'Maximum Arena Reached'}</span>
          </div>
          <div className="forge-well h-3 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%`, backgroundColor: arena.accent }}
            />
          </div>
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {ARENAS.map((a) => {
              const reached = save.trophies >= a.minTrophies;
              const isCurrent = a.id === arena.id;
              return (
                <div
                  key={a.id}
                  className={`shrink-0 rounded border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                    isCurrent
                      ? 'border-[#E8B84B] bg-[#E8B84B]/18 text-[#FDE68A]'
                      : reached
                        ? 'border-white/15 bg-[#1B222F] text-[#D7D2C5]'
                        : 'border-white/5 bg-[#0C1016] text-[#606978]'
                  }`}
                >
                  A{a.id} · {a.name}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Arena Combat Stage */}
      <section className="forge-plate relative overflow-hidden rounded-xl">
        {!inBattle ? (
          <div className="relative overflow-hidden px-6 py-16 text-center">
            <img
              src="/src/assets/images/arena_colosseum_bg_1798084867773.jpg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(10,14,20,0.45) 0%, rgba(8,11,16,0.9) 100%)',
              }}
            />
            <div className="relative z-10 flex flex-col items-center justify-center gap-5">
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-[#DAD3C2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                <span>
                  Weapon <strong className="font-mono-num text-[#F5D276]">{save.equipped.damage.toLocaleString()} DMG</strong>
                  <span className="ml-1.5 text-xs text-[#B3AE9F]">
                    ({getItemDisplayName(save.equipped)} · 1 in {formatOdds(save.equipped.totalRarity)})
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Armor <strong className="text-white">{armor?.name ?? 'Cloth Tunic'}</strong>
                  <span className="ml-1.5 font-mono-num text-xs text-[#34D399]">({maxHp} HP)</span>
                </span>
              </div>
              {activeAbility && (
                <div
                  className="text-xs font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                  style={{ color: activeAbility.color }}
                >
                  Active Ability: {activeAbility.name} — {activeAbility.description}
                </div>
              )}
              <button
                type="button"
                onClick={startFight}
                className="forge-btn-crimson flex cursor-pointer items-center gap-2.5 rounded-md px-10 py-4 text-base font-extrabold tracking-wider uppercase whitespace-nowrap shrink-0"
              >
                <Swords className="h-5 w-5" />
                Fight Random Opponent
              </button>
              <p className="text-xs text-[#B8B2A3] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                Win for gold, trophies &amp; +{BP_XP_WIN} Pass XP · Loss grants 0g (+{BP_XP_LOSS} Pass XP)
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onGoShop}
                  className="forge-btn-iron cursor-pointer rounded-md px-4 py-2 text-xs font-semibold"
                >
                  <Shield className="mr-1.5 inline h-3.5 w-3.5 text-[#E8B84B]" />
                  Buy Armor
                </button>
                <button
                  type="button"
                  onClick={onGoForge}
                  className="forge-btn-iron cursor-pointer rounded-md px-4 py-2 text-xs font-semibold"
                >
                  Roll Stronger Weapon
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative">
            {/* HP Bars Header with Trailing Ghost Damage */}
            <div className="grid grid-cols-2 gap-4 border-b border-[#E8B84B]/18 bg-[#0C1017] px-5 py-3.5">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="truncate font-bold text-[#F8F3E6]">You · {getItemDisplayName(save.equipped)}</span>
                  <span className="font-mono-num shrink-0 font-bold text-[#34D399]">
                    {Math.round(playerHp)} / {maxHp}
                  </span>
                </div>
                <div className="forge-well relative h-3.5 overflow-hidden rounded">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#F59E0B] transition-[width] duration-300"
                    style={{ width: `${(playerGhostHp / Math.max(1, maxHp)) * 100}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-b from-[#6EE7B7] to-[#10B981] transition-[width] duration-75"
                    style={{ width: `${(playerHp / Math.max(1, maxHp)) * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="truncate font-bold text-[#FCA5A5]">
                    {opponent.name} · {opponent.title}
                  </span>
                  <span className="font-mono-num shrink-0 font-bold text-[#FB7185]">
                    {Math.round(enemyHp)} / {opponent.hp}
                  </span>
                </div>
                <div className="forge-well relative h-3.5 overflow-hidden rounded">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#FDE68A] transition-[width] duration-300"
                    style={{ width: `${(enemyGhostHp / Math.max(1, opponent.hp)) * 100}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-b from-[#FB7185] to-[#DC2626] transition-[width] duration-75"
                    style={{ width: `${(enemyHp / Math.max(1, opponent.hp)) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Live Clickable Arena Canvas */}
            <div
              className="relative h-[320px] w-full cursor-crosshair select-none md:h-[360px]"
              onPointerDown={() => {
                if (!summary) performStrike();
              }}
            >
              <ArenaCanvas
                arena={arena}
                equipped={save.equipped}
                opponent={opponent}
                strikePulse={strikePulse}
                strikeDamage={strikeDamage}
                strikeCrit={strikeCrit}
                enemyPulse={enemyPulse}
                enemyDamage={enemyDamageTaken || opponent.damage}
                enemyTelegraph={enemyTelegraph}
                victoryState={victoryState}
                abilityPulse={abilityPulse}
                abilityEffect={abilityEffect}
                isBurning={isBurning}
                isStunned={isStunned}
              />

              {abilityBanner && !summary && (
                <div
                  className="animate-forge-reveal pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded border border-white/15 bg-[#090D13]/92 px-4 py-1 text-xs font-extrabold tracking-wider uppercase shadow-lg"
                  style={{ color: activeAbility?.color ?? '#F5D276' }}
                >
                  {abilityBanner}
                </div>
              )}

              {/* Victory / Defeat Plaque Modal */}
              {summary && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#06080D]/80 p-4">
                  <div className="forge-plate animate-forge-reveal w-full max-w-sm rounded-xl p-6 text-center">
                    <div
                      className={`font-display text-3xl font-extrabold ${summary.won ? 'text-[#F5D276]' : 'text-[#FB7185]'}`}
                    >
                      {summary.won ? 'Victory' : 'Defeated'}
                    </div>
                    <p className="mt-1 text-xs text-[#A5A095]">
                      vs. {summary.opponentName} in {summary.arenaName}
                    </p>
                    {summary.promotedTo && (
                      <div className="mt-3 rounded-md border border-[#E8B84B]/45 bg-[#E8B84B]/14 px-3 py-2 text-xs font-bold text-[#FDE68A]">
                        Arena Up! Entered {summary.promotedTo.name}
                      </div>
                    )}
                    <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                      <div className="forge-well rounded p-2">
                        <div className="text-[10px] text-[#8D95A5]">Gold</div>
                        <div className={`font-mono-num text-sm font-bold ${summary.goldEarned > 0 ? 'text-[#F5D276]' : 'text-[#9CA6B8]'}`}>
                          {summary.goldEarned > 0 ? `+${summary.goldEarned}g` : '0g'}
                        </div>
                      </div>
                      <div className="forge-well rounded p-2">
                        <div className="text-[10px] text-[#8D95A5]">Trophies</div>
                        <div
                          className={`font-mono-num text-sm font-bold ${summary.trophyDelta >= 0 ? 'text-[#34D399]' : 'text-[#FB7185]'}`}
                        >
                          {summary.trophyDelta >= 0 ? `+${summary.trophyDelta}` : summary.trophyDelta}
                        </div>
                      </div>
                      <div className="forge-well rounded p-2">
                        <div className="text-[10px] text-[#8D95A5]">Pass XP</div>
                        <div className="font-mono-num text-sm font-bold text-[#2DD4BF]">
                          +{summary.xpEarned}
                        </div>
                      </div>
                      <div className="forge-well rounded p-2">
                        <div className="text-[10px] text-[#8D95A5]">Combo</div>
                        <div className="font-mono-num text-sm font-bold text-white">
                          {summary.maxCombo}x
                        </div>
                      </div>
                    </div>
                    <div className="mt-5 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={startFight}
                        className="forge-btn-gold cursor-pointer rounded-md px-5 py-2.5 text-sm font-bold"
                      >
                        Fight Again
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInBattle(false);
                          setSummary(null);
                        }}
                        className="forge-btn-iron cursor-pointer rounded-md px-4 py-2.5 text-sm font-semibold"
                      >
                        Exit
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Spam Attack Footer Control */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E8B84B]/18 bg-[#0E131B] px-5 py-4">
              <div className="text-xs text-[#A5A095]">
                Combo <strong className="font-mono-num text-[#F5D276]">{combo}x</strong>
                <span className="mx-2 text-[#E8B84B]/40" aria-hidden="true">·</span>
                Hits <strong className="font-mono-num text-white">{hitsLanded}</strong>
                <span className="mx-2 text-[#E8B84B]/40" aria-hidden="true">·</span>
                Press Space or spam Attack
              </div>
              <button
                type="button"
                disabled={Boolean(summary)}
                onClick={performStrike}
                className="forge-btn-crimson min-w-[190px] cursor-pointer rounded-md px-8 py-3 text-sm font-extrabold tracking-wider uppercase disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                Attack!
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
