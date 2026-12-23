import type { GrantBundle } from '@/types/sources';
import type { AbilityKey, ClassId } from '@/lib/dnd-helpers';
import type { ResolvedAbility, ResolvedFeatSpellcasting, ResolvedSpellcasting, SpellLevel } from '@/types/resolved';
import { getPactMagicSlots, getPreparedSpellCount, getSpellSlots } from '@/lib/dnd-helpers';
import { collectGrantsByType, getClassLevel } from '@/lib/resolver/helpers';
import { getSpellDef } from '@/lib/sources/spells';
import { getLogger } from '@/lib/logger';

const logger = getLogger('resolver');

// NOTE: spell-choice *selections* (which spells the player picked) are consumed
// upstream in collectBundles (src/lib/sources/index.ts), which expands them into
// individual `spell` grants before the bundles reach this function. This resolver
// therefore never needs to inspect raw choices directly; it only sees the
// already-expanded grants. If a future feature requires direct choice consumption
// (e.g. per-resolver filtering), add a `_choices` parameter here at that point.
export function resolveSpellcasting(
  bundles: readonly GrantBundle[],
  abilities: Readonly<Record<AbilityKey, ResolvedAbility>>,
  proficiencyBonus: number,
  level: number
): ResolvedSpellcasting | null {
  const spellcastingGrants = collectGrantsByType(bundles, 'spellcasting');
  const spellGrants = collectGrantsByType(bundles, 'spell');
  const spellChoiceGrants = collectGrantsByType(bundles, 'spell-choice');

  if (spellcastingGrants.length === 0 && spellGrants.length === 0 && spellChoiceGrants.length === 0) return null;

  let ability: AbilityKey | null = null;
  let spellSaveDC: number | null = null;
  let spellAttackBonus: number | null = null;
  let classId: ClassId | null = null;

  // Feat spellcasting (Magic Initiate) is reported separately in `featCasting` below, so it never
  // becomes the main profile.
  const profileGrants = spellcastingGrants.filter((g) => g.grant.source !== 'feat');
  if (profileGrants.length > 0) {
    const primary = profileGrants.find((g) => g.grant.source === 'class') ?? profileGrants[0];
    ability = primary.grant.ability;
    const abilityMod = abilities[ability].modifier;
    spellSaveDC = 8 + proficiencyBonus + abilityMod;
    spellAttackBonus = proficiencyBonus + abilityMod;
    classId = primary.source.origin === 'class' ? primary.source.id : null;
  }

  // Feat/background spellcasting (Magic Initiate): its spells use the ability picked with the feat,
  // so each grant gets its own DC and attack bonus alongside the main (class) profile. Copies of the
  // feat share the plain feat id as their source, so identical entries (same source and ability)
  // collapse into one.
  const featCasting: ResolvedFeatSpellcasting[] = [];
  for (const { grant, source } of spellcastingGrants) {
    if (grant.source !== 'feat' || (source.origin !== 'feat' && source.origin !== 'background')) continue;
    if (
      featCasting.some((e) => e.origin === source.origin && e.sourceId === source.id && e.ability === grant.ability)
    ) {
      continue;
    }
    const mod = abilities[grant.ability].modifier;
    featCasting.push({
      origin: source.origin,
      sourceId: source.id,
      ability: grant.ability,
      spellSaveDC: 8 + proficiencyBonus + mod,
      spellAttackBonus: proficiencyBonus + mod,
    });
  }

  const cantrips: string[] = [];
  const knownSpells: { spellId: string; spellLevel: SpellLevel }[] = [];
  const alwaysPreparedSpells: string[] = [];
  for (const { grant } of spellGrants) {
    if (grant.alwaysPrepared) {
      if (!getSpellDef(grant.spellId)) {
        logger.warn(`always-prepared spell grant references uncatalogued spell "${grant.spellId}"`);
      }
      // The same spell can come from several sources (e.g. Ranger Favored Enemy and Oath of
      // Vengeance both grant Hunter's Mark); list it once.
      if (!alwaysPreparedSpells.includes(grant.spellId)) alwaysPreparedSpells.push(grant.spellId);
    } else {
      const def = getSpellDef(grant.spellId);
      if (!def) {
        logger.warn(`spell grant references uncatalogued spell "${grant.spellId}"`);
        knownSpells.push({ spellId: grant.spellId, spellLevel: 0 });
      } else if (def.level === 0) {
        cantrips.push(grant.spellId);
      } else {
        knownSpells.push({ spellId: grant.spellId, spellLevel: def.level });
      }
    }
  }

  // Aggregate cantrip and leveled-spell counts from spell-choice grants.
  // These represent the number of slots the character has to fill (via choices) —
  // not the choices themselves (those are expanded into spell grants by collectBundles).
  let cantripsKnown = 0;
  const spellsKnownMap = new Map<SpellLevel, number>();
  for (const { grant } of spellChoiceGrants) {
    // Always-prepared picks (e.g. Magic Initiate's level 1 spell) land in alwaysPreparedSpells,
    // not knownSpells, so they don't count toward the known-spells target.
    if (grant.alwaysPrepared && grant.spellLevel > 0) continue;
    if (grant.spellLevel === 0) {
      cantripsKnown += grant.count;
    } else {
      spellsKnownMap.set(grant.spellLevel, (spellsKnownMap.get(grant.spellLevel) ?? 0) + grant.count);
    }
  }
  const spellsKnown = Array.from(spellsKnownMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([lvl, count]) => ({ spellLevel: lvl, count }));

  // TODO(#93): multiclass spell-slot tables not yet implemented; uses character level as class level.
  const isWarlock = classId === 'warlock';
  const pactMagic = isWarlock ? getPactMagicSlots(level) : null;
  const slots = isWarlock ? [] : classId ? getSpellSlots(classId, level) : [];
  // Prepared count follows the casting class's own level (a Cleric 1 / Fighter 9 prepares 4).
  const preparedCount = classId ? getPreparedSpellCount(classId, getClassLevel(bundles, classId)) : 0;

  return {
    ability,
    spellSaveDC,
    spellAttackBonus,
    cantrips,
    cantripsKnown,
    knownSpells,
    spellsKnown,
    alwaysPreparedSpells,
    slots,
    preparedCount,
    pactMagic,
    featCasting,
  };
}
