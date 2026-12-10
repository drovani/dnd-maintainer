import type { SkillId } from '@/lib/dnd-helpers';
import type { ResolvedCharacter } from '@/types/resolved';

/** The skills a resolved character is proficient in, for disabling them in skill-choice pickers. */
export function getProficientSkills(skills: ResolvedCharacter['skills'] | null | undefined): ReadonlySet<SkillId> {
  if (!skills) return new Set();
  return new Set(
    (Object.entries(skills) as [SkillId, ResolvedCharacter['skills'][SkillId]][])
      .filter(([, s]) => s.proficient)
      .map(([id]) => id)
  );
}
