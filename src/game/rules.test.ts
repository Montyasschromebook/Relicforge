import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENAS, AURAS, BATTLEPASS_TIERS, CRATES, MATERIALS, SHOP_WEAPONS, WEAPON_EVOS, WEAPONS } from './catalog';
import {
  applyDaySkipPotion,
  applyTrophyDelta,
  canEvolveItem,
  canStoreItem,
  computeBattleRewardGold,
  computeItemTier,
  computeSellValue,
  computeStrikeDamage,
  computeTotalRarity,
  computeWeaponDamage,
  createInitialSaveState,
  createRolledItem,
  DAY_SKIP_CODE_REWARD,
  DAY_SKIP_MS,
  evolveItem,
  formatCooldown,
  getArenaForTrophies,
  getCrateCooldownRemainingMs,
  getEffectiveLuck,
  getItemDisplayName,
  getNextArena,
  getPlayerMaxHp,
  getUnlockedPassTier,
  isCrateReady,
  isCreatorCode,
  isDaySkipCode,
  pickWeighted,
  rollCombination,
  rollCrateDrop,
  validateAndBuildCustomAura,
  validateAndBuildCustomWeapon,
} from './rules';
import { BASE_PLAYER_HP, MAX_STORAGE_SLOTS } from './types';

test('catalog has exactly 50 weapons, 30 materials, and 200 auras', () => {
  assert.equal(WEAPONS.length, 50);
  assert.equal(MATERIALS.length, 30);
  assert.equal(AURAS.length, 200);
  assert.equal(new Set(WEAPONS.map((w) => w.id)).size, 50);
  assert.equal(new Set(MATERIALS.map((m) => m.id)).size, 30);
  assert.equal(new Set(AURAS.map((a) => a.id)).size, 200);
});

test('battle rewards give strictly 0 gold on loss and reduced gold on win', () => {
  for (const arena of ARENAS) {
    assert.equal(computeBattleRewardGold(arena, false, () => 0.99), 0);
    assert.ok(computeBattleRewardGold(arena, true, () => 0) === arena.goldRewardMin);
    assert.ok(computeBattleRewardGold(arena, true, () => 1) === arena.goldRewardMax);
  }
  assert.ok(ARENAS[0].goldRewardMax <= 35);
  assert.ok(ARENAS[7].goldRewardMax <= 3000);
});

test('all set store weapons have distinct unique abilities', () => {
  assert.equal(SHOP_WEAPONS.length, 4);
  const effects = new Set<string>();
  for (const sw of SHOP_WEAPONS) {
    assert.ok(sw.ability, `expected ability on ${sw.label}`);
    assert.ok(sw.ability.name.length > 0);
    effects.add(sw.ability.effect);
  }
  assert.equal(effects.size, 4);
});

test('exactly 10 weapons have evolutions and evolving consumes shards cleanly', () => {
  assert.equal(WEAPON_EVOS.length, 10);
  assert.equal(new Set(WEAPON_EVOS.map((e) => e.weaponId)).size, 10);
  for (const evo of WEAPON_EVOS) {
    assert.ok(WEAPONS.some((w) => w.id === evo.weaponId), `evo target missing: ${evo.weaponId}`);
  }

  const starter = createRolledItem(WEAPONS[1], MATERIALS[0], AURAS[0]); // Short Sword has an evo (2 shards)
  assert.equal(canEvolveItem(starter, 1), false);
  assert.equal(canEvolveItem(starter, 2), true);

  const evolvedRes = evolveItem(starter, 5);
  assert.equal(evolvedRes.ok, true);
  if (evolvedRes.ok) {
    assert.equal(evolvedRes.item.isEvolved, true);
    assert.equal(evolvedRes.remainingShards, 3);
    assert.ok(evolvedRes.item.damage > starter.damage);
    assert.ok(evolvedRes.item.ability);
    assert.ok(getItemDisplayName(evolvedRes.item).startsWith('EVO '));
    // Cannot evolve twice
    assert.equal(evolveItem(evolvedRes.item, 99).ok, false);
  }

  // Weapon without an evo is rejected
  const dagger = createRolledItem(WEAPONS[0], MATERIALS[0], AURAS[0]);
  assert.equal(evolveItem(dagger, 99).ok, false);
});

test('free battlepass awards evo shards and calculates unlocked tiers accurately', () => {
  assert.equal(BATTLEPASS_TIERS.length, 15);
  const shardTiers = BATTLEPASS_TIERS.filter((t) => t.reward.kind === 'shards');
  assert.ok(shardTiers.length >= 6);
  assert.equal(getUnlockedPassTier(0), 0);
  assert.equal(getUnlockedPassTier(60), 1);
  assert.equal(getUnlockedPassTier(3000), 15);
});

test('catalog includes indie game reference auras including Determination and Lobotomy', () => {
  const det = AURAS.find((a) => a.name === 'Determination');
  assert.ok(det);
  assert.equal(det.indieRef, 'Undertale');

  const lob = AURAS.find((a) => a.name === 'Lobotomy');
  assert.ok(lob);
  assert.equal(lob.indieRef, 'Geometry Dash');

  const indieCount = AURAS.filter((a) => Boolean(a.indieRef)).length;
  assert.ok(indieCount >= 30, `expected >=30 indie refs, got ${indieCount}`);
});

test('combined rarity and weapon damage scale sharply with rarity', () => {
  const commonItem = createRolledItem(WEAPONS[0], MATERIALS[0], AURAS[0]);
  const mythWeapon = WEAPONS[WEAPONS.length - 1];
  const secretMat = MATERIALS[MATERIALS.length - 1];
  const secretAura = AURAS[AURAS.length - 1];
  const secretItem = createRolledItem(mythWeapon, secretMat, secretAura);

  assert.equal(commonItem.totalRarity, computeTotalRarity(WEAPONS[0], MATERIALS[0], AURAS[0]));
  assert.ok(secretItem.totalRarity > commonItem.totalRarity * 10000);
  assert.ok(secretItem.damage > commonItem.damage * 20);
  assert.ok(computeSellValue(secretItem.totalRarity) > computeSellValue(commonItem.totalRarity));
  assert.equal(computeItemTier(mythWeapon, secretMat, secretAura, secretItem.totalRarity), 'Secret');
});

test('storage cap enforces maximum of 3 weapons', () => {
  assert.equal(MAX_STORAGE_SLOTS, 3);
  const item = createRolledItem(WEAPONS[0], MATERIALS[0], AURAS[0]);
  assert.equal(canStoreItem([]), true);
  assert.equal(canStoreItem([item, item]), true);
  assert.equal(canStoreItem([item, item, item]), false);
});

test('promo code smilcode unlocks custom weapon and aura creation with validation', () => {
  assert.equal(isCreatorCode('smilcode'), true);
  assert.equal(isCreatorCode('  SMILCODE '), true);
  assert.equal(isCreatorCode('wrongcode'), false);

  const badWeapon = validateAndBuildCustomWeapon({ name: 'X', archetype: 'sword', rarity: 10, baseDamage: 10, flavor: '' });
  assert.equal(badWeapon.ok, false);

  const goodWeapon = validateAndBuildCustomWeapon({ name: 'Starblade', archetype: 'sword', rarity: 5000, baseDamage: 55, flavor: 'Test' });
  assert.equal(goodWeapon.ok, true);
  if (goodWeapon.ok) assert.equal(goodWeapon.weapon.isCustom, true);

  const goodAura = validateAndBuildCustomAura({
    name: 'Neon Pulse',
    rarity: 1000,
    color: '#22D3EE',
    secondaryColor: '#F43F5E',
    style: 'glitch',
    indieRef: 'Custom',
    damageBonus: 42,
  });
  assert.equal(goodAura.ok, true);
  if (goodAura.ok) assert.equal(goodAura.aura.isCustom, true);
});

test('arena progression, armor HP, and trophy math behave correctly', () => {
  assert.equal(getArenaForTrophies(0).id, 1);
  assert.equal(getArenaForTrophies(120).id, 2);
  assert.equal(getArenaForTrophies(2500).id, 8);
  assert.equal(getNextArena(0)?.id, 2);
  assert.equal(getNextArena(2500), null);

  assert.equal(applyTrophyDelta(0, ARENAS[0], false), 0);
  assert.equal(applyTrophyDelta(50, ARENAS[0], true), 50 + ARENAS[0].trophyWin);

  assert.equal(getPlayerMaxHp('arm_tunic'), BASE_PLAYER_HP);
  assert.ok(getPlayerMaxHp('arm_iron') > BASE_PLAYER_HP + 150);
});

test('weighted rolling respects luck multiplier and custom pool injection', () => {
  const state = createInitialSaveState();
  state.activeBuff = { id: 'b1', name: 'Test 5x', multiplier: 5, remainingRolls: 10 };
  state.permLuckLevel = 2;
  assert.equal(getEffectiveLuck(state, false), 1.5 * 5);
  assert.equal(getEffectiveLuck(state, true), 1.5 * 5 * 4);

  const customAuraRes = validateAndBuildCustomAura({
    name: 'Guaranteed Test Aura',
    rarity: 1,
    color: '#FFFFFF',
    secondaryColor: '#000000',
    style: 'rings',
    indieRef: 'Unit',
    damageBonus: 5,
  });
  assert.ok(customAuraRes.ok);
  const rolled = rollCombination([], [customAuraRes.aura], 10, () => 0.999999);
  assert.ok(rolled.totalRarity >= 1);
  assert.ok(computeStrikeDamage(rolled.damage, 10, true) > computeStrikeDamage(rolled.damage, 0, false));
  assert.ok(pickWeighted(MATERIALS, 1, () => 0.01).id);
  assert.ok(computeWeaponDamage(WEAPONS[0], MATERIALS[0], AURAS[0]) >= 4);
});

test('crates enforce exact cooldowns: 1m, 5m, 20m, 1d, 1w', () => {
  assert.equal(CRATES.length, 5);
  const byId = Object.fromEntries(CRATES.map((c) => [c.id, c]));
  assert.equal(byId.standard.cooldownMs, 60 * 1000);
  assert.equal(byId.gold.cooldownMs, 5 * 60 * 1000);
  assert.equal(byId.black.cooldownMs, 20 * 60 * 1000);
  assert.equal(byId.ultra.cooldownMs, 24 * 60 * 60 * 1000);
  assert.equal(byId.singularity.cooldownMs, 7 * 24 * 60 * 60 * 1000);

  const now = 1_000_000_000;
  assert.equal(isCrateReady(byId.standard, undefined, now), true);
  assert.equal(isCrateReady(byId.standard, now - 30_000, now), false);
  assert.equal(getCrateCooldownRemainingMs(byId.standard, now - 30_000, now), 30_000);
  assert.equal(isCrateReady(byId.standard, now - 60_000, now), true);
  assert.equal(formatCooldown(42_000), '00:42');
  assert.equal(formatCooldown(5 * 60 * 1000 - 1000), '04:59');
  assert.equal(formatCooldown(2 * 86400 * 1000 + 3 * 3600 * 1000 + 12 * 60 * 1000), '2d 3h 12m');
});

test('day-skip potions advance all crate cooldowns by 24h and promo code day grants 10 repeatably', () => {
  assert.equal(isDaySkipCode('day'), true);
  assert.equal(isDaySkipCode(' DAY '), true);
  assert.equal(isDaySkipCode('days'), false);
  assert.equal(DAY_SKIP_CODE_REWARD, 10);

  const now = 5_000_000_000;
  const openedMap = {
    standard: now,
    gold: now,
    black: now,
    ultra: now,
    singularity: now,
  };

  // Rejected with 0 potions
  assert.equal(applyDaySkipPotion(openedMap, 0, now).ok, false);

  // 1 potion unlocks 1m, 5m, 20m, 1d crates immediately and leaves Singularity with 6 days left
  const first = applyDaySkipPotion(openedMap, 10, now);
  assert.equal(first.ok, true);
  if (first.ok) {
    assert.equal(first.remainingPotions, 9);
    assert.equal(first.readyCountAfter, 4);
    const sing = CRATES.find((c) => c.id === 'singularity')!;
    assert.equal(getCrateCooldownRemainingMs(sing, first.nextLastOpenedAt.singularity, now), 6 * DAY_SKIP_MS);

    // 6 more potions fully unlock Singularity
    let curMap = first.nextLastOpenedAt;
    let pots = first.remainingPotions;
    for (let i = 0; i < 6; i++) {
      const next = applyDaySkipPotion(curMap, pots, now);
      assert.equal(next.ok, true);
      if (next.ok) {
        curMap = next.nextLastOpenedAt;
        pots = next.remainingPotions;
      }
    }
    assert.equal(pots, 3);
    assert.equal(isCrateReady(sing, curMap.singularity, now), true);
    // Reject when all crates are already ready
    assert.equal(applyDaySkipPotion(curMap, pots, now).ok, false);
  }
});

test('crate drops award rolled weapon, gold, shards, and golden rolls', () => {
  const ultra = CRATES.find((c) => c.id === 'ultra')!;
  const sing = CRATES.find((c) => c.id === 'singularity')!;

  const uDrop = rollCrateDrop(ultra, [], [], 0, null, () => 0.1);
  assert.ok(uDrop.item.totalRarity >= 1);
  assert.ok(uDrop.goldEarned >= ultra.goldMin && uDrop.goldEarned <= ultra.goldMax);
  assert.ok(uDrop.shardsEarned >= 2);
  assert.equal(uDrop.rollsEarned, 4);

  const sDrop = rollCrateDrop(sing, [], [], 0, null, () => 0.5);
  assert.ok(sDrop.shardsEarned >= 6);
  assert.equal(sDrop.rollsEarned, 10);
});
