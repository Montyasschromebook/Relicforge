export type RarityTier =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic'
  | 'Secret'
  | 'Custom';

export type WeaponArchetype =
  | 'sword'
  | 'greatsword'
  | 'katana'
  | 'bow'
  | 'crossbow'
  | 'spear'
  | 'scythe'
  | 'hammer'
  | 'axe'
  | 'dagger'
  | 'staff'
  | 'halberd'
  | 'gauntlet'
  | 'glaive'
  | 'rapier'
  | 'trident'
  | 'chakram'
  | 'flail'
  | 'whip'
  | 'blaster';

export type AuraStyle =
  | 'embers'
  | 'sparks'
  | 'orbit'
  | 'hearts'
  | 'vortex'
  | 'glitch'
  | 'petals'
  | 'rings'
  | 'lightning'
  | 'void';

export type AbilityEffect =
  | 'vampiric'
  | 'burn'
  | 'crit_surge'
  | 'shockwave'
  | 'stun'
  | 'double_strike'
  | 'execute'
  | 'shield_bash';

export interface WeaponAbility {
  id: string;
  name: string;
  description: string;
  effect: AbilityEffect;
  color: string;
  power: number; // Effect magnitude (e.g. heal %, extra dmg %, crit bonus)
  triggerEvery?: number; // For periodic abilities like shockwave/stun
}

export interface WeaponEvoDef {
  weaponId: string;
  evolvedName: string;
  shardCost: number;
  damageMult: number;
  ability: WeaponAbility;
  glowColor: string;
  description: string;
}

export interface WeaponDef {
  id: string;
  name: string;
  archetype: WeaponArchetype;
  rarity: number; // 1 in X
  tier: RarityTier;
  baseDamage: number;
  flavor: string;
  ability?: WeaponAbility;
  isCustom?: boolean;
}

export interface MaterialDef {
  id: string;
  name: string;
  rarity: number; // 1 in X
  tier: RarityTier;
  color: string;
  highlight: string;
  damageMult: number;
}

export interface AuraDef {
  id: string;
  name: string;
  rarity: number; // 1 in X
  tier: RarityTier;
  color: string;
  secondaryColor: string;
  style: AuraStyle;
  indieRef?: string;
  flavor?: string;
  damageBonus: number;
  isCustom?: boolean;
}

export interface RolledItem {
  uid: string;
  weapon: WeaponDef;
  material: MaterialDef;
  aura: AuraDef;
  totalRarity: number; // Combined 1 in X
  tier: RarityTier;
  damage: number;
  sellValue: number;
  rolledAt: number;
  ability?: WeaponAbility;
  isEvolved?: boolean;
  evolvedName?: string;
}

export interface ArmorDef {
  id: string;
  name: string;
  bonusHp: number;
  cost: number;
  color: string;
  tierLabel: string;
  description: string;
}

export interface ShopWeaponDef {
  id: string;
  weaponId: string;
  materialId: string;
  auraId: string;
  cost: number;
  label: string;
  description: string;
  ability: WeaponAbility;
}

export interface LuckBoostDef {
  id: string;
  name: string;
  cost: number;
  kind: 'potion' | 'permanent' | 'rolls';
  multiplier?: number;
  durationRolls?: number;
  bonusRolls?: number;
  description: string;
}

export interface BattlepassReward {
  kind: 'shards' | 'gold' | 'rolls';
  amount: number;
  label: string;
}

export interface BattlepassTierDef {
  tier: number;
  xpRequired: number;
  reward: BattlepassReward;
}

export interface ArenaDef {
  id: number;
  name: string;
  subtitle: string;
  minTrophies: number;
  bgTop: string;
  bgBottom: string;
  accent: string;
  floorColor: string;
  goldRewardMin: number;
  goldRewardMax: number;
  trophyWin: number;
  trophyLoss: number;
  opponents: OpponentTemplate[];
}

export interface OpponentTemplate {
  id: string;
  name: string;
  title: string;
  hp: number;
  damage: number;
  attackIntervalMs: number;
  bodyColor: string;
  trimColor: string;
  weaponArchetype: WeaponArchetype;
}

export interface ActiveBuff {
  id: string;
  name: string;
  multiplier: number;
  remainingRolls: number;
}

export type CrateId = 'standard' | 'gold' | 'black' | 'ultra' | 'singularity';

export interface CrateDef {
  id: CrateId;
  name: string;
  subtitle: string;
  cooldownMs: number;
  cooldownLabel: string;
  luckMultiplier: number;
  goldMin: number;
  goldMax: number;
  bonusRolls: number;
  guaranteedShards: number;
  shardChance: number; // 0..1 chance for +1 bonus shard
  passXp: number;
  color: string;
  accentColor: string;
  trimColor: string;
  description: string;
}

export interface CrateOpenResult {
  crate: CrateDef;
  item: RolledItem;
  goldEarned: number;
  shardsEarned: number;
  rollsEarned: number;
  xpEarned: number;
}

export interface SaveState {
  gold: number;
  trophies: number;
  wins: number;
  losses: number;
  totalRolls: number;
  bestRarity: number;
  luckyRolls: number;
  permLuckLevel: number;
  activeBuff: ActiveBuff | null;
  equipped: RolledItem;
  storage: RolledItem[]; // max 3
  ownedArmorIds: string[];
  equippedArmorId: string;
  discoveredWeapons: string[];
  discoveredMaterials: string[];
  discoveredAuras: string[];
  customWeapons: WeaponDef[];
  customAuras: AuraDef[];
  unlockedCodes: string[];
  muted: boolean;
  // Evolution & Free Battlepass
  evoShards: number;
  battlepassXp: number;
  claimedPassTiers: number[];
  // Crates & Day-Skip Potions
  daySkipPotions: number;
  crateLastOpenedAt: Partial<Record<CrateId, number>>;
  totalCratesOpened: number;
}

export type AppView = 'forge' | 'arena' | 'shop' | 'pass' | 'index' | 'promo';
export type BodyGameState = 'title' | 'playing' | 'paused' | 'gameover';

export const MAX_STORAGE_SLOTS = 3;
export const BASE_PLAYER_HP = 100;
