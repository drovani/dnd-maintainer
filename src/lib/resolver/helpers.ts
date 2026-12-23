import type { Grant } from '@/types/grants';
import type { GrantBundle, SourceTag } from '@/types/sources';
import type { ClassId } from '@/lib/dnd-helpers';

export type TaggedGrant<G extends Grant> = {
  readonly grant: G;
  readonly source: SourceTag;
};

// Counts the distinct class levels among class-origin bundles. collectBundles emits one bundle per
// class level, but expansions (e.g. a chosen fighting style) reuse the granting level's source tag,
// so counting bundles directly would over-count.
export function getClassLevel(bundles: readonly GrantBundle[], classId: ClassId): number {
  const levels = new Set<number>();
  for (const b of bundles) {
    if (b.source.origin === 'class' && b.source.id === classId) levels.add(b.source.level);
  }
  return levels.size;
}

type GrantByType = { [G in Grant as G['type']]: G };

export function collectGrantsByType<T extends Grant['type']>(
  bundles: readonly GrantBundle[],
  type: T
): readonly { grant: GrantByType[T]; source: SourceTag }[] {
  const result: { grant: GrantByType[T]; source: SourceTag }[] = [];
  for (const bundle of bundles) {
    for (const grant of bundle.grants) {
      if (grant.type === type) {
        result.push({ grant: grant as GrantByType[T], source: bundle.source });
      }
    }
  }
  return result;
}
