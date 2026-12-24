import { FormEvent, useState } from 'react';
import { KeyRound, Plus, Trash2 } from 'lucide-react';
import {
  DAY_SKIP_CODE_REWARD,
  isCreatorCode,
  isDaySkipCode,
  validateAndBuildCustomAura,
  validateAndBuildCustomWeapon,
} from '../game/rules';
import { AuraDef, AuraStyle, SaveState, WeaponArchetype, WeaponDef } from '../game/types';

interface PromoViewProps {
  save: SaveState;
  onUnlockCreator: () => void;
  onRedeemDayCode: () => void;
  onAddCustomWeapon: (weapon: WeaponDef) => void;
  onRemoveCustomWeapon: (id: string) => void;
  onAddCustomAura: (aura: AuraDef) => void;
  onRemoveCustomAura: (id: string) => void;
}

const ARCHETYPES: WeaponArchetype[] = [
  'sword', 'greatsword', 'katana', 'bow', 'crossbow', 'spear', 'scythe', 'hammer',
  'axe', 'dagger', 'staff', 'halberd', 'gauntlet', 'glaive', 'rapier', 'trident',
  'chakram', 'flail', 'whip', 'blaster',
];

const AURA_STYLES: AuraStyle[] = [
  'embers', 'sparks', 'orbit', 'hearts', 'vortex', 'glitch', 'petals', 'rings', 'lightning', 'void',
];

export function PromoView({
  save,
  onUnlockCreator,
  onRedeemDayCode,
  onAddCustomWeapon,
  onRemoveCustomWeapon,
  onAddCustomAura,
  onRemoveCustomAura,
}: PromoViewProps) {
  const unlocked = save.unlockedCodes.includes('smilcode');
  const [codeInput, setCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const [wName, setWName] = useState('');
  const [wArch, setWArch] = useState<WeaponArchetype>('sword');
  const [wRarity, setWRarity] = useState('500');
  const [wDmg, setWDmg] = useState('45');
  const [wFlavor, setWFlavor] = useState('');
  const [wFeedback, setWFeedback] = useState<string | null>(null);

  const [aName, setAName] = useState('');
  const [aRarity, setARarity] = useState('750');
  const [aColor, setAColor] = useState('#22D3EE');
  const [aSecColor, setASecColor] = useState('#F43F5E');
  const [aStyle, setAStyle] = useState<AuraStyle>('hearts');
  const [aRef, setARef] = useState('');
  const [aDmg, setADmg] = useState('35');
  const [aFeedback, setAFeedback] = useState<string | null>(null);

  const handleCodeSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isCreatorCode(codeInput)) {
      onUnlockCreator();
      setCodeFeedback({ type: 'ok', msg: 'Creator Forge unlocked! Add custom weapons and auras below.' });
      setCodeInput('');
    } else if (isDaySkipCode(codeInput)) {
      const nextCount = save.daySkipPotions + DAY_SKIP_CODE_REWARD;
      onRedeemDayCode();
      setCodeFeedback({
        type: 'ok',
        msg: `Redeemed "day"! +${DAY_SKIP_CODE_REWARD} Day-Skip Potions added (${nextCount} total). Redeem again anytime!`,
      });
      setCodeInput('');
    } else {
      setCodeFeedback({ type: 'err', msg: 'Invalid promo code. Try again.' });
    }
  };

  const handleCreateWeapon = (e: FormEvent) => {
    e.preventDefault();
    const res = validateAndBuildCustomWeapon({
      name: wName,
      archetype: wArch,
      rarity: Number(wRarity),
      baseDamage: Number(wDmg),
      flavor: wFlavor,
    });
    if (!res.ok) {
      setWFeedback(res.error);
      return;
    }
    onAddCustomWeapon(res.weapon);
    setWName('');
    setWFlavor('');
    setWFeedback(`Added "${res.weapon.name}" to the live RNG roll pool!`);
  };

  const handleCreateAura = (e: FormEvent) => {
    e.preventDefault();
    const res = validateAndBuildCustomAura({
      name: aName,
      rarity: Number(aRarity),
      color: aColor,
      secondaryColor: aSecColor,
      style: aStyle,
      indieRef: aRef,
      damageBonus: Number(aDmg),
    });
    if (!res.ok) {
      setAFeedback(res.error);
      return;
    }
    onAddCustomAura(res.aura);
    setAName('');
    setARef('');
    setAFeedback(`Added "${res.aura.name}" to the live RNG aura pool!`);
  };

  return (
    <div className="space-y-6">
      <section className="forge-plate rounded-xl p-6">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-[#F5D276]" />
          <h2 className="font-display text-2xl font-bold text-[#F8F3E6]">Promo Codes</h2>
        </div>
        <p className="mt-1 text-sm text-[#A5A095]">
          Redeem a secret promo code to unlock bonus forge features.
        </p>

        <form onSubmit={handleCodeSubmit} className="mt-4 flex flex-wrap items-center gap-3">
          <label htmlFor="promo-code-input" className="sr-only">Promo Code</label>
          <input
            id="promo-code-input"
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Enter promo code"
            className="forge-well w-64 rounded-md px-4 py-2.5 text-sm text-[#F1ECE1] placeholder:text-[#6B7280] focus:border-[#E8B84B] focus:outline-none"
          />
          <button
            type="submit"
            className="forge-btn-gold cursor-pointer rounded-md px-6 py-2.5 text-sm font-bold"
          >
            Redeem
          </button>
        </form>

        {codeFeedback && (
          <p className={`mt-3 text-sm font-semibold ${codeFeedback.type === 'ok' ? 'text-[#34D399]' : 'text-[#FB7185]'}`}>
            {codeFeedback.msg}
          </p>
        )}
      </section>

      {unlocked && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="forge-plate rounded-xl p-6">
            <h3 className="font-display text-xl font-bold text-[#F8F3E6]">Add Custom Weapon</h3>
            <p className="mt-1 text-xs text-[#A5A095]">Injects directly into the live RNG weapon pool.</p>

            <form onSubmit={handleCreateWeapon} className="mt-4 space-y-3">
              <div>
                <label htmlFor="cw-name" className="mb-1 block text-xs text-[#CFC8B9]">Weapon Name</label>
                <input
                  id="cw-name"
                  required
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  placeholder="e.g. Solar Edge"
                  className="forge-well w-full rounded-md px-3 py-2 text-sm text-white focus:border-[#E8B84B] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="cw-arch" className="mb-1 block text-xs text-[#CFC8B9]">Shape</label>
                  <select
                    id="cw-arch"
                    value={wArch}
                    onChange={(e) => setWArch(e.target.value as WeaponArchetype)}
                    className="forge-well w-full rounded-md px-2.5 py-2 text-sm text-white focus:border-[#E8B84B] focus:outline-none"
                  >
                    {ARCHETYPES.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cw-rarity" className="mb-1 block text-xs text-[#CFC8B9]">1 in X</label>
                  <input
                    id="cw-rarity"
                    type="number"
                    min="1"
                    max="100000000"
                    value={wRarity}
                    onChange={(e) => setWRarity(e.target.value)}
                    className="forge-well w-full rounded-md px-3 py-2 text-sm text-white focus:border-[#E8B84B] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cw-dmg" className="mb-1 block text-xs text-[#CFC8B9]">Base DMG</label>
                  <input
                    id="cw-dmg"
                    type="number"
                    min="1"
                    max="5000"
                    value={wDmg}
                    onChange={(e) => setWDmg(e.target.value)}
                    className="forge-well w-full rounded-md px-3 py-2 text-sm text-white focus:border-[#E8B84B] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="cw-flavor" className="mb-1 block text-xs text-[#CFC8B9]">Description (optional)</label>
                <input
                  id="cw-flavor"
                  value={wFlavor}
                  onChange={(e) => setWFlavor(e.target.value)}
                  placeholder="Forged in a secret realm."
                  className="forge-well w-full rounded-md px-3 py-2 text-sm text-white focus:border-[#E8B84B] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="forge-btn-gold flex cursor-pointer items-center gap-1.5 rounded-md px-5 py-2.5 text-sm font-bold"
              >
                <Plus className="h-4 w-4" />
                Add Weapon
              </button>
              {wFeedback && <p className="text-xs font-medium text-[#34D399]">{wFeedback}</p>}
            </form>

            {save.customWeapons.length > 0 && (
              <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
                <div className="text-xs font-semibold text-[#A5A095]">Custom Weapons ({save.customWeapons.length})</div>
                {save.customWeapons.map((cw) => (
                  <div key={cw.id} className="forge-well flex items-center justify-between rounded px-3 py-2 text-xs">
                    <span>
                      <strong className="text-[#F5D276]">{cw.name}</strong> · {cw.archetype} · 1/{cw.rarity} · {cw.baseDamage} DMG
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveCustomWeapon(cw.id)}
                      aria-label={`Delete custom weapon ${cw.name}`}
                      className="cursor-pointer text-[#A5A095] hover:text-[#FB7185]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="forge-plate rounded-xl p-6">
            <h3 className="font-display text-xl font-bold text-[#F8F3E6]">Add Custom Aura</h3>
            <p className="mt-1 text-xs text-[#A5A095]">Injects directly into the live RNG aura pool.</p>

            <form onSubmit={handleCreateAura} className="mt-4 space-y-3">
              <div>
                <label htmlFor="ca-name" className="mb-1 block text-xs text-[#CFC8B9]">Aura Name</label>
                <input
                  id="ca-name"
                  required
                  value={aName}
                  onChange={(e) => setAName(e.target.value)}
                  placeholder="e.g. Hyper Nova"
                  className="forge-well w-full rounded-md px-3 py-2 text-sm text-white focus:border-[#2DD4BF] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ca-style" className="mb-1 block text-xs text-[#CFC8B9]">Effect Style</label>
                  <select
                    id="ca-style"
                    value={aStyle}
                    onChange={(e) => setAStyle(e.target.value as AuraStyle)}
                    className="forge-well w-full rounded-md px-2.5 py-2 text-sm text-white focus:border-[#2DD4BF] focus:outline-none"
                  >
                    {AURA_STYLES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ca-rarity" className="mb-1 block text-xs text-[#CFC8B9]">1 in X</label>
                  <input
                    id="ca-rarity"
                    type="number"
                    min="1"
                    max="100000000"
                    value={aRarity}
                    onChange={(e) => setARarity(e.target.value)}
                    className="forge-well w-full rounded-md px-3 py-2 text-sm text-white focus:border-[#2DD4BF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ca-dmg" className="mb-1 block text-xs text-[#CFC8B9]">Bonus DMG</label>
                  <input
                    id="ca-dmg"
                    type="number"
                    min="0"
                    max="5000"
                    value={aDmg}
                    onChange={(e) => setADmg(e.target.value)}
                    className="forge-well w-full rounded-md px-3 py-2 text-sm text-white focus:border-[#2DD4BF] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ca-color" className="mb-1 block text-xs text-[#CFC8B9]">Color 1</label>
                  <input
                    id="ca-color"
                    type="color"
                    value={aColor}
                    onChange={(e) => setAColor(e.target.value)}
                    className="forge-well h-9 w-full cursor-pointer rounded p-0.5"
                  />
                </div>
                <div>
                  <label htmlFor="ca-color2" className="mb-1 block text-xs text-[#CFC8B9]">Color 2</label>
                  <input
                    id="ca-color2"
                    type="color"
                    value={aSecColor}
                    onChange={(e) => setASecColor(e.target.value)}
                    className="forge-well h-9 w-full cursor-pointer rounded p-0.5"
                  />
                </div>
                <div>
                  <label htmlFor="ca-ref" className="mb-1 block text-xs text-[#CFC8B9]">Reference</label>
                  <input
                    id="ca-ref"
                    value={aRef}
                    onChange={(e) => setARef(e.target.value)}
                    placeholder="Optional game"
                    className="forge-well w-full rounded-md px-3 py-2 text-sm text-white focus:border-[#2DD4BF] focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="forge-btn-teal flex cursor-pointer items-center gap-1.5 rounded-md px-5 py-2.5 text-sm font-bold"
              >
                <Plus className="h-4 w-4" />
                Add Aura
              </button>
              {aFeedback && <p className="text-xs font-medium text-[#34D399]">{aFeedback}</p>}
            </form>

            {save.customAuras.length > 0 && (
              <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
                <div className="text-xs font-semibold text-[#A5A095]">Custom Auras ({save.customAuras.length})</div>
                {save.customAuras.map((ca) => (
                  <div key={ca.id} className="forge-well flex items-center justify-between rounded px-3 py-2 text-xs">
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: ca.color }} />
                      <strong style={{ color: ca.color }}>{ca.name}</strong> · 1/{ca.rarity} · +{ca.damageBonus} DMG
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveCustomAura(ca.id)}
                      aria-label={`Delete custom aura ${ca.name}`}
                      className="cursor-pointer text-[#A5A095] hover:text-[#FB7185]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
