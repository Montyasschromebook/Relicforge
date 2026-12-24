import { createInitialSaveState } from './rules';
import { MAX_STORAGE_SLOTS, SaveState } from './types';

const STORAGE_KEY = 'relic_forge_save_v1';

export function loadSaveState(): SaveState {
  const fallback = createInitialSaveState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      ...fallback,
      ...parsed,
      storage: Array.isArray(parsed.storage) ? parsed.storage.slice(0, MAX_STORAGE_SLOTS) : fallback.storage,
      ownedArmorIds: Array.isArray(parsed.ownedArmorIds) && parsed.ownedArmorIds.length > 0 ? parsed.ownedArmorIds : fallback.ownedArmorIds,
      discoveredWeapons: Array.isArray(parsed.discoveredWeapons) ? parsed.discoveredWeapons : fallback.discoveredWeapons,
      discoveredMaterials: Array.isArray(parsed.discoveredMaterials) ? parsed.discoveredMaterials : fallback.discoveredMaterials,
      discoveredAuras: Array.isArray(parsed.discoveredAuras) ? parsed.discoveredAuras : fallback.discoveredAuras,
      customWeapons: Array.isArray(parsed.customWeapons) ? parsed.customWeapons : [],
      customAuras: Array.isArray(parsed.customAuras) ? parsed.customAuras : [],
      unlockedCodes: Array.isArray(parsed.unlockedCodes) ? parsed.unlockedCodes : [],
      evoShards: typeof parsed.evoShards === 'number' && Number.isFinite(parsed.evoShards) ? parsed.evoShards : 0,
      battlepassXp: typeof parsed.battlepassXp === 'number' && Number.isFinite(parsed.battlepassXp) ? parsed.battlepassXp : 0,
      claimedPassTiers: Array.isArray(parsed.claimedPassTiers) ? parsed.claimedPassTiers : [],
      daySkipPotions:
        typeof parsed.daySkipPotions === 'number' && Number.isFinite(parsed.daySkipPotions)
          ? Math.max(0, Math.floor(parsed.daySkipPotions))
          : 0,
      crateLastOpenedAt:
        parsed.crateLastOpenedAt && typeof parsed.crateLastOpenedAt === 'object' ? parsed.crateLastOpenedAt : {},
      totalCratesOpened:
        typeof parsed.totalCratesOpened === 'number' && Number.isFinite(parsed.totalCratesOpened)
          ? Math.max(0, Math.floor(parsed.totalCratesOpened))
          : 0,
      equipped: parsed.equipped?.weapon && parsed.equipped?.material && parsed.equipped?.aura ? parsed.equipped : fallback.equipped,
    };
  } catch {
    return fallback;
  }
}

export function persistSaveState(state: SaveState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSaveState(): SaveState {
  const fresh = createInitialSaveState();
  persistSaveState(fresh);
  return fresh;
}
