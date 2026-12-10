import { liveDecisions } from '@/lib/sources/live-decisions';
import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import type { GrantBundle } from '@/types/sources';
import { describe, expect, it } from 'vitest';

describe('liveDecisions', () => {
  it('keeps decisions whose choice is still granted and drops the rest', () => {
    const live = 'spell-choice:feat:magic-initiate:2' as ChoiceKey;
    const stale = 'spell-choice:feat:magic-initiate:0' as ChoiceKey;
    const bundles: GrantBundle[] = [
      {
        source: { origin: 'feat', id: 'magic-initiate' },
        grants: [{ type: 'spell-choice', key: live, count: 2, spellList: 'druid', spellLevel: 0 }],
      },
    ];
    const choices = {
      [live]: { type: 'spell-choice', spellIds: ['druidcraft'] },
      [stale]: { type: 'spell-choice', spellIds: ['guidance'] },
    } as Record<ChoiceKey, ChoiceDecision>;
    expect(Object.keys(liveDecisions(choices, bundles))).toEqual([live]);
  });
});
