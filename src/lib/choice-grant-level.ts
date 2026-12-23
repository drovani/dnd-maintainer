import type { ClassId } from '@/lib/dnd-helpers';
import type { Grant } from '@/types/grants';
import type { ChoiceKey } from '@/types/choices';
import { CLASS_SOURCES } from '@/lib/sources/classes';
import { SUBCLASS_IDS_BY_CLASS, SUBCLASS_SOURCES } from '@/lib/sources/subclasses';
import type { SubclassId } from '@/types/sources';

export interface ChoiceGrantLevel {
  readonly classId: ClassId;
  readonly classLevel: number;
}

function grantsDeclareKey(grants: readonly Grant[], key: string): boolean {
  for (const g of grants) {
    if ('key' in g && g.key === key) return true;
    // Choices nested inside a feature-choice option (e.g. Primal Order Magician's cantrip).
    if (g.type === 'feature-choice' && g.options.some((o) => grantsDeclareKey(o.grants, key))) return true;
  }
  return false;
}

/**
 * The class and class level whose grant declares `choiceKey`, so a level-up decision can be
 * stored on the build row of the level that granted it. Then a level-down that soft-deletes
 * that row also drops the decision, and leveling up again asks for it afresh. Searches the
 * class table first, then its subclasses (some subclass grants use class-origin keys).
 * Returns null for keys no class or subclass declares (species, background, feats, or keys
 * built at runtime).
 */
export function findChoiceGrantLevel(choiceKey: ChoiceKey | string): ChoiceGrantLevel | null {
  const [, origin, id] = choiceKey.split(':');
  if (origin !== 'class' && origin !== 'subclass') return null;

  for (const [classId, subclassIds] of Object.entries(SUBCLASS_IDS_BY_CLASS) as [ClassId, readonly SubclassId[]][]) {
    if (origin === 'class' && classId === id) {
      const source = CLASS_SOURCES.find((c) => c.id === classId);
      const idx = source?.levels.findIndex((lv) => grantsDeclareKey(lv.grants, choiceKey)) ?? -1;
      if (idx >= 0) return { classId, classLevel: idx + 1 };
    }
    const candidates = origin === 'subclass' ? subclassIds.filter((s) => s === id) : classId === id ? subclassIds : [];
    for (const subclassId of candidates) {
      const feature = SUBCLASS_SOURCES[subclassId].features.find((f) => grantsDeclareKey(f.grants, choiceKey));
      if (feature) return { classId, classLevel: feature.classLevel };
    }
  }
  return null;
}
