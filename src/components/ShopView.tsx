import { useState } from 'react';
import { FlaskConical, Shield, Sparkles, Sword } from 'lucide-react';
import {
  ARMORS,
  AURA_BY_ID,
  DAY_SKIP_POTION_COST,
  LUCK_BOOSTS,
  MATERIAL_BY_ID,
  SHOP_WEAPONS,
  WEAPON_BY_ID,
} from '../game/catalog';
import { createRolledItem, formatOdds } from '../game/rules';
import { ArmorDef, LuckBoostDef, SaveState, ShopWeaponDef } from '../game/types';
import { WeaponArtwork } from './WeaponArtwork';

interface ShopViewProps {
  save: SaveState;
  onBuyArmor: (armor: ArmorDef) => void;
  onEquipArmor: (armorId: string) => void;
  onBuyBoost: (boost: LuckBoostDef, cost: number) => void;
  onBuySetWeapon: (shopItem: ShopWeaponDef) => void;
  onBuyDaySkipPotion: () => void;
}

type ShopCategory = 'armor' | 'boosts' | 'weapons';

export function ShopView({
  save,
  onBuyArmor,
  onEquipArmor,
  onBuyBoost,
  onBuySetWeapon,
  onBuyDaySkipPotion,
}: ShopViewProps) {
  const [cat, setCat] = useState<ShopCategory>('armor');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F8F3E6]">Forge Shop</h2>
          <p className="text-sm text-[#A5A095]">
            Spend gold on armor HP upgrades, luck boosts, golden rolls, and set weapons.
          </p>
        </div>

        <div className="forge-well flex items-center gap-1 rounded-lg p-1">
          {[
            { id: 'armor', label: 'Armor', icon: Shield },
            { id: 'boosts', label: 'Luck & Rolls', icon: Sparkles },
            { id: 'weapons', label: 'Set Weapons', icon: Sword },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = cat === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCat(tab.id as ShopCategory)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'forge-btn-gold' : 'text-[#A5A095] hover:text-[#F8F3E6]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {cat === 'armor' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ARMORS.map((armor) => {
            const owned = save.ownedArmorIds.includes(armor.id);
            const equipped = save.equippedArmorId === armor.id;
            const affordable = save.gold >= armor.cost;
            return (
              <div
                key={armor.id}
                className="forge-plate animate-forge-card-in flex flex-col justify-between rounded-xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#A5A095]">
                    <span>{armor.tierLabel}</span>
                    <span className="font-mono-num font-bold text-[#34D399]">+{armor.bonusHp} HP</span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div
                      className="forge-well flex h-11 w-11 items-center justify-center rounded-lg"
                      style={{ boxShadow: `inset 0 0 18px ${armor.color}33` }}
                    >
                      <Shield className="h-6 w-6" style={{ color: armor.color }} />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#F8F3E6]">{armor.name}</h3>
                  </div>
                  <p className="mt-3 text-xs text-[#A5A095]">{armor.description}</p>
                </div>

                <div className="mt-5">
                  {equipped ? (
                    <div className="forge-well rounded-md py-2 text-center text-xs font-bold text-[#34D399]">
                      Equipped
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipArmor(armor.id)}
                      className="forge-btn-iron w-full cursor-pointer rounded-md py-2 text-xs font-bold text-[#F5D276]"
                    >
                      Equip Armor
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => onBuyArmor(armor)}
                      className="forge-btn-gold w-full cursor-pointer rounded-md py-2 text-xs font-bold disabled:cursor-not-allowed"
                    >
                      Buy · {armor.cost.toLocaleString()}g
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {cat === 'boosts' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LUCK_BOOSTS.map((boost) => {
            const scaledCost =
              boost.kind === 'permanent' ? Math.round(boost.cost * Math.pow(1.65, save.permLuckLevel)) : boost.cost;
            const affordable = save.gold >= scaledCost;
            return (
              <div
                key={boost.id}
                className="forge-plate animate-forge-card-in flex flex-col justify-between rounded-xl p-5"
              >
                <div>
                  <div className="text-xs font-semibold text-[#F5D276]">
                    {boost.kind === 'permanent'
                      ? `Permanent Upgrade · Level ${save.permLuckLevel}`
                      : boost.kind === 'rolls'
                        ? `Roll Bundle · Owned ${save.luckyRolls}`
                        : `Active Buff · ${boost.durationRolls} rolls`}
                  </div>
                  <h3 className="font-display mt-1 text-lg font-bold text-[#F8F3E6]">{boost.name}</h3>
                  <p className="mt-2 text-sm text-[#A5A095]">{boost.description}</p>
                </div>
                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => onBuyBoost(boost, scaledCost)}
                  className="forge-btn-gold mt-5 w-full cursor-pointer rounded-md py-2.5 text-sm font-bold disabled:cursor-not-allowed"
                >
                  Buy · {scaledCost.toLocaleString()}g
                </button>
              </div>
            );
          })}
          <div className="forge-plate animate-forge-card-in flex flex-col justify-between gap-4 rounded-xl border-[#E879F9]/30 p-5 sm:col-span-2 sm:flex-row sm:items-center lg:col-span-3">
            <div className="flex items-center gap-4">
              <div
                className="forge-well flex h-12 w-12 shrink-0 items-center justify-center rounded-lg"
                style={{ boxShadow: 'inset 0 0 18px rgba(232,121,249,0.28)' }}
              >
                <FlaskConical className="h-6 w-6 text-[#E879F9]" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#E879F9]">
                  Crate Utility · Owned {save.daySkipPotions}
                </div>
                <h3 className="font-display text-lg font-bold text-[#F8F3E6]">Day-Skip Potion</h3>
                <p className="mt-0.5 text-sm text-[#A5A095]">
                  Subtracts 24 hours from all active crate cooldown timers immediately.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={save.gold < DAY_SKIP_POTION_COST}
              onClick={onBuyDaySkipPotion}
              className="forge-btn-teal shrink-0 cursor-pointer rounded-md px-7 py-3 text-sm font-bold whitespace-nowrap disabled:cursor-not-allowed"
            >
              Buy · {DAY_SKIP_POTION_COST.toLocaleString()}g
            </button>
          </div>
        </div>
      )}

      {cat === 'weapons' && (
        <div className="grid gap-4 sm:grid-cols-2">
          {SHOP_WEAPONS.map((sw) => {
            const w = WEAPON_BY_ID[sw.weaponId];
            const m = MATERIAL_BY_ID[sw.materialId];
            const a = AURA_BY_ID[sw.auraId];
            const preview = createRolledItem(w, m, a, sw.id, sw.ability);
            const affordable = save.gold >= sw.cost;
            return (
              <div
                key={sw.id}
                className="forge-plate animate-forge-card-in flex items-start gap-4 rounded-xl p-5"
              >
                <div className="forge-well shrink-0 rounded-lg p-2">
                  <WeaponArtwork archetype={w.archetype} material={m} aura={a} size={86} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold" style={{ color: a.color }}>
                    {a.name} · 1 in {formatOdds(preview.totalRarity)}
                  </div>
                  <h3 className="font-display truncate text-lg font-bold text-[#F8F3E6]">{sw.label}</h3>
                  <p className="mt-1 text-xs text-[#A5A095]">{sw.description}</p>
                  <div className="forge-well mt-2.5 rounded-md px-2.5 py-2 text-xs">
                    <div className="font-bold" style={{ color: sw.ability.color }}>
                      Ability: {sw.ability.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#CFC8B9]">{sw.ability.description}</div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-[#F5D276]">
                      {preview.damage.toLocaleString()} DMG · Evo Ready
                    </span>
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => onBuySetWeapon(sw)}
                      className="forge-btn-gold cursor-pointer rounded-md px-4 py-2 text-xs font-bold disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                    >
                      Buy · {sw.cost.toLocaleString()}g
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
