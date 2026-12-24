import {
  ARENAS,
  ARMOR_BY_ID,
  AURAS,
  BATTLEPASS_TIERS,
  CRATES,
  EVO_BY_WEAPON_ID,
  MATERIALS,
  TIER_RANK,
  WEAPONS,
} from './catalog';
import {
  ActiveBuff,
  ArenaDef,
  AuraDef,
  AuraStyle,
  BASE_PLAYER_HP,
  CrateDef,
  CrateId,
  CrateOpenResult,
  MAX_STORAGE_SLOTS,
  MaterialDef,
  OpponentTemplate,
  RarityTier,
  RolledItem,
  SaveState,
  WeaponAbility,
  WeaponArchetype,
  WeaponDef,
  WeaponEvoDef,
} from './types';

export const PROMO_CREATOR_CODE = 'smilcode';
export const PROMO_DAY_CODE = 'day';
export const DAY_SKIP_MS = 24 * 60 * 60 * 1000;
export const DAY_SKIP_CODE_REWARD = 10;

export const BP_XP_ROLL = 15;
export const BP_XP_WIN = 60;
export const BP_XP_LOSS = 15;
export const BP_XP_SHOP = 25;

export function computeTierFromRarity(totalRarity: number): RarityTier {
  if (totalRarity >= 50_000_000) return 'Secret';
  if (totalRarity >= 2_500_000) return 'Mythic';
  if (totalRarity >= 150_000) return 'Legendary';
  if (totalRarity >= 12_000) return 'Epic';
  if (totalRarity >= 1_200) return 'Rare';
  if (totalRarity >= 90) return 'Uncommon';
  return 'Common';
}

export function computeItemTier(weapon: WeaponDef, material: MaterialDef, aura: AuraDef, totalRarity: number): RarityTier {
  if (weapon.isCustom || aura.isCustom) return 'Custom';
  const derived = computeTierFromRarity(totalRarity);
  const highestPartRank = Math.max(TIER_RANK[weapon.tier], TIER_RANK[material.tier], TIER_RANK[aura.tier]);
  const derivedRank = TIER_RANK[derived];
  if (derivedRank >= highestPartRank) return derived;
  const order: RarityTier[] = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret'];
  return order[Math.min(order.length - 1, Math.max(0, highestPartRank - 1))];
}

export function computeTotalRarity(weapon: WeaponDef, material: MaterialDef, aura: AuraDef): number {
  return Math.max(1, Math.round(weapon.rarity * material.rarity * aura.rarity));
}

export function computeWeaponDamage(weapon: WeaponDef, material: MaterialDef, aura: AuraDef): number {
  const totalRarity = computeTotalRarity(weapon, material, aura);
  const rarityBoost = 1 + Math.log10(Math.max(1, totalRarity)) * 0.42;
  const raw = (weapon.baseDamage * material.damageMult + aura.damageBonus * 0.65) * rarityBoost;
  return Math.max(4, Math.round(raw));
}

export function computeSellValue(totalRarity: number): number {
  const base = Math.pow(Math.max(1, totalRarity), 0.42) * 4.5;
  return Math.max(5, Math.round(base));
}

export function formatOdds(n: number): string {
  const rounded = Math.max(1, Math.round(n));
  if (rounded >= 1_000_000_000_000) return `${(rounded / 1_000_000_000_000).toFixed(2)}T`;
  if (rounded >= 1_000_000_000) return `${(rounded / 1_000_000_000).toFixed(2)}B`;
  if (rounded >= 1_000_000) return `${(rounded / 1_000_000).toFixed(2)}M`;
  return rounded.toLocaleString('en-US');
}

export function createRolledItem(
  weapon: WeaponDef,
  material: MaterialDef,
  aura: AuraDef,
  uid = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
  overrideAbility?: WeaponAbility,
): RolledItem {
  const totalRarity = computeTotalRarity(weapon, material, aura);
  return {
    uid,
    weapon,
    material,
    aura,
    totalRarity,
    tier: computeItemTier(weapon, material, aura, totalRarity),
    damage: computeWeaponDamage(weapon, material, aura),
    sellValue: computeSellValue(totalRarity),
    rolledAt: Date.now(),
    ability: overrideAbility ?? weapon.ability,
  };
}

export function getEvoForItem(item: RolledItem): WeaponEvoDef | null {
  if (item.isEvolved) return null;
  return EVO_BY_WEAPON_ID[item.weapon.id] ?? null;
}

export function canEvolveItem(item: RolledItem, evoShards: number): boolean {
  const evo = getEvoForItem(item);
  if (!evo) return false;
  return evoShards >= evo.shardCost;
}

export function evolveItem(item: RolledItem, evoShards: number): { ok: true; item: RolledItem; remainingShards: number } | { ok: false; error: string } {
  const evo = EVO_BY_WEAPON_ID[item.weapon.id];
  if (!evo) {
    return { ok: false, error: 'This weapon does not have an evolution.' };
  }
  if (item.isEvolved) {
    return { ok: false, error: 'This weapon is already evolved.' };
  }
  if (evoShards < evo.shardCost) {
    return { ok: false, error: `Need ${evo.shardCost} Evo Shards (you have ${evoShards}).` };
  }
  const evolved: RolledItem = {
    ...item,
    isEvolved: true,
    evolvedName: evo.evolvedName,
    damage: Math.max(item.damage + 1, Math.round(item.damage * evo.damageMult)),
    sellValue: Math.round(item.sellValue * 1.8),
    ability: evo.ability,
  };
  return { ok: true, item: evolved, remainingShards: evoShards - evo.shardCost };
}

export function getItemDisplayName(item: RolledItem): string {
  if (item.isEvolved && item.evolvedName) {
    return `EVO ${item.evolvedName}`;
  }
  return `${item.material.name} ${item.weapon.name}`;
}

export function getItemActiveAbility(item: RolledItem): WeaponAbility | undefined {
  return item.ability ?? item.weapon.ability;
}

export function getUnlockedPassTier(xp: number): number {
  let highest = 0;
  for (const t of BATTLEPASS_TIERS) {
    if (xp >= t.xpRequired) highest = t.tier;
  }
  return highest;
}

export function getNextPassTier(xp: number) {
  for (const t of BATTLEPASS_TIERS) {
    if (xp < t.xpRequired) return t;
  }
  return null;
}

/**
 * Weighted RNG selector respecting luck multiplier.
 */
export function pickWeighted<T extends { rarity: number }>(
  pool: T[],
  luckMultiplier: number,
  rng: () => number = Math.random,
): T {
  const safeLuck = Math.max(1, luckMultiplier);
  const exponent = 1 / (1 + Math.log2(safeLuck) * 0.28);
  let totalWeight = 0;
  const weights = new Float64Array(pool.length);
  for (let i = 0; i < pool.length; i++) {
    const r = Math.max(1, pool[i].rarity);
    const w = 1 / Math.pow(r, Math.max(0.18, exponent));
    weights[i] = w;
    totalWeight += w;
  }
  let target = rng() * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    target -= weights[i];
    if (target <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function getEffectiveLuck(state: Pick<SaveState, 'permLuckLevel' | 'activeBuff' | 'luckyRolls'>, useGoldenRoll: boolean): number {
  const permMult = 1 + state.permLuckLevel * 0.25;
  const buffMult = state.activeBuff && state.activeBuff.remainingRolls > 0 ? state.activeBuff.multiplier : 1;
  const goldenMult = useGoldenRoll && state.luckyRolls > 0 ? 4 : 1;
  return Number((permMult * buffMult * goldenMult).toFixed(2));
}

export function rollCombination(
  customWeapons: WeaponDef[],
  customAuras: AuraDef[],
  luckMultiplier: number,
  rng: () => number = Math.random,
): RolledItem {
  const weaponPool = [...WEAPONS, ...customWeapons];
  const auraPool = [...AURAS, ...customAuras];
  const weapon = pickWeighted(weaponPool, luckMultiplier, rng);
  const material = pickWeighted(MATERIALS, Math.max(1, luckMultiplier * 0.85), rng);
  const aura = pickWeighted(auraPool, luckMultiplier, rng);
  return createRolledItem(weapon, material, aura);
}

export function canStoreItem(storage: RolledItem[]): boolean {
  return storage.length < MAX_STORAGE_SLOTS;
}

export function getPlayerMaxHp(equippedArmorId: string): number {
  const armor = ARMOR_BY_ID[equippedArmorId];
  return BASE_PLAYER_HP + (armor ? armor.bonusHp : 0);
}

export function getArenaForTrophies(trophies: number): ArenaDef {
  let current = ARENAS[0];
  for (const arena of ARENAS) {
    if (trophies >= arena.minTrophies) current = arena;
  }
  return current;
}

export function getNextArena(trophies: number): ArenaDef | null {
  for (const arena of ARENAS) {
    if (trophies < arena.minTrophies) return arena;
  }
  return null;
}

export function pickRandomOpponent(arena: ArenaDef, rng: () => number = Math.random): OpponentTemplate {
  const idx = Math.floor(rng() * arena.opponents.length);
  return arena.opponents[Math.min(arena.opponents.length - 1, Math.max(0, idx))];
}

// Losing grants strictly 0 gold; winning grants balanced reduced gold!
export function computeBattleRewardGold(arena: ArenaDef, won: boolean, rng: () => number = Math.random): number {
  if (!won) return 0;
  return Math.round(arena.goldRewardMin + rng() * (arena.goldRewardMax - arena.goldRewardMin));
}

export function applyTrophyDelta(currentTrophies: number, arena: ArenaDef, won: boolean): number {
  if (won) return currentTrophies + arena.trophyWin;
  return Math.max(0, currentTrophies - arena.trophyLoss);
}

export function computeStrikeDamage(weaponDamage: number, combo: number, isCrit: boolean): number {
  const comboMult = 1 + Math.min(25, combo) * 0.04;
  const critMult = isCrit ? 1.85 : 1;
  return Math.max(1, Math.round(weaponDamage * comboMult * critMult));
}

export function normalizePromoCode(input: string): string {
  return input.trim().toLowerCase();
}

export function isCreatorCode(input: string): boolean {
  return normalizePromoCode(input) === PROMO_CREATOR_CODE;
}

export function isDaySkipCode(input: string): boolean {
  return normalizePromoCode(input) === PROMO_DAY_CODE;
}

export function getCrateCooldownRemainingMs(
  crate: CrateDef,
  lastOpenedAt: number | undefined,
  now: number = Date.now(),
): number {
  if (!lastOpenedAt || lastOpenedAt <= 0) return 0;
  return Math.max(0, lastOpenedAt + crate.cooldownMs - now);
}

export function isCrateReady(
  crate: CrateDef,
  lastOpenedAt: number | undefined,
  now: number = Date.now(),
): boolean {
  return getCrateCooldownRemainingMs(crate, lastOpenedAt, now) <= 0;
}

export function hasAnyCrateOnCooldown(
  crateLastOpenedAt: Partial<Record<CrateId, number>>,
  now: number = Date.now(),
): boolean {
  return CRATES.some((c) => getCrateCooldownRemainingMs(c, crateLastOpenedAt[c.id], now) > 0);
}

export function formatCooldown(ms: number): string {
  const safeMs = Math.max(0, Math.ceil(ms / 1000) * 1000);
  const totalSec = Math.floor(safeMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${hours}h ${pad(mins)}m`;
  if (hours > 0) return `${hours}h ${pad(mins)}m ${pad(secs)}s`;
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Consumes 1 Day-Skip Potion and subtracts 24 hours from every crate cooldown timestamp.
 */
export function applyDaySkipPotion(
  crateLastOpenedAt: Partial<Record<CrateId, number>>,
  potions: number,
  now: number = Date.now(),
):
  | { ok: true; nextLastOpenedAt: Partial<Record<CrateId, number>>; remainingPotions: number; readyCountAfter: number }
  | { ok: false; error: string } {
  if (potions <= 0) {
    return { ok: false, error: 'No Day-Skip Potions left.' };
  }
  if (!hasAnyCrateOnCooldown(crateLastOpenedAt, now)) {
    return { ok: false, error: 'All crates are already ready to open!' };
  }
  const next: Partial<Record<CrateId, number>> = {};
  for (const c of CRATES) {
    const prev = crateLastOpenedAt[c.id];
    if (prev && prev > 0) {
      const shifted = prev - DAY_SKIP_MS;
      // Keep only if still on cooldown so map stays neat
      if (shifted + c.cooldownMs > now) {
        next[c.id] = shifted;
      }
    }
  }
  const readyCountAfter = CRATES.filter((c) => isCrateReady(c, next[c.id], now)).length;
  return {
    ok: true,
    nextLastOpenedAt: next,
    remainingPotions: potions - 1,
    readyCountAfter,
  };
}

export function rollCrateDrop(
  crate: CrateDef,
  customWeapons: WeaponDef[],
  customAuras: AuraDef[],
  permLuckLevel: number,
  activeBuff: ActiveBuff | null,
  rng: () => number = Math.random,
): CrateOpenResult {
  const permMult = 1 + permLuckLevel * 0.25;
  const buffMult = activeBuff && activeBuff.remainingRolls > 0 ? activeBuff.multiplier : 1;
  const effectiveLuck = Number((crate.luckMultiplier * permMult * buffMult).toFixed(2));
  const item = rollCombination(customWeapons, customAuras, effectiveLuck, rng);
  const goldEarned = Math.round(crate.goldMin + rng() * (crate.goldMax - crate.goldMin));
  const bonusShard = crate.shardChance > 0 && rng() < crate.shardChance ? 1 : 0;
  return {
    crate,
    item,
    goldEarned,
    shardsEarned: crate.guaranteedShards + bonusShard,
    rollsEarned: crate.bonusRolls,
    xpEarned: crate.passXp,
  };
}

export interface CustomWeaponInput {
  name: string;
  archetype: WeaponArchetype;
  rarity: number;
  baseDamage: number;
  flavor: string;
}

export function validateAndBuildCustomWeapon(input: CustomWeaponInput): { ok: true; weapon: WeaponDef } | { ok: false; error: string } {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 28) {
    return { ok: false, error: 'Weapon name must be between 2 and 28 characters.' };
  }
  if (!Number.isFinite(input.rarity) || input.rarity < 1 || input.rarity > 100_000_000) {
    return { ok: false, error: 'Rarity must be between 1 and 100,000,000.' };
  }
  if (!Number.isFinite(input.baseDamage) || input.baseDamage < 1 || input.baseDamage > 5000) {
    return { ok: false, error: 'Base damage must be between 1 and 5,000.' };
  }
  const weapon: WeaponDef = {
    id: `cw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name,
    archetype: input.archetype,
    rarity: Math.round(input.rarity),
    tier: 'Custom',
    baseDamage: Math.round(input.baseDamage),
    flavor: input.flavor.trim() || 'Forged using secret creator code.',
    isCustom: true,
  };
  return { ok: true, weapon };
}

export interface CustomAuraInput {
  name: string;
  rarity: number;
  color: string;
  secondaryColor: string;
  style: AuraStyle;
  indieRef: string;
  damageBonus: number;
}

export function validateAndBuildCustomAura(input: CustomAuraInput): { ok: true; aura: AuraDef } | { ok: false; error: string } {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 32) {
    return { ok: false, error: 'Aura name must be between 2 and 32 characters.' };
  }
  if (!Number.isFinite(input.rarity) || input.rarity < 1 || input.rarity > 100_000_000) {
    return { ok: false, error: 'Rarity must be between 1 and 100,000,000.' };
  }
  if (!Number.isFinite(input.damageBonus) || input.damageBonus < 0 || input.damageBonus > 5000) {
    return { ok: false, error: 'Damage bonus must be between 0 and 5,000.' };
  }
  const hexOk = (s: string) => /^#[0-9a-fA-F]{6}$/.test(s);
  const aura: AuraDef = {
    id: `ca_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name,
    rarity: Math.round(input.rarity),
    tier: 'Custom',
    color: hexOk(input.color) ? input.color : '#E8B84B',
    secondaryColor: hexOk(input.secondaryColor) ? input.secondaryColor : '#FFFFFF',
    style: input.style,
    indieRef: input.indieRef.trim() || undefined,
    flavor: 'Forged via smilcode Creator Forge.',
    damageBonus: Math.round(input.damageBonus),
    isCustom: true,
  };
  return { ok: true, aura };
}

export function getStarterItem(): RolledItem {
  return createRolledItem(WEAPONS[1], MATERIALS[0], AURAS[0], 'starter_sword');
}

export function createInitialSaveState(): SaveState {
  const starter = getStarterItem();
  return {
    gold: 150,
    trophies: 0,
    wins: 0,
    losses: 0,
    totalRolls: 0,
    bestRarity: starter.totalRarity,
    luckyRolls: 2,
    permLuckLevel: 0,
    activeBuff: null,
    equipped: starter,
    storage: [],
    ownedArmorIds: ['arm_tunic'],
    equippedArmorId: 'arm_tunic',
    discoveredWeapons: [starter.weapon.id],
    discoveredMaterials: [starter.material.id],
    discoveredAuras: [starter.aura.id],
    customWeapons: [],
    customAuras: [],
    unlockedCodes: [],
    muted: false,
    evoShards: 0,
    battlepassXp: 0,
    claimedPassTiers: [],
    daySkipPotions: 0,
    crateLastOpenedAt: {},
    totalCratesOpened: 0,
  };
}
