import { getLogger } from '@/lib/logger';
import type { PendingChoice } from '@/types/resolved';

const logger = getLogger('builder-choice-claims');

/**
 * Whether one of the character builder's dedicated steps renders a picker for `choice`.
 * Pending choices this returns false for are shown in the builder's catch-all "Other
 * choices" section, so nothing that blocks Finalize can stay hidden (#278).
 *
 * Mirrors each step's own filter; keep the two in sync when a step starts or stops
 * handling a choice. The switch is exhaustive, so a new PendingChoice type fails
 * typecheck until it is assigned here.
 */
export function isClaimedByBuilderStep(choice: PendingChoice): boolean {
  const origin = choice.source.origin;
  switch (choice.type) {
    // Skills step: every skill-choice and expertise-choice grant, any origin.
    case 'skill-choice':
    case 'expertise-choice':
      return true;
    // Proficiencies step: every language/tool choice, any origin.
    case 'language-choice':
    case 'tool-choice':
      return true;
    // Equipment step: weapon masteries (any origin) and the class loadout bundles.
    case 'weapon-mastery-choice':
      return true;
    case 'bundle-choice':
      return origin === 'class';
    // Class Features step: subclass, fighting styles, class/subclass feature options, class spells.
    case 'subclass':
    case 'fighting-style-choice':
      return true;
    case 'feature-choice':
      // Feat and background options (Magic Initiate list and ability, ...) are on the Origin step.
      return origin === 'class' || origin === 'subclass' || origin === 'feat' || origin === 'background';
    case 'spell-choice':
      // Class spells are on the Class Features step; background and feat picks (Magic Initiate) on Origin.
      return origin === 'class' || origin === 'background' || origin === 'feat';
    // Origin step: species lineage and the species origin-feat pick.
    case 'lineage-choice':
    case 'feat-choice':
      return origin === 'species';
    // Abilities step: the background's ability score increase.
    case 'asi':
      return origin === 'background';
    // No step renders these.
    case 'ability-choice':
    case 'saving-throw-choice':
    case 'damage-choice':
      return false;
    default: {
      // Unreachable while the switch is exhaustive. At runtime (stale data, a cast), show the
      // choice in the catch-all rather than hide something that blocks Finalize.
      const unhandled: never = choice;
      logger.warn('Unknown pending choice type; showing it under Other choices', unhandled);
      return false;
    }
  }
}
