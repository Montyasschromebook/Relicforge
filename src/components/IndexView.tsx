import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AURAS, MATERIALS, TIER_COLORS, WEAPONS } from '../game/catalog';
import { formatOdds } from '../game/rules';
import { SaveState } from '../game/types';

interface IndexViewProps {
  save: SaveState;
}

type IndexTab = 'auras' | 'weapons' | 'materials';

export function IndexView({ save }: IndexViewProps) {
  const [tab, setTab] = useState<IndexTab>('auras');
  const [query, setQuery] = useState('');
  const [indieOnly, setIndieOnly] = useState(false);

  const allWeapons = useMemo(() => [...WEAPONS, ...save.customWeapons], [save.customWeapons]);
  const allAuras = useMemo(() => [...AURAS, ...save.customAuras], [save.customAuras]);

  const discoveredWSet = useMemo(() => new Set(save.discoveredWeapons), [save.discoveredWeapons]);
  const discoveredMSet = useMemo(() => new Set(save.discoveredMaterials), [save.discoveredMaterials]);
  const discoveredASet = useMemo(() => new Set(save.discoveredAuras), [save.discoveredAuras]);

  const q = query.trim().toLowerCase();

  const filteredAuras = allAuras.filter((a) => {
    if (indieOnly && !a.indieRef) return false;
    if (!q) return true;
    return a.name.toLowerCase().includes(q) || (a.indieRef ?? '').toLowerCase().includes(q);
  });

  const filteredWeapons = allWeapons.filter((w) => !q || w.name.toLowerCase().includes(q));
  const filteredMaterials = MATERIALS.filter((m) => !q || m.name.toLowerCase().includes(q));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#F8F3E6]">Codex Index</h2>
          <p className="text-sm text-[#A5A095]">
            Weapons {save.discoveredWeapons.length}/{allWeapons.length} · Materials {save.discoveredMaterials.length}/{MATERIALS.length} · Auras {save.discoveredAuras.length}/{allAuras.length}
          </p>
        </div>

        <div className="forge-well flex items-center gap-1 rounded-lg p-1">
          {[
            { id: 'auras', label: `Auras (${allAuras.length})` },
            { id: 'weapons', label: `Weapons (${allWeapons.length})` },
            { id: 'materials', label: `Materials (${MATERIALS.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as IndexTab)}
              className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id ? 'forge-btn-gold' : 'text-[#A5A095] hover:text-[#F8F3E6]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${tab}...`}
            aria-label={`Search ${tab}`}
            className="forge-well w-full rounded-md py-2 pr-3 pl-9 text-sm text-[#F1ECE1] placeholder:text-[#6B7280] focus:border-[#E8B84B] focus:outline-none"
          />
        </div>
        {tab === 'auras' && (
          <button
            type="button"
            onClick={() => setIndieOnly((v) => !v)}
            className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-bold transition-colors ${
              indieOnly ? 'forge-btn-gold' : 'forge-btn-iron'
            }`}
          >
            Indie Refs Only
          </button>
        )}
      </div>

      {tab === 'auras' && (
        <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredAuras.map((a) => {
            const found = discoveredASet.has(a.id) || Boolean(a.isCustom);
            return (
              <div
                key={a.id}
                className={`rounded-lg p-3 ${found ? 'forge-plate' : 'forge-well opacity-75'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold" style={{ color: found ? a.color : '#8D95A5' }}>
                    {a.name}
                  </span>
                  <span className="font-mono-num shrink-0 text-[11px] text-[#A5A095]">
                    1/{formatOdds(a.rarity)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#8E96A5]">
                  <span>{a.indieRef ? a.indieRef : a.tier}</span>
                  <span>{found ? 'Found' : 'Undiscovered'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'weapons' && (
        <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredWeapons.map((w) => {
            const found = discoveredWSet.has(w.id) || Boolean(w.isCustom);
            return (
              <div
                key={w.id}
                className={`rounded-lg p-3 ${found ? 'forge-plate' : 'forge-well opacity-75'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="truncate text-sm font-bold"
                    style={{ color: found ? TIER_COLORS[w.tier] : '#8D95A5' }}
                  >
                    {w.name}
                  </span>
                  <span className="font-mono-num shrink-0 text-[11px] text-[#A5A095]">
                    1/{formatOdds(w.rarity)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#8E96A5]">
                  <span>{w.archetype} · {w.baseDamage} DMG</span>
                  <span>{found ? 'Found' : 'Locked'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'materials' && (
        <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {filteredMaterials.map((m) => {
            const found = discoveredMSet.has(m.id);
            return (
              <div
                key={m.id}
                className={`rounded-lg p-3 ${found ? 'forge-plate' : 'forge-well opacity-75'}`}
              >
                <div className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 shrink-0 rounded-sm border border-black/40" style={{ backgroundColor: m.color }} />
                  <span className="truncate text-sm font-bold text-[#F1ECE1]">{m.name}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#A5A095]">
                  <span className="font-mono-num">1/{formatOdds(m.rarity)}</span>
                  <span>{m.damageMult.toFixed(2)}x</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
