import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Coins,
  FlaskConical,
  Gem,
  KeyRound,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AURA_BY_ID, BATTLEPASS_TIERS, DAY_SKIP_POTION_COST, MATERIAL_BY_ID, WEAPON_BY_ID } from './game/catalog';
import { soundEngine } from './game/audio';
import {
  applyDaySkipPotion,
  BP_XP_ROLL,
  BP_XP_SHOP,
  canStoreItem,
  createRolledItem,
  DAY_SKIP_CODE_REWARD,
  evolveItem,
} from './game/rules';
import { loadSaveState, persistSaveState } from './game/storage';
import {
  AppView,
  ArenaDef,
  ArmorDef,
  AuraDef,
  CrateOpenResult,
  LuckBoostDef,
  RolledItem,
  SaveState,
  ShopWeaponDef,
  WeaponDef,
} from './game/types';
import { ArenaView } from './components/ArenaView';
import { ForgeView } from './components/ForgeView';
import { IndexView } from './components/IndexView';
import { PassView } from './components/PassView';
import { PromoView } from './components/PromoView';
import { ShopView } from './components/ShopView';
import { TitleScreen } from './components/TitleScreen';

function hasAutostart(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [started, setStarted] = useState(() => hasAutostart());
  const [view, setView] = useState<AppView>('forge');
  const [save, setSave] = useState<SaveState>(() => loadSaveState());
  const [toast, setToast] = useState<string | null>(null);

  // Sync body state for accessibility & automated checks
  useEffect(() => {
    document.body.dataset.state = started ? 'playing' : 'title';
  }, [started]);

  // Persist save changes to localStorage
  useEffect(() => {
    persistSaveState(save);
    soundEngine.setMuted(save.muted);
  }, [save]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const handleStart = useCallback(() => {
    soundEngine.playClick();
    setStarted(true);
    document.body.dataset.state = 'playing';
  }, []);

  const addDiscovery = (prev: SaveState, item: RolledItem) => ({
    discoveredWeapons: prev.discoveredWeapons.includes(item.weapon.id)
      ? prev.discoveredWeapons
      : [...prev.discoveredWeapons, item.weapon.id],
    discoveredMaterials: prev.discoveredMaterials.includes(item.material.id)
      ? prev.discoveredMaterials
      : [...prev.discoveredMaterials, item.material.id],
    discoveredAuras: prev.discoveredAuras.includes(item.aura.id)
      ? prev.discoveredAuras
      : [...prev.discoveredAuras, item.aura.id],
  });

  const handleRollComplete = useCallback((item: RolledItem, usedGolden: boolean) => {
    setSave((prev) => {
      const nextBuff =
        prev.activeBuff && prev.activeBuff.remainingRolls > 1
          ? { ...prev.activeBuff, remainingRolls: prev.activeBuff.remainingRolls - 1 }
          : null;
      return {
        ...prev,
        totalRolls: prev.totalRolls + 1,
        bestRarity: Math.max(prev.bestRarity, item.totalRarity),
        luckyRolls: usedGolden ? Math.max(0, prev.luckyRolls - 1) : prev.luckyRolls,
        battlepassXp: prev.battlepassXp + BP_XP_ROLL,
        activeBuff: nextBuff,
        ...addDiscovery(prev, item),
      };
    });
  }, []);

  const handleEquipPending = useCallback(
    (item: RolledItem) => {
      soundEngine.playClick();
      setSave((prev) => {
        const old = prev.equipped;
        const canStoreOld = canStoreItem(prev.storage);
        return {
          ...prev,
          equipped: item,
          storage: canStoreOld ? [...prev.storage, old] : prev.storage,
          gold: canStoreOld ? prev.gold : prev.gold + old.sellValue,
        };
      });
      showToast(`Equipped ${item.material.name} ${item.weapon.name}!`);
    },
    [showToast],
  );

  const handleStorePending = useCallback(
    (item: RolledItem, replaceIndex?: number) => {
      soundEngine.playClick();
      setSave((prev) => {
        if (replaceIndex !== undefined && prev.storage[replaceIndex]) {
          const sold = prev.storage[replaceIndex];
          const nextStorage = [...prev.storage];
          nextStorage[replaceIndex] = item;
          showToast(`Stored ${item.weapon.name} (sold ${sold.weapon.name} +${sold.sellValue}g)`);
          return { ...prev, storage: nextStorage, gold: prev.gold + sold.sellValue };
        }
        if (!canStoreItem(prev.storage)) return prev;
        showToast(`Stored ${item.material.name} ${item.weapon.name}`);
        return { ...prev, storage: [...prev.storage, item] };
      });
    },
    [showToast],
  );

  const handleSellPending = useCallback(
    (item: RolledItem) => {
      soundEngine.playCoin();
      setSave((prev) => ({ ...prev, gold: prev.gold + item.sellValue }));
      showToast(`Sold for +${item.sellValue.toLocaleString()}g`);
    },
    [showToast],
  );

  const handleEquipStored = useCallback((index: number) => {
    soundEngine.playClick();
    setSave((prev) => {
      const picked = prev.storage[index];
      if (!picked) return prev;
      const nextStorage = [...prev.storage];
      nextStorage[index] = prev.equipped;
      return { ...prev, equipped: picked, storage: nextStorage };
    });
  }, []);

  const handleSellStored = useCallback(
    (index: number) => {
      soundEngine.playCoin();
      setSave((prev) => {
        const picked = prev.storage[index];
        if (!picked) return prev;
        const nextStorage = prev.storage.filter((_, i) => i !== index);
        showToast(`Sold ${picked.weapon.name} (+${picked.sellValue}g)`);
        return { ...prev, storage: nextStorage, gold: prev.gold + picked.sellValue };
      });
    },
    [showToast],
  );

  const handleBuyArmor = useCallback(
    (armor: ArmorDef) => {
      setSave((prev) => {
        if (prev.gold < armor.cost || prev.ownedArmorIds.includes(armor.id)) return prev;
        soundEngine.playCoin();
        showToast(`Bought & equipped ${armor.name} (+${armor.bonusHp} HP · +${BP_XP_SHOP} XP)`);
        return {
          ...prev,
          gold: prev.gold - armor.cost,
          battlepassXp: prev.battlepassXp + BP_XP_SHOP,
          ownedArmorIds: [...prev.ownedArmorIds, armor.id],
          equippedArmorId: armor.id,
        };
      });
    },
    [showToast],
  );

  const handleEquipArmor = useCallback(
    (armorId: string) => {
      soundEngine.playClick();
      setSave((prev) => ({ ...prev, equippedArmorId: armorId }));
    },
    [],
  );

  const handleBuyBoost = useCallback(
    (boost: LuckBoostDef, cost: number) => {
      setSave((prev) => {
        if (prev.gold < cost) return prev;
        soundEngine.playCoin();
        if (boost.kind === 'permanent') {
          showToast('Forge Blessing upgraded (+25% permanent luck)!');
          return { ...prev, gold: prev.gold - cost, battlepassXp: prev.battlepassXp + BP_XP_SHOP, permLuckLevel: prev.permLuckLevel + 1 };
        }
        if (boost.kind === 'rolls') {
          showToast(`Purchased +${boost.bonusRolls} Golden Rolls!`);
          return { ...prev, gold: prev.gold - cost, battlepassXp: prev.battlepassXp + BP_XP_SHOP, luckyRolls: prev.luckyRolls + (boost.bonusRolls ?? 5) };
        }
        showToast(`Activated ${boost.name} for ${boost.durationRolls} rolls!`);
        return {
          ...prev,
          gold: prev.gold - cost,
          battlepassXp: prev.battlepassXp + BP_XP_SHOP,
          activeBuff: {
            id: boost.id,
            name: boost.name,
            multiplier: boost.multiplier ?? 2,
            remainingRolls: boost.durationRolls ?? 10,
          },
        };
      });
    },
    [showToast],
  );

  const handleBuySetWeapon = useCallback(
    (sw: ShopWeaponDef) => {
      setSave((prev) => {
        if (prev.gold < sw.cost) return prev;
        const w = WEAPON_BY_ID[sw.weaponId];
        const m = MATERIAL_BY_ID[sw.materialId];
        const a = AURA_BY_ID[sw.auraId];
        const item = createRolledItem(w, m, a, undefined, sw.ability);
        soundEngine.playCoin();
        const stored = canStoreItem(prev.storage);
        showToast(stored ? `Bought ${sw.label} (added to Storage)` : `Bought & equipped ${sw.label}`);
        return {
          ...prev,
          gold: prev.gold - sw.cost,
          battlepassXp: prev.battlepassXp + BP_XP_SHOP,
          bestRarity: Math.max(prev.bestRarity, item.totalRarity),
          equipped: stored ? prev.equipped : item,
          storage: stored ? [...prev.storage, item] : prev.storage,
          ...addDiscovery(prev, item),
        };
      });
    },
    [showToast],
  );

  const handleBattleResult = useCallback(
    (won: boolean, goldEarned: number, xpEarned: number, newTrophies: number, arenaChangedTo: ArenaDef | null) => {
      setSave((prev) => ({
        ...prev,
        gold: prev.gold + goldEarned,
        battlepassXp: prev.battlepassXp + xpEarned,
        trophies: newTrophies,
        wins: won ? prev.wins + 1 : prev.wins,
        losses: won ? prev.losses : prev.losses + 1,
      }));
      if (arenaChangedTo) {
        showToast(`Promoted to ${arenaChangedTo.name}!`);
      }
    },
    [showToast],
  );

  const handleClaimPassTier = useCallback(
    (tierNum: number) => {
      setSave((prev) => {
        const tierDef = BATTLEPASS_TIERS.find((t) => t.tier === tierNum);
        if (!tierDef || prev.battlepassXp < tierDef.xpRequired || prev.claimedPassTiers.includes(tierNum)) {
          return prev;
        }
        soundEngine.playReveal('Rare');
        showToast(`Claimed Tier ${tierNum}: ${tierDef.reward.label}!`);
        return {
          ...prev,
          claimedPassTiers: [...prev.claimedPassTiers, tierNum],
          evoShards: tierDef.reward.kind === 'shards' ? prev.evoShards + tierDef.reward.amount : prev.evoShards,
          gold: tierDef.reward.kind === 'gold' ? prev.gold + tierDef.reward.amount : prev.gold,
          luckyRolls: tierDef.reward.kind === 'rolls' ? prev.luckyRolls + tierDef.reward.amount : prev.luckyRolls,
        };
      });
    },
    [showToast],
  );

  const handleClaimAllPass = useCallback(() => {
    setSave((prev) => {
      const unclaimed = BATTLEPASS_TIERS.filter(
        (t) => prev.battlepassXp >= t.xpRequired && !prev.claimedPassTiers.includes(t.tier),
      );
      if (unclaimed.length === 0) return prev;
      let shards = 0;
      let gold = 0;
      let rolls = 0;
      for (const u of unclaimed) {
        if (u.reward.kind === 'shards') shards += u.reward.amount;
        if (u.reward.kind === 'gold') gold += u.reward.amount;
        if (u.reward.kind === 'rolls') rolls += u.reward.amount;
      }
      soundEngine.playReveal('Legendary');
      showToast(`Claimed ${unclaimed.length} Free Pass tiers!`);
      return {
        ...prev,
        claimedPassTiers: [...prev.claimedPassTiers, ...unclaimed.map((u) => u.tier)],
        evoShards: prev.evoShards + shards,
        gold: prev.gold + gold,
        luckyRolls: prev.luckyRolls + rolls,
      };
    });
  }, [showToast]);

  const handleEvolveEquipped = useCallback(() => {
    setSave((prev) => {
      const res = evolveItem(prev.equipped, prev.evoShards);
      if (!res.ok) {
        showToast(res.error);
        return prev;
      }
      soundEngine.playEvo();
      showToast(`Evolved into ${res.item.evolvedName}!`);
      return { ...prev, equipped: res.item, evoShards: res.remainingShards };
    });
  }, [showToast]);

  const handleEvolveStored = useCallback(
    (index: number) => {
      setSave((prev) => {
        const target = prev.storage[index];
        if (!target) return prev;
        const res = evolveItem(target, prev.evoShards);
        if (!res.ok) {
          showToast(res.error);
          return prev;
        }
        const nextStorage = [...prev.storage];
        nextStorage[index] = res.item;
        soundEngine.playEvo();
        showToast(`Evolved into ${res.item.evolvedName}!`);
        return { ...prev, storage: nextStorage, evoShards: res.remainingShards };
      });
    },
    [showToast],
  );

  const handleUnlockCreator = useCallback(() => {
    soundEngine.playReveal('Legendary');
    setSave((prev) =>
      prev.unlockedCodes.includes('smilcode')
        ? prev
        : { ...prev, unlockedCodes: [...prev.unlockedCodes, 'smilcode'] },
    );
  }, []);

  const handleRedeemDayCode = useCallback(() => {
    soundEngine.playHeal();
    setSave((prev) => {
      const nextPotions = prev.daySkipPotions + DAY_SKIP_CODE_REWARD;
      showToast(`Code "day" redeemed! +${DAY_SKIP_CODE_REWARD} Day-Skip Potions (${nextPotions} total)`);
      return { ...prev, daySkipPotions: nextPotions };
    });
  }, [showToast]);

  const handleCrateOpened = useCallback((result: CrateOpenResult, openedAt: number) => {
    setSave((prev) => ({
      ...prev,
      gold: prev.gold + result.goldEarned,
      evoShards: prev.evoShards + result.shardsEarned,
      luckyRolls: prev.luckyRolls + result.rollsEarned,
      battlepassXp: prev.battlepassXp + result.xpEarned,
      bestRarity: Math.max(prev.bestRarity, result.item.totalRarity),
      totalCratesOpened: prev.totalCratesOpened + 1,
      crateLastOpenedAt: {
        ...prev.crateLastOpenedAt,
        [result.crate.id]: openedAt,
      },
      ...addDiscovery(prev, result.item),
    }));
  }, []);

  const handleUseDaySkipPotion = useCallback(() => {
    setSave((prev) => {
      const res = applyDaySkipPotion(prev.crateLastOpenedAt, prev.daySkipPotions);
      if (!res.ok) {
        showToast(res.error);
        return prev;
      }
      soundEngine.playEvo();
      showToast(`Skipped 1 day! ${res.readyCountAfter} / 5 crates ready (${res.remainingPotions} potions left)`);
      return {
        ...prev,
        crateLastOpenedAt: res.nextLastOpenedAt,
        daySkipPotions: res.remainingPotions,
      };
    });
  }, [showToast]);

  const handleBuyDaySkipPotion = useCallback(() => {
    setSave((prev) => {
      if (prev.gold < DAY_SKIP_POTION_COST) return prev;
      soundEngine.playCoin();
      showToast(`Bought 1 Day-Skip Potion (+${BP_XP_SHOP} Pass XP)`);
      return {
        ...prev,
        gold: prev.gold - DAY_SKIP_POTION_COST,
        battlepassXp: prev.battlepassXp + BP_XP_SHOP,
        daySkipPotions: prev.daySkipPotions + 1,
      };
    });
  }, [showToast]);

  const handleAddCustomWeapon = useCallback(
    (weapon: WeaponDef) => {
      soundEngine.playClick();
      setSave((prev) => ({ ...prev, customWeapons: [...prev.customWeapons, weapon] }));
    },
    [],
  );

  const handleRemoveCustomWeapon = useCallback((id: string) => {
    setSave((prev) => ({ ...prev, customWeapons: prev.customWeapons.filter((w) => w.id !== id) }));
  }, []);

  const handleAddCustomAura = useCallback(
    (aura: AuraDef) => {
      soundEngine.playClick();
      setSave((prev) => ({ ...prev, customAuras: [...prev.customAuras, aura] }));
    },
    [],
  );

  const handleRemoveCustomAura = useCallback((id: string) => {
    setSave((prev) => ({ ...prev, customAuras: prev.customAuras.filter((a) => a.id !== id) }));
  }, []);

  if (!started) {
    return <TitleScreen onStart={handleStart} />;
  }

  const navItems: { id: AppView; label: string; icon: typeof Sparkles }[] = [
    { id: 'forge', label: 'Forge', icon: Sparkles },
    { id: 'arena', label: 'Arena', icon: Swords },
    { id: 'shop', label: 'Shop', icon: ShoppingBag },
    { id: 'pass', label: 'Pass', icon: Gem },
    { id: 'index', label: 'Index', icon: BookOpen },
    { id: 'promo', label: 'Promo', icon: KeyRound },
  ];

  return (
    <div className="forge-grain min-h-screen bg-[#080B10] text-[#F3EDE0]">
      {/* Handcrafted Forged-Iron Navigation Bar */}
      <header className="forge-topbar sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-6">
          <div className="font-display text-lg font-extrabold tracking-[0.12em] text-[#F5D276] whitespace-nowrap shrink-0">
            Relic Forge
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setView(item.id);
                  }}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'forge-btn-gold' : 'text-[#A6A093] hover:bg-white/6 hover:text-[#F8F3E6]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3.5 shrink-0">
            <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-[#F5D276]" aria-label={`Gold ${save.gold}`}>
              <Coins className="h-4 w-4" />
              <span>{save.gold.toLocaleString()}</span>
            </div>
            <div className="hidden items-center gap-1 font-mono-num text-sm font-bold text-[#2DD4BF] md:flex" aria-label={`Evo Shards ${save.evoShards}`}>
              <Gem className="h-4 w-4" />
              <span>{save.evoShards}</span>
            </div>
            <div className="hidden items-center gap-1 font-mono-num text-sm font-bold text-[#E879F9] lg:flex" aria-label={`Day-Skip Potions ${save.daySkipPotions}`}>
              <FlaskConical className="h-4 w-4" />
              <span>{save.daySkipPotions}</span>
            </div>
            <div className="hidden items-center gap-1 font-mono-num text-sm font-bold text-[#38BDF8] sm:flex" aria-label={`Trophies ${save.trophies}`}>
              <Trophy className="h-4 w-4" />
              <span>{save.trophies.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={() => setSave((prev) => ({ ...prev, muted: !prev.muted }))}
              aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
              className="forge-btn-iron flex h-8 w-8 cursor-pointer items-center justify-center rounded text-[#A6A093] hover:text-white"
            >
              {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">
        {view === 'forge' && (
          <ForgeView
            save={save}
            onRollComplete={handleRollComplete}
            onCrateOpened={handleCrateOpened}
            onUseDaySkipPotion={handleUseDaySkipPotion}
            onEquipPending={handleEquipPending}
            onStorePending={handleStorePending}
            onSellPending={handleSellPending}
            onEquipStored={handleEquipStored}
            onSellStored={handleSellStored}
            onEvolveEquipped={handleEvolveEquipped}
            onEvolveStored={handleEvolveStored}
            onGoArena={() => setView('arena')}
          />
        )}
        {view === 'arena' && (
          <ArenaView
            save={save}
            onBattleResult={handleBattleResult}
            onGoShop={() => setView('shop')}
            onGoForge={() => setView('forge')}
          />
        )}
        {view === 'shop' && (
          <ShopView
            save={save}
            onBuyArmor={handleBuyArmor}
            onEquipArmor={handleEquipArmor}
            onBuyBoost={handleBuyBoost}
            onBuySetWeapon={handleBuySetWeapon}
            onBuyDaySkipPotion={handleBuyDaySkipPotion}
          />
        )}
        {view === 'pass' && (
          <PassView
            save={save}
            onClaimTier={handleClaimPassTier}
            onClaimAll={handleClaimAllPass}
            onEvolveEquipped={handleEvolveEquipped}
            onEvolveStored={handleEvolveStored}
          />
        )}
        {view === 'index' && <IndexView save={save} />}
        {view === 'promo' && (
          <PromoView
            save={save}
            onUnlockCreator={handleUnlockCreator}
            onRedeemDayCode={handleRedeemDayCode}
            onAddCustomWeapon={handleAddCustomWeapon}
            onRemoveCustomWeapon={handleRemoveCustomWeapon}
            onAddCustomAura={handleAddCustomAura}
            onRemoveCustomAura={handleRemoveCustomAura}
          />
        )}
      </main>

      {toast && (
        <div
          role="status"
          className="forge-plate animate-forge-reveal fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-md border-[#E8B84B]/45 px-5 py-2.5 text-sm font-semibold text-[#F8F3E6]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
