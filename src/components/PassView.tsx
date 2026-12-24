import { Check, Coins, Gem, Sparkles, Zap } from 'lucide-react';
import { BATTLEPASS_TIERS, WEAPON_BY_ID, WEAPON_EVOS } from '../game/catalog';
import {
  BP_XP_LOSS,
  BP_XP_ROLL,
  BP_XP_SHOP,
  BP_XP_WIN,
  canEvolveItem,
  getEvoForItem,
  getItemDisplayName,
  getNextPassTier,
  getUnlockedPassTier,
} from '../game/rules';
import { SaveState } from '../game/types';

interface PassViewProps {
  save: SaveState;
  onClaimTier: (tier: number) => void;
  onClaimAll: () => void;
  onEvolveEquipped: () => void;
  onEvolveStored: (index: number) => void;
}

export function PassView({
  save,
  onClaimTier,
  onClaimAll,
  onEvolveEquipped,
  onEvolveStored,
}: PassViewProps) {
  const unlockedTier = getUnlockedPassTier(save.battlepassXp);
  const nextTier = getNextPassTier(save.battlepassXp);
  const unclaimedTiers = BATTLEPASS_TIERS.filter(
    (t) => save.battlepassXp >= t.xpRequired && !save.claimedPassTiers.includes(t.tier),
  );

  const prevXp = unlockedTier > 0 ? BATTLEPASS_TIERS[unlockedTier - 1].xpRequired : 0;
  const barPct = nextTier
    ? Math.max(0, Math.min(100, ((save.battlepassXp - prevXp) / Math.max(1, nextTier.xpRequired - prevXp)) * 100))
    : 100;

  const equippedEvo = getEvoForItem(save.equipped);

  return (
    <div className="space-y-6">
      {/* Free Battlepass Progress Header */}
      <section className="forge-plate rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold tracking-[0.18em] text-[#2DD4BF]">
              FREE FOR ALL PLAYERS · TIER {unlockedTier} / {BATTLEPASS_TIERS.length}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F8F3E6]">Forge Battlepass</h2>
            <p className="mt-1 text-xs text-[#A5A095]">
              Win Arena +{BP_XP_WIN} XP · Loss +{BP_XP_LOSS} XP · Roll +{BP_XP_ROLL} XP · Shop +{BP_XP_SHOP} XP
            </p>
          </div>
          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="text-xs text-[#A5A095]">Evo Shards</div>
              <div className="font-mono-num flex items-center justify-end gap-1.5 text-2xl font-bold text-[#2DD4BF]">
                <Gem className="h-5 w-5" />
                {save.evoShards}
              </div>
            </div>
            {unclaimedTiers.length > 0 && (
              <button
                type="button"
                onClick={onClaimAll}
                className="forge-btn-teal cursor-pointer rounded-md px-4 py-2.5 text-xs font-bold whitespace-nowrap shrink-0"
              >
                Claim All ({unclaimedTiers.length})
              </button>
            )}
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-[#A5A095]">
            <span className="font-mono-num">{save.battlepassXp.toLocaleString()} XP</span>
            <span>
              {nextTier
                ? `Next Tier ${nextTier.tier}: ${nextTier.reward.label} (${nextTier.xpRequired.toLocaleString()} XP)`
                : 'Battlepass Completed!'}
            </span>
          </div>
          <div className="forge-well h-3 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#14B8A6] to-[#5EEAD4] transition-all duration-300"
              style={{ width: `${barPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* 15 Free Battlepass Tier Track */}
      <section className="forge-plate rounded-xl p-5">
        <h3 className="font-display mb-4 text-lg font-bold text-[#F8F3E6]">Free Reward Track</h3>
        <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-5">
          {BATTLEPASS_TIERS.map((t) => {
            const unlocked = save.battlepassXp >= t.xpRequired;
            const claimed = save.claimedPassTiers.includes(t.tier);
            const Icon = t.reward.kind === 'shards' ? Gem : t.reward.kind === 'gold' ? Coins : Sparkles;
            const accent =
              t.reward.kind === 'shards'
                ? '#2DD4BF'
                : t.reward.kind === 'gold'
                  ? '#F5D276'
                  : '#38BDF8';
            return (
              <div
                key={t.tier}
                className={`flex flex-col justify-between rounded-lg p-3.5 ${
                  claimed
                    ? 'forge-well opacity-60'
                    : unlocked
                      ? 'forge-well border-[#2DD4BF]/65 shadow-[0_0_16px_rgba(45,212,191,0.18)]'
                      : 'forge-well'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#A5A095]">
                    <span>Tier {t.tier}</span>
                    <span className="font-mono-num">{t.xpRequired} XP</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" style={{ color: accent }} />
                    <span className="text-xs font-bold text-[#F1ECE1]">{t.reward.label}</span>
                  </div>
                </div>
                <div className="mt-3">
                  {claimed ? (
                    <div className="flex items-center justify-center gap-1 rounded bg-white/5 py-1.5 text-[11px] font-medium text-[#9CA3B2]">
                      <Check className="h-3 w-3" />
                      Claimed
                    </div>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onClaimTier(t.tier)}
                      className="forge-btn-teal w-full cursor-pointer rounded py-1.5 text-[11px] font-bold"
                    >
                      Claim Free
                    </button>
                  ) : (
                    <div className="rounded bg-[#080B10] py-1.5 text-center text-[11px] text-[#606978]">
                      Locked
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Evolve Your Owned Weapons */}
      {(equippedEvo || save.storage.some((s) => getEvoForItem(s))) && (
        <section className="forge-plate rounded-xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#F5D276]" />
            <h3 className="font-display text-lg font-bold text-[#F8F3E6]">Ready to Evolve</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {equippedEvo && (
              <div className="forge-well flex items-center justify-between gap-3 rounded-lg p-3.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#F8F3E6]">
                    {getItemDisplayName(save.equipped)} <span className="text-xs text-[#A5A095]">(Equipped)</span>
                  </div>
                  <div className="text-xs font-semibold" style={{ color: equippedEvo.glowColor }}>
                    → {equippedEvo.evolvedName} · {equippedEvo.ability.name}
                  </div>
                  <div className="font-mono-num text-[11px] text-[#A5A095]">
                    Cost {equippedEvo.shardCost} Evo Shards · {equippedEvo.damageMult}x DMG
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canEvolveItem(save.equipped, save.evoShards)}
                  onClick={onEvolveEquipped}
                  className="forge-btn-teal shrink-0 cursor-pointer rounded-md px-3.5 py-2 text-xs font-bold disabled:cursor-not-allowed"
                >
                  Evolve
                </button>
              </div>
            )}
            {save.storage.map((item, idx) => {
              const evo = getEvoForItem(item);
              if (!evo) return null;
              return (
                <div
                  key={item.uid}
                  className="forge-well flex items-center justify-between gap-3 rounded-lg p-3.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-[#F8F3E6]">
                      {getItemDisplayName(item)} <span className="text-xs text-[#A5A095]">(Slot {idx + 1})</span>
                    </div>
                    <div className="text-xs font-semibold" style={{ color: evo.glowColor }}>
                      → {evo.evolvedName} · {evo.ability.name}
                    </div>
                    <div className="font-mono-num text-[11px] text-[#A5A095]">
                      Cost {evo.shardCost} Evo Shards · {evo.damageMult}x DMG
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canEvolveItem(item, save.evoShards)}
                    onClick={() => onEvolveStored(idx)}
                    className="forge-btn-teal shrink-0 cursor-pointer rounded-md px-3.5 py-2 text-xs font-bold disabled:cursor-not-allowed"
                  >
                    Evolve
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* The 10 Weapons That Currently Have Evolutions */}
      <section className="forge-plate rounded-xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#F8F3E6]">10 Evolvable Weapons</h3>
          <span className="text-xs text-[#A5A095]">Only these 10 weapons currently have evolutions</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {WEAPON_EVOS.map((evo, idx) => {
            const base = WEAPON_BY_ID[evo.weaponId];
            return (
              <div key={evo.weaponId} className="forge-well rounded-lg p-3.5">
                <div className="flex items-center justify-between text-[11px] text-[#A5A095]">
                  <span>#{idx + 1} · {base?.name}</span>
                  <span className="font-mono-num font-bold text-[#2DD4BF]">{evo.shardCost} shards</span>
                </div>
                <div className="mt-1.5 text-sm font-bold" style={{ color: evo.glowColor }}>
                  {evo.evolvedName}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#E8E2D2]">
                  {evo.ability.name}
                </div>
                <div className="mt-0.5 text-[11px] text-[#8E96A5]">
                  {evo.damageMult}x DMG · {evo.ability.description}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
