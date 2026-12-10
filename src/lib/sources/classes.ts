import { makeQuickBuild, type ClassSource } from '@/types/sources';
import { createChoiceKey } from '@/types/choices';
import { FIGHTING_STYLE_IDS } from '@/lib/dnd-helpers';

const EMPTY_LEVEL = { grants: [] } as const;

const ROGUE_SKILL_POOL = [
  'acrobatics',
  'athletics',
  'deception',
  'insight',
  'intimidation',
  'investigation',
  'perception',
  'performance',
  'persuasion',
  'sleightofhand',
  'stealth',
] as const;

export const CLASS_SOURCES: readonly ClassSource[] = [
  // ─── Barbarian ───────────────────────────────────────────────────────────────
  {
    id: 'barbarian',
    primaryAbility: 'str',
    quickBuild: makeQuickBuild({
      highestAbility: ['str'],
      secondaryAbility: 'con',
      suggestedBackground: 'soldier',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 12 },
          { type: 'proficiency', category: 'armor', id: 'light' },
          { type: 'proficiency', category: 'armor', id: 'medium' },
          { type: 'proficiency', category: 'armor', id: 'shields' },
          { type: 'proficiency', category: 'weapon', id: 'simple' },
          { type: 'proficiency', category: 'weapon', id: 'martial' },
          { type: 'proficiency', category: 'saving-throw', id: 'str' },
          { type: 'proficiency', category: 'saving-throw', id: 'con' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'barbarian', 0),
            count: 2,
            from: ['athletics', 'animalhandling', 'intimidation', 'nature', 'perception', 'survival'],
          },
          { type: 'feature', feature: { id: 'barbarian-rage' } },
          {
            type: 'resource-pool',
            poolId: 'rage',
            max: {
              mode: 'level-steps',
              classId: 'barbarian',
              steps: [
                { minLevel: 1, value: 2 },
                { minLevel: 3, value: 3 },
                { minLevel: 6, value: 4 },
                { minLevel: 12, value: 5 },
                { minLevel: 17, value: 6 },
              ],
            },
            // Regain one expended use on a Short Rest and all on a Long Rest (SRD 5.2.1).
            regen: { mode: 'compound', shortRestAmount: 1 },
          },
          { type: 'feature', feature: { id: 'barbarian-unarmored-defense' } },
          { type: 'feature', feature: { id: 'barbarian-weapon-mastery' } },
          { type: 'armor-class', calculation: { mode: 'unarmored', formula: 'barbarian' } },
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'barbarian', 0),
            count: 2,
          },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'barbarian', 0),
            category: 'loadout',
            bundleIds: ['barbarian-loadout'],
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'barbarian-reckless-attack' } },
          { type: 'feature', feature: { id: 'barbarian-danger-sense' } },
        ],
      },
      {
        grants: [
          { type: 'subclass', classId: 'barbarian', key: createChoiceKey('subclass', 'class', 'barbarian', 0) },
          { type: 'feature', feature: { id: 'barbarian-primal-knowledge' } },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'barbarian', 1),
            count: 1,
            from: ['athletics', 'animalhandling', 'intimidation', 'nature', 'perception', 'survival'],
          },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'barbarian', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'barbarian', 0),
            from: null,
            category: 'general',
          },
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'barbarian', 1),
            count: 1,
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'barbarian-extra-attack' } },
          { type: 'feature', feature: { id: 'barbarian-fast-movement' } },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'feature', feature: { id: 'barbarian-feral-instinct' } },
          { type: 'feature', feature: { id: 'barbarian-instinctive-pounce' } },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'barbarian', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'barbarian', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'barbarian-brutal-strike' } }] },
      {
        grants: [
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'barbarian', 2),
            count: 1,
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'barbarian-relentless-rage' } }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'barbarian', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'barbarian', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'barbarian-improved-brutal-strike' } }] },
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'barbarian-persistent-rage' } }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'barbarian', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'barbarian', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'barbarian-improved-brutal-strike-2' } }] },
      { grants: [{ type: 'feature', feature: { id: 'barbarian-indomitable-might' } }] },
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'barbarian', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'barbarian-primal-champion' } },
          { type: 'ability-bonus', ability: 'str', bonus: 4, maxScore: 25 },
          { type: 'ability-bonus', ability: 'con', bonus: 4, maxScore: 25 },
        ],
      },
    ],
  },

  // ─── Bard ─────────────────────────────────────────────────────────────────
  {
    id: 'bard',
    primaryAbility: 'cha',
    quickBuild: makeQuickBuild({
      highestAbility: ['cha'],
      secondaryAbility: 'dex',
      suggestedBackground: 'entertainer',
    }),
    levels: [
      {
        // L1
        grants: [
          { type: 'hit-die', die: 8 },
          { type: 'proficiency', category: 'armor', id: 'light' },
          { type: 'proficiency', category: 'weapon', id: 'simple' },
          { type: 'proficiency', category: 'weapon', id: 'handcrossbow' },
          { type: 'proficiency', category: 'weapon', id: 'longsword' },
          { type: 'proficiency', category: 'weapon', id: 'rapier' },
          { type: 'proficiency', category: 'weapon', id: 'shortsword' },
          { type: 'proficiency', category: 'saving-throw', id: 'dex' },
          { type: 'proficiency', category: 'saving-throw', id: 'cha' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'bard', 0),
            count: 3,
            from: null,
          },
          {
            type: 'proficiency-choice',
            category: 'tool',
            key: createChoiceKey('tool-choice', 'class', 'bard', 1),
            count: 3,
            from: ['bagpipes', 'drum', 'dulcimer', 'flute', 'lute', 'lyre', 'horn', 'panflute', 'shawm', 'viol'],
          },
          { type: 'spellcasting', ability: 'cha', source: 'class' },
          { type: 'feature', feature: { id: 'bard-bardic-inspiration' } },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'bard', 0),
            category: 'loadout',
            bundleIds: ['bard-loadout'],
          },
          { type: 'armor-class', calculation: { mode: 'armored' } },
          // Cantrips: +2 at L1 (index 0)
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 0),
            count: 2,
            spellList: 'bard',
            spellLevel: 0,
          },
          // Spells known: +4 at L1 (highest spell level available: 1)
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 3),
            count: 4,
            spellList: 'bard',
            spellLevel: 1,
          },
        ],
      },
      {
        // L2: Expertise, Jack of All Trades; +1 spell known (highest: 1)
        grants: [
          // Expertise in two skill proficiencies (SRD 5.2.1 Bard level 2).
          {
            type: 'expertise-choice',
            key: createChoiceKey('expertise-choice', 'class', 'bard', 0),
            count: 2,
            from: null,
            fromTools: [],
          },
          { type: 'feature', feature: { id: 'bard-jack-of-all-trades' } },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 4),
            count: 1,
            spellList: 'bard',
            spellLevel: 1,
          },
        ],
      },
      {
        // L3: +1 spell known (highest: 2)
        grants: [
          { type: 'subclass', classId: 'bard', key: createChoiceKey('subclass', 'class', 'bard', 0) },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 5),
            count: 1,
            spellList: 'bard',
            spellLevel: 2,
          },
        ],
      },
      {
        // L4: +1 cantrip (index 1), +1 spell known (highest: 2)
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'bard', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'bard', 0),
            from: null,
            category: 'general',
          },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 1),
            count: 1,
            spellList: 'bard',
            spellLevel: 0,
          },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 6),
            count: 1,
            spellList: 'bard',
            spellLevel: 2,
          },
        ],
      },
      {
        // L5: +1 spell known (highest: 3)
        grants: [
          { type: 'feature', feature: { id: 'bard-font-of-inspiration' } },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 7),
            count: 1,
            spellList: 'bard',
            spellLevel: 3,
          },
        ],
      },
      {
        // L6: +1 spell known (highest: 3)
        grants: [
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 8),
            count: 1,
            spellList: 'bard',
            spellLevel: 3,
          },
        ],
      },
      {
        // L7: +1 spell known (highest: 4)
        grants: [
          { type: 'feature', feature: { id: 'bard-countercharm' } },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 9),
            count: 1,
            spellList: 'bard',
            spellLevel: 4,
          },
        ],
      },
      {
        // L8: +1 spell known (highest: 4)
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'bard', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'bard', 1),
            from: null,
            category: 'general',
          },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 10),
            count: 1,
            spellList: 'bard',
            spellLevel: 4,
          },
        ],
      },
      {
        // L9: Expertise; +1 spell known (highest: 5)
        grants: [
          // Two more Expertise skills (SRD 5.2.1 Bard level 9).
          {
            type: 'expertise-choice',
            key: createChoiceKey('expertise-choice', 'class', 'bard', 1),
            count: 2,
            from: null,
            fromTools: [],
          },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 11),
            count: 1,
            spellList: 'bard',
            spellLevel: 5,
          },
        ],
      },
      {
        // L10: +1 cantrip (index 2), +2 spells known (highest: 5)
        grants: [
          { type: 'feature', feature: { id: 'bard-magical-secrets' } },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 2),
            count: 1,
            spellList: 'bard',
            spellLevel: 0,
          },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 12),
            count: 2,
            spellList: 'bard',
            spellLevel: 5,
          },
        ],
      },
      {
        // L11: +1 spell known (highest: 6)
        grants: [
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 13),
            count: 1,
            spellList: 'bard',
            spellLevel: 6,
          },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'bard', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'bard', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        // L13: +1 spell known (highest: 7)
        grants: [
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 14),
            count: 1,
            spellList: 'bard',
            spellLevel: 7,
          },
        ],
      },
      {
        // L14: +2 spells known (highest: 7)
        grants: [
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 15),
            count: 2,
            spellList: 'bard',
            spellLevel: 7,
          },
        ],
      },
      {
        // L15: +1 spell known (highest: 8)
        grants: [
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 16),
            count: 1,
            spellList: 'bard',
            spellLevel: 8,
          },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'bard', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'bard', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        // L17: +1 spell known (highest: 9)
        grants: [
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 17),
            count: 1,
            spellList: 'bard',
            spellLevel: 9,
          },
        ],
      },
      {
        // L18: Superior Inspiration; +2 spells known (highest: 9)
        grants: [
          { type: 'feature', feature: { id: 'bard-superior-inspiration' } },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'bard', 18),
            count: 2,
            spellList: 'bard',
            spellLevel: 9,
          },
        ],
      },
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'bard', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'bard-words-of-creation' } }] },
    ],
  },

  // ─── Cleric ───────────────────────────────────────────────────────────────
  {
    id: 'cleric',
    primaryAbility: 'wis',
    quickBuild: makeQuickBuild({
      highestAbility: ['wis'],
      secondaryAbility: 'con',
      suggestedBackground: 'acolyte',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 8 },
          { type: 'proficiency', category: 'armor', id: 'light' },
          { type: 'proficiency', category: 'armor', id: 'medium' },
          { type: 'proficiency', category: 'armor', id: 'shields' },
          { type: 'proficiency', category: 'weapon', id: 'simple' },
          { type: 'proficiency', category: 'saving-throw', id: 'wis' },
          { type: 'proficiency', category: 'saving-throw', id: 'cha' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'cleric', 0),
            count: 2,
            from: ['history', 'insight', 'medicine', 'persuasion', 'religion'],
          },
          { type: 'spellcasting', ability: 'wis', source: 'class' },
          // Cantrips: +3 at L1 (index 0)
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'cleric', 0),
            count: 3,
            spellList: 'cleric',
            spellLevel: 0,
          },
          {
            type: 'feature-choice',
            key: createChoiceKey('feature-choice', 'class', 'cleric', 0),
            options: [
              {
                optionId: 'protector',
                featureId: 'cleric-divine-order-protector',
                grants: [
                  { type: 'proficiency', category: 'weapon', id: 'martial' },
                  { type: 'proficiency', category: 'armor', id: 'heavy' },
                ],
              },
              {
                optionId: 'thaumaturge',
                featureId: 'cleric-divine-order-thaumaturge',
                // Extra cantrip now modeled as +1 cantrip spell-choice (index 1).
                // Wis-mod bonus to Arcana/Religion checks remains inert pending
                // an ability-check-bonus grant model.
                grants: [
                  {
                    type: 'spell-choice',
                    key: createChoiceKey('spell-choice', 'class', 'cleric', 1),
                    count: 1,
                    spellList: 'cleric',
                    spellLevel: 0,
                  },
                ],
              },
            ],
          },
          { type: 'armor-class', calculation: { mode: 'armored' } },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'cleric', 0),
            category: 'loadout',
            bundleIds: ['cleric-loadout'],
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'cleric-channel-divinity' } },
          { type: 'feature', feature: { id: 'cleric-divine-spark' } },
          { type: 'feature', feature: { id: 'cleric-turn-undead' } },
          // Channel Divinity uses: 2, 3 at L6, 4 at L18; regain one on a Short Rest, all on a Long Rest (SRD 5.2.1).
          {
            type: 'resource-pool',
            poolId: 'channel-divinity',
            max: {
              mode: 'level-steps',
              classId: 'cleric',
              steps: [
                { minLevel: 2, value: 2 },
                { minLevel: 6, value: 3 },
                { minLevel: 18, value: 4 },
              ],
            },
            regen: { mode: 'compound', shortRestAmount: 1 },
          },
        ],
      },
      { grants: [{ type: 'subclass', classId: 'cleric', key: createChoiceKey('subclass', 'class', 'cleric', 0) }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'cleric', 0), points: 2, from: null },
          // Cantrips: +1 at L4 (SRD 5.2.1 Cleric table: 3 → 4 at L4, 5 at L10)
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'cleric', 2),
            count: 1,
            spellList: 'cleric',
            spellLevel: 0,
          },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'cleric', 0),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'cleric-sear-undead' } }] },
      EMPTY_LEVEL,
      {
        grants: [
          {
            type: 'feature-choice',
            key: createChoiceKey('feature-choice', 'class', 'cleric', 1),
            options: [
              {
                optionId: 'divine-strike',
                featureId: 'cleric-blessed-strikes-divine-strike',
                // On-hit damage rider (+1d8 necrotic/radiant on weapon hits) has no grant model yet.
                grants: [],
              },
              {
                optionId: 'potent-spellcasting',
                featureId: 'cleric-blessed-strikes-potent-spellcasting',
                // Cantrip-damage modifier (+Wis mod) has no grant model yet.
                grants: [],
              },
            ],
          },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'cleric', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'cleric', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'feature', feature: { id: 'cleric-divine-intervention' } },
          // Cantrips: +1 at L10 (SRD 5.2.1 Cleric table: 3 → 4 at L4, 5 at L10)
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'cleric', 3),
            count: 1,
            spellList: 'cleric',
            spellLevel: 0,
          },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'cleric', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'cleric', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      // L14: Improved Blessed Strikes (upgrades the L7 Blessed Strikes option).
      { grants: [{ type: 'feature', feature: { id: 'cleric-improved-blessed-strikes' } }] },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'cleric', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'cleric', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      // L18: Channel Divinity reaches 4 uses (see the pool at L2).
      EMPTY_LEVEL,
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'cleric', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'cleric-greater-divine-intervention' } }] },
    ],
  },

  // ─── Druid ────────────────────────────────────────────────────────────────
  {
    id: 'druid',
    primaryAbility: 'wis',
    quickBuild: makeQuickBuild({
      highestAbility: ['wis'],
      secondaryAbility: 'con',
      suggestedBackground: 'hermit',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 8 },
          { type: 'proficiency', category: 'armor', id: 'light' },
          { type: 'proficiency', category: 'armor', id: 'medium-nonmetal' },
          { type: 'proficiency', category: 'armor', id: 'shields-nonmetal' },
          { type: 'proficiency', category: 'weapon', id: 'club' },
          { type: 'proficiency', category: 'weapon', id: 'dagger' },
          { type: 'proficiency', category: 'weapon', id: 'dart' },
          { type: 'proficiency', category: 'weapon', id: 'javelin' },
          { type: 'proficiency', category: 'weapon', id: 'mace' },
          { type: 'proficiency', category: 'weapon', id: 'quarterstaff' },
          { type: 'proficiency', category: 'weapon', id: 'scimitar' },
          { type: 'proficiency', category: 'weapon', id: 'sickle' },
          { type: 'proficiency', category: 'weapon', id: 'sling' },
          { type: 'proficiency', category: 'weapon', id: 'spear' },
          { type: 'proficiency', category: 'tool', id: 'herbalismkit' },
          { type: 'proficiency', category: 'saving-throw', id: 'int' },
          { type: 'proficiency', category: 'saving-throw', id: 'wis' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'druid', 0),
            count: 2,
            from: ['arcana', 'animalhandling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'],
          },
          { type: 'spellcasting', ability: 'wis', source: 'class' },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'druid', 0),
            count: 2,
            spellList: 'druid',
            spellLevel: 0,
          },
          {
            type: 'feature-choice',
            key: createChoiceKey('feature-choice', 'class', 'druid', 0),
            options: [
              {
                optionId: 'magician',
                featureId: 'druid-primal-order-magician',
                // Extra cantrip now modeled as +1 cantrip spell-choice (index 2).
                // Wis-mod bonus to Arcana/Nature checks remains inert pending
                // an ability-check-bonus grant model.
                grants: [
                  {
                    type: 'spell-choice',
                    key: createChoiceKey('spell-choice', 'class', 'druid', 2),
                    count: 1,
                    spellList: 'druid',
                    spellLevel: 0,
                  },
                ],
              },
              {
                optionId: 'warden',
                featureId: 'druid-primal-order-warden',
                grants: [
                  { type: 'proficiency', category: 'weapon', id: 'martial' },
                  { type: 'proficiency', category: 'armor', id: 'medium' },
                ],
              },
            ],
          },
          { type: 'armor-class', calculation: { mode: 'armored' } },
          { type: 'feature', feature: { id: 'druid-druidic' } },
          { type: 'spell', spellId: 'speak-with-animals', alwaysPrepared: true },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'druid-wild-shape' } },
          { type: 'feature', feature: { id: 'druid-wild-companion' } },
          // Wild Shape uses: 2, 3 at L6, 4 at L17; regain one on a Short Rest, all on a Long Rest (SRD 5.2.1),
          {
            type: 'resource-pool',
            poolId: 'wild-shape',
            max: {
              mode: 'level-steps',
              classId: 'druid',
              steps: [
                { minLevel: 2, value: 2 },
                { minLevel: 6, value: 3 },
                { minLevel: 17, value: 4 },
              ],
            },
            regen: { mode: 'compound', shortRestAmount: 1 },
          },
        ],
      },
      { grants: [{ type: 'subclass', classId: 'druid', key: createChoiceKey('subclass', 'class', 'druid', 0) }] },
      {
        // L4: +1 cantrip (index 1)
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'druid', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'druid', 0),
            from: null,
            category: 'general',
          },
          { type: 'feature', feature: { id: 'druid-wild-shape-improvement-1' } },
          {
            type: 'spell-choice',
            key: createChoiceKey('spell-choice', 'class', 'druid', 1),
            count: 1,
            spellList: 'druid',
            spellLevel: 0,
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'druid-wild-resurgence' } }] },
      EMPTY_LEVEL,
      {
        grants: [
          {
            type: 'feature-choice',
            key: createChoiceKey('feature-choice', 'class', 'druid', 1),
            options: [
              {
                optionId: 'potent-spellcasting',
                featureId: 'druid-elemental-fury-potent-spellcasting',
                // inert pending cantrip-damage model
                grants: [],
              },
              {
                optionId: 'primal-strike',
                featureId: 'druid-elemental-fury-primal-strike',
                // inert pending on-hit damage model
                grants: [],
              },
            ],
          },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'druid', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'druid', 1),
            from: null,
            category: 'general',
          },
          { type: 'feature', feature: { id: 'druid-wild-shape-improvement-2' } },
        ],
      },
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'druid', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'druid', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'druid-improved-elemental-fury' } }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'druid', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'druid', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'druid-beast-spells' } }] },
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'druid', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'druid-archdruid' } }] },
    ],
  },

  // ─── Fighter ──────────────────────────────────────────────────────────────
  {
    id: 'fighter',
    primaryAbility: 'str',
    quickBuild: makeQuickBuild({
      highestAbility: ['str', 'dex'],
      secondaryAbility: 'con',
      suggestedBackground: 'soldier',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 10 },
          { type: 'proficiency', category: 'armor', id: 'light' },
          { type: 'proficiency', category: 'armor', id: 'medium' },
          { type: 'proficiency', category: 'armor', id: 'heavy' },
          { type: 'proficiency', category: 'armor', id: 'shields' },
          { type: 'proficiency', category: 'weapon', id: 'simple' },
          { type: 'proficiency', category: 'weapon', id: 'martial' },
          { type: 'proficiency', category: 'saving-throw', id: 'str' },
          { type: 'proficiency', category: 'saving-throw', id: 'con' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'fighter', 0),
            count: 2,
            from: [
              'acrobatics',
              'animalhandling',
              'athletics',
              'history',
              'insight',
              'intimidation',
              'perception',
              'survival',
            ],
          },
          { type: 'armor-class', calculation: { mode: 'armored' } },
          {
            type: 'fighting-style-choice',
            key: createChoiceKey('fighting-style-choice', 'class', 'fighter', 0),
            count: 1,
            from: FIGHTING_STYLE_IDS,
          },
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'fighter', 0),
            count: 3,
          },
          { type: 'feature', feature: { id: 'fighter-second-wind' } },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'fighter', 0),
            category: 'loadout',
            bundleIds: ['fighter-chainmail', 'fighter-archer-kit'],
          },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'fighter', 1),
            category: 'melee-weapon',
            bundleIds: ['martial-weapon-and-shield', 'two-martial-weapons'],
          },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'fighter', 2),
            category: 'ranged-weapon',
            bundleIds: ['light-crossbow-kit', 'two-handaxes'],
          },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'fighter', 3),
            category: 'pack',
            bundleIds: ['dungeoneers-pack', 'explorers-pack'],
          },
          // Second Wind uses: 2, 3 at L4, 4 at L10; regain one on a Short Rest, all on a Long Rest (SRD 5.2.1),
          {
            type: 'resource-pool',
            poolId: 'second-wind',
            max: {
              mode: 'level-steps',
              classId: 'fighter',
              steps: [
                { minLevel: 1, value: 2 },
                { minLevel: 4, value: 3 },
                { minLevel: 10, value: 4 },
              ],
            },
            regen: { mode: 'compound', shortRestAmount: 1 },
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'fighter-action-surge' } },
          { type: 'feature', feature: { id: 'fighter-tactical-mind' } },
          // Action Surge: one use, two at L17 (still once per turn); regained on a Short or Long Rest,
          {
            type: 'resource-pool',
            poolId: 'action-surge',
            max: {
              mode: 'level-steps',
              classId: 'fighter',
              steps: [
                { minLevel: 2, value: 1 },
                { minLevel: 17, value: 2 },
              ],
            },
            regen: 'short-rest',
          },
        ],
      },
      { grants: [{ type: 'subclass', classId: 'fighter', key: createChoiceKey('subclass', 'class', 'fighter', 0) }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'fighter', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'fighter', 0),
            from: null,
            category: 'general',
          },
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'fighter', 1),
            count: 1,
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'fighter-extra-attack' } },
          { type: 'feature', feature: { id: 'fighter-tactical-shift' } },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'fighter', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'fighter', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'fighter', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'fighter', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'fighter-indomitable' } },
          { type: 'feature', feature: { id: 'fighter-tactical-master' } },
          // Indomitable uses: 1, 2 at L13, 3 at L17; regained on a Long Rest,
          {
            type: 'resource-pool',
            poolId: 'indomitable',
            max: {
              mode: 'level-steps',
              classId: 'fighter',
              steps: [
                { minLevel: 9, value: 1 },
                { minLevel: 13, value: 2 },
                { minLevel: 17, value: 3 },
              ],
            },
            regen: 'long-rest',
          },
        ],
      },
      {
        grants: [
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'fighter', 2),
            count: 1,
          },
        ],
      },
      {
        grants: [{ type: 'feature', feature: { id: 'fighter-two-extra-attacks' } }],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'fighter', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'fighter', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        grants: [{ type: 'feature', feature: { id: 'fighter-studied-attacks' } }],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'fighter', 4), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'fighter', 4),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'fighter', 5), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'fighter', 5),
            from: null,
            category: 'general',
          },
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'fighter', 3),
            count: 1,
          },
        ],
      },
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'fighter', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'fighter-three-extra-attacks' } }] },
    ],
  },

  // ─── Monk ─────────────────────────────────────────────────────────────────
  {
    id: 'monk',
    primaryAbility: 'dex',
    quickBuild: makeQuickBuild({
      highestAbility: ['dex'],
      secondaryAbility: 'wis',
      suggestedBackground: 'hermit',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 8 },
          { type: 'proficiency', category: 'weapon', id: 'simple' },
          { type: 'proficiency', category: 'weapon', id: 'shortsword' },
          { type: 'proficiency', category: 'saving-throw', id: 'str' },
          { type: 'proficiency', category: 'saving-throw', id: 'dex' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'monk', 0),
            count: 2,
            from: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'],
          },
          { type: 'feature', feature: { id: 'monk-martial-arts' } },
          { type: 'feature', feature: { id: 'monk-unarmored-defense' } },
          { type: 'armor-class', calculation: { mode: 'unarmored', formula: 'monk' } },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'monk-focus-points' } },
          {
            type: 'resource-pool',
            poolId: 'focus-points',
            max: { mode: 'class-level', classId: 'monk' },
            regen: 'short-rest',
          },
          { type: 'feature', feature: { id: 'monk-unarmored-movement' } },
          { type: 'feature', feature: { id: 'monk-uncanny-metabolism' } },
        ],
      },
      {
        grants: [
          { type: 'subclass', classId: 'monk', key: createChoiceKey('subclass', 'class', 'monk', 0) },
          { type: 'feature', feature: { id: 'monk-deflect-attacks' } },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'monk', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'monk', 0),
            from: null,
            category: 'general',
          },
          { type: 'feature', feature: { id: 'monk-slow-fall' } },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'monk-extra-attack' } },
          { type: 'feature', feature: { id: 'monk-stunning-strike' } },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'monk-empowered-strikes' } }] },
      {
        grants: [{ type: 'feature', feature: { id: 'monk-evasion' } }],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'monk', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'monk', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'monk-acrobatic-movement' } }] },
      {
        grants: [
          { type: 'feature', feature: { id: 'monk-heightened-focus' } },
          { type: 'feature', feature: { id: 'monk-self-restoration' } },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'monk', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'monk', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        grants: [{ type: 'feature', feature: { id: 'monk-deflect-energy' } }],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'monk-disciplined-survivor' } },
          // Disciplined Survivor: proficiency in all saving throws (STR/DEX come from level 1),
          { type: 'proficiency', category: 'saving-throw', id: 'con' },
          { type: 'proficiency', category: 'saving-throw', id: 'int' },
          { type: 'proficiency', category: 'saving-throw', id: 'wis' },
          { type: 'proficiency', category: 'saving-throw', id: 'cha' },
        ],
      },
      {
        grants: [{ type: 'feature', feature: { id: 'monk-perfect-focus' } }],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'monk', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'monk', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [{ type: 'feature', feature: { id: 'monk-superior-defense' } }],
      },
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'monk', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'monk-body-and-mind' } },
          { type: 'ability-bonus', ability: 'dex', bonus: 4, maxScore: 25 },
          { type: 'ability-bonus', ability: 'wis', bonus: 4, maxScore: 25 },
        ],
      },
    ],
  },

  // ─── Paladin ──────────────────────────────────────────────────────────────
  {
    id: 'paladin',
    primaryAbility: 'str',
    quickBuild: makeQuickBuild({
      highestAbility: ['str'],
      secondaryAbility: 'cha',
      suggestedBackground: 'noble',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 10 },
          { type: 'proficiency', category: 'armor', id: 'light' },
          { type: 'proficiency', category: 'armor', id: 'medium' },
          { type: 'proficiency', category: 'armor', id: 'heavy' },
          { type: 'proficiency', category: 'armor', id: 'shields' },
          { type: 'proficiency', category: 'weapon', id: 'simple' },
          { type: 'proficiency', category: 'weapon', id: 'martial' },
          { type: 'proficiency', category: 'saving-throw', id: 'wis' },
          { type: 'proficiency', category: 'saving-throw', id: 'cha' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'paladin', 0),
            count: 2,
            from: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'],
          },
          { type: 'spellcasting', ability: 'cha', source: 'class' },
          { type: 'feature', feature: { id: 'paladin-lay-on-hands' } },
          { type: 'armor-class', calculation: { mode: 'armored' } },
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'paladin', 0),
            count: 2,
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'paladin-divine-smite' } },
          // Fighting Style (L2). The Blessed Warrior alternative (two Cleric cantrips) is not modeled yet.
          {
            type: 'fighting-style-choice',
            key: createChoiceKey('fighting-style-choice', 'class', 'paladin', 0),
            count: 1,
            from: FIGHTING_STYLE_IDS,
          },
        ],
      },
      {
        grants: [
          { type: 'subclass', classId: 'paladin', key: createChoiceKey('subclass', 'class', 'paladin', 0) },
          { type: 'feature', feature: { id: 'paladin-channel-divinity' } },
          { type: 'feature', feature: { id: 'paladin-divine-sense' } },
          // Channel Divinity uses: 2, 3 at L11; regain one on a Short Rest, all on a Long Rest (SRD 5.2.1),
          {
            type: 'resource-pool',
            poolId: 'channel-divinity',
            max: {
              mode: 'level-steps',
              classId: 'paladin',
              steps: [
                { minLevel: 3, value: 2 },
                { minLevel: 11, value: 3 },
              ],
            },
            regen: { mode: 'compound', shortRestAmount: 1 },
          },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'paladin', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'paladin', 0),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'paladin-extra-attack' } },
          { type: 'feature', feature: { id: 'paladin-faithful-steed' } },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'paladin-aura-of-protection', inAuraOfProtection: true } }] },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'paladin', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'paladin', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'paladin-abjure-foes' } }] },
      { grants: [{ type: 'feature', feature: { id: 'paladin-aura-of-courage', inAuraOfProtection: true } }] },
      { grants: [{ type: 'feature', feature: { id: 'paladin-radiant-strikes' } }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'paladin', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'paladin', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'paladin-restoring-touch' } }] },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'paladin', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'paladin', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'paladin-aura-expansion' } }] },
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'paladin', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      EMPTY_LEVEL,
    ],
  },

  // ─── Ranger ───────────────────────────────────────────────────────────────
  {
    id: 'ranger',
    primaryAbility: 'dex',
    quickBuild: makeQuickBuild({
      highestAbility: ['dex'],
      secondaryAbility: 'wis',
      suggestedBackground: 'guide',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 10 },
          { type: 'proficiency', category: 'armor', id: 'light' },
          { type: 'proficiency', category: 'armor', id: 'medium' },
          { type: 'proficiency', category: 'armor', id: 'shields' },
          { type: 'proficiency', category: 'weapon', id: 'simple' },
          { type: 'proficiency', category: 'weapon', id: 'martial' },
          { type: 'proficiency', category: 'saving-throw', id: 'str' },
          { type: 'proficiency', category: 'saving-throw', id: 'dex' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'ranger', 0),
            count: 3,
            from: [
              'animalhandling',
              'athletics',
              'insight',
              'investigation',
              'nature',
              'perception',
              'stealth',
              'survival',
            ],
          },
          { type: 'feature', feature: { id: 'ranger-favored-enemy' } },
          { type: 'feature', feature: { id: 'ranger-weapon-mastery' } },
          { type: 'armor-class', calculation: { mode: 'armored' } },
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'ranger', 0),
            count: 2,
          },
          { type: 'spellcasting', ability: 'wis', source: 'class' },
          // Favored Enemy: Hunter's Mark always prepared, cast without a slot 2/3/4/5/6 times (L1/5/9/13/17) per Long Rest,
          { type: 'spell', spellId: 'hunters-mark', alwaysPrepared: true },
          {
            type: 'resource-pool',
            poolId: 'favored-enemy',
            max: {
              mode: 'level-steps',
              classId: 'ranger',
              steps: [
                { minLevel: 1, value: 2 },
                { minLevel: 5, value: 3 },
                { minLevel: 9, value: 4 },
                { minLevel: 13, value: 5 },
                { minLevel: 17, value: 6 },
              ],
            },
            regen: 'long-rest',
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'ranger-deft-explorer' } },
          {
            type: 'fighting-style-choice',
            key: createChoiceKey('fighting-style-choice', 'class', 'ranger', 0),
            count: 1,
            from: FIGHTING_STYLE_IDS,
          },
        ],
      },
      {
        grants: [{ type: 'subclass', classId: 'ranger', key: createChoiceKey('subclass', 'class', 'ranger', 0) }],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'ranger', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'ranger', 0),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'ranger-extra-attack' } }] },
      {
        grants: [
          // Roving (L6): climb + swim equal to walking speed. The +10 walking-speed
          // bump (and its heavy-armor restriction) stays in feature text — needs
          // additive-speed and conditional-grant infrastructure that don't exist yet.
          { type: 'feature', feature: { id: 'ranger-roving' } },
          { type: 'speed', mode: 'climb', value: 'walk-equivalent' },
          { type: 'speed', mode: 'swim', value: 'walk-equivalent' },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'ranger', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'ranger', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        grants: [
          // Expertise (L9): two skill proficiencies (SRD 5.2.1)
          {
            type: 'expertise-choice',
            key: createChoiceKey('expertise-choice', 'class', 'ranger', 0),
            count: 2,
            from: null,
            fromTools: [],
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'ranger-tireless' } }] },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'ranger', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'ranger', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'ranger-relentless-hunter' } }] },
      { grants: [{ type: 'feature', feature: { id: 'ranger-natures-veil' } }] },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'ranger', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'ranger', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'ranger-precise-hunter' } }] },
      { grants: [{ type: 'feature', feature: { id: 'ranger-feral-senses' } }] },
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'ranger', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'ranger-foe-slayer' } }] },
    ],
  },

  // ─── Rogue ────────────────────────────────────────────────────────────────
  {
    id: 'rogue',
    primaryAbility: 'dex',
    quickBuild: makeQuickBuild({
      highestAbility: ['dex'],
      secondaryAbility: 'int',
      suggestedBackground: 'criminal',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 8 },
          { type: 'proficiency', category: 'armor', id: 'light' },
          { type: 'proficiency', category: 'weapon', id: 'simple' },
          { type: 'proficiency', category: 'weapon', id: 'handcrossbow' },
          { type: 'proficiency', category: 'weapon', id: 'longsword' },
          { type: 'proficiency', category: 'weapon', id: 'rapier' },
          { type: 'proficiency', category: 'weapon', id: 'shortsword' },
          { type: 'proficiency', category: 'tool', id: 'thievestools' },
          { type: 'proficiency', category: 'saving-throw', id: 'dex' },
          { type: 'proficiency', category: 'saving-throw', id: 'int' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'rogue', 0),
            count: 4,
            from: ROGUE_SKILL_POOL,
          },
          { type: 'armor-class', calculation: { mode: 'armored' } },
          {
            type: 'expertise-choice',
            key: createChoiceKey('expertise-choice', 'class', 'rogue', 0),
            count: 2,
            from: null,
            fromTools: ['thievestools'],
          },
          { type: 'feature', feature: { id: 'rogue-sneak-attack' } },
          { type: 'feature', feature: { id: 'rogue-thieves-cant' } },
          {
            type: 'weapon-mastery-choice',
            key: createChoiceKey('weapon-mastery-choice', 'class', 'rogue', 0),
            count: 2,
          },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'rogue', 0),
            category: 'loadout',
            bundleIds: ['rogue-loadout'],
          },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'rogue', 1),
            category: 'melee-weapon',
            bundleIds: ['rogue-rapier', 'rogue-shortsword-melee'],
          },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'rogue', 2),
            category: 'ranged-weapon',
            bundleIds: ['rogue-shortbow-kit', 'rogue-shortsword-ranged'],
          },
          {
            type: 'bundle-choice',
            key: createChoiceKey('bundle-choice', 'class', 'rogue', 3),
            category: 'pack',
            bundleIds: ['burglars-pack', 'dungeoneers-pack', 'explorers-pack'],
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'rogue-cunning-action' } }] },
      {
        grants: [
          { type: 'subclass', classId: 'rogue', key: createChoiceKey('subclass', 'class', 'rogue', 0) },
          { type: 'feature', feature: { id: 'rogue-steady-aim' } },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'rogue', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'rogue', 0),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'rogue-cunning-strike' } },
          { type: 'feature', feature: { id: 'rogue-uncanny-dodge' } },
        ],
      },
      {
        grants: [
          {
            type: 'expertise-choice',
            key: createChoiceKey('expertise-choice', 'class', 'rogue', 1),
            count: 2,
            from: null,
            fromTools: ['thievestools'],
          },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'rogue-evasion' } },
          { type: 'feature', feature: { id: 'rogue-reliable-talent' } },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'rogue', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'rogue', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'rogue', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'rogue', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        grants: [{ type: 'feature', feature: { id: 'rogue-improved-cunning-strike' } }],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'rogue', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'rogue', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [{ type: 'feature', feature: { id: 'rogue-devious-strikes' } }],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'rogue-slippery-mind' } },
          { type: 'proficiency', category: 'saving-throw', id: 'wis' },
          { type: 'proficiency', category: 'saving-throw', id: 'cha' },
        ],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'rogue', 4), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'rogue', 4),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      {
        grants: [{ type: 'feature', feature: { id: 'rogue-elusive' } }],
      },
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'rogue', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      {
        grants: [{ type: 'feature', feature: { id: 'rogue-stroke-of-luck', usesPerRest: 'short', usesCount: 1 } }],
      },
    ],
  },

  // ─── Sorcerer ─────────────────────────────────────────────────────────────
  {
    id: 'sorcerer',
    primaryAbility: 'cha',
    quickBuild: makeQuickBuild({
      highestAbility: ['cha'],
      secondaryAbility: 'con',
      suggestedBackground: 'sage',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 6 },
          { type: 'proficiency', category: 'weapon', id: 'dagger' },
          { type: 'proficiency', category: 'weapon', id: 'dart' },
          { type: 'proficiency', category: 'weapon', id: 'sling' },
          { type: 'proficiency', category: 'weapon', id: 'quarterstaff' },
          { type: 'proficiency', category: 'weapon', id: 'lightcrossbow' },
          { type: 'proficiency', category: 'saving-throw', id: 'con' },
          { type: 'proficiency', category: 'saving-throw', id: 'cha' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'sorcerer', 0),
            count: 2,
            from: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'],
          },
          { type: 'spellcasting', ability: 'cha', source: 'class' },
          { type: 'feature', feature: { id: 'sorcerer-innate-sorcery' } },
          { type: 'armor-class', calculation: { mode: 'armored' } },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'sorcerer-font-of-magic' } },
          { type: 'feature', feature: { id: 'sorcerer-metamagic' } },
          {
            type: 'resource-pool',
            poolId: 'sorcery-points',
            max: { mode: 'class-level', classId: 'sorcerer' },
            regen: 'long-rest',
          },
        ],
      },
      { grants: [{ type: 'subclass', classId: 'sorcerer', key: createChoiceKey('subclass', 'class', 'sorcerer', 0) }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'sorcerer', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'sorcerer', 0),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'sorcerer-sorcerous-restoration' } }] },
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'sorcerer-sorcery-incarnate' } }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'sorcerer', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'sorcerer', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'sorcerer-metamagic-options' } }] },
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'sorcerer', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'sorcerer', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'sorcerer', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'sorcerer', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        grants: [{ type: 'feature', feature: { id: 'sorcerer-metamagic-17' } }],
      },
      EMPTY_LEVEL,
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'sorcerer', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'sorcerer-arcane-apotheosis' } }] },
    ],
  },

  // ─── Warlock ──────────────────────────────────────────────────────────────
  {
    id: 'warlock',
    primaryAbility: 'cha',
    quickBuild: makeQuickBuild({
      highestAbility: ['cha'],
      secondaryAbility: 'con',
      suggestedBackground: 'charlatan',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 8 },
          { type: 'proficiency', category: 'armor', id: 'light' },
          { type: 'proficiency', category: 'weapon', id: 'simple' },
          { type: 'proficiency', category: 'saving-throw', id: 'wis' },
          { type: 'proficiency', category: 'saving-throw', id: 'cha' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'warlock', 0),
            count: 2,
            from: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'],
          },
          { type: 'spellcasting', ability: 'cha', source: 'class' },
          { type: 'feature', feature: { id: 'warlock-eldritch-invocations' } },
          { type: 'armor-class', calculation: { mode: 'armored' } },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'warlock-magical-cunning' } }] },
      {
        grants: [{ type: 'subclass', classId: 'warlock', key: createChoiceKey('subclass', 'class', 'warlock', 0) }],
      },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'warlock', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'warlock', 0),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'warlock', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'warlock', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      {
        grants: [{ type: 'feature', feature: { id: 'warlock-contact-patron' } }],
      },
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'warlock-mystic-arcanum-6' } }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'warlock', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'warlock', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'warlock-mystic-arcanum-7' } }] },
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'warlock-mystic-arcanum-8' } }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'warlock', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'warlock', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'warlock-mystic-arcanum-9' } }] },
      EMPTY_LEVEL,
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'warlock', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'warlock-eldritch-master' } }] },
    ],
  },

  // ─── Wizard ───────────────────────────────────────────────────────────────
  {
    id: 'wizard',
    primaryAbility: 'int',
    quickBuild: makeQuickBuild({
      highestAbility: ['int'],
      secondaryAbility: 'con',
      suggestedBackground: 'sage',
    }),
    levels: [
      {
        grants: [
          { type: 'hit-die', die: 6 },
          { type: 'proficiency', category: 'weapon', id: 'dagger' },
          { type: 'proficiency', category: 'weapon', id: 'dart' },
          { type: 'proficiency', category: 'weapon', id: 'sling' },
          { type: 'proficiency', category: 'weapon', id: 'quarterstaff' },
          { type: 'proficiency', category: 'weapon', id: 'lightcrossbow' },
          { type: 'proficiency', category: 'saving-throw', id: 'int' },
          { type: 'proficiency', category: 'saving-throw', id: 'wis' },
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'class', 'wizard', 0),
            count: 2,
            from: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'],
          },
          { type: 'spellcasting', ability: 'int', source: 'class' },
          { type: 'feature', feature: { id: 'wizard-arcane-recovery' } },
          { type: 'armor-class', calculation: { mode: 'armored' } },
          { type: 'feature', feature: { id: 'wizard-ritual-adept' } },
        ],
      },
      {
        grants: [
          { type: 'feature', feature: { id: 'wizard-scholar' } },
          {
            type: 'expertise-choice',
            key: createChoiceKey('expertise-choice', 'class', 'wizard', 0),
            count: 1,
            from: ['arcana', 'history', 'investigation', 'medicine', 'nature', 'religion'],
            fromTools: [],
          },
        ],
      },
      { grants: [{ type: 'subclass', classId: 'wizard', key: createChoiceKey('subclass', 'class', 'wizard', 0) }] },
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'wizard', 0), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'wizard', 0),
            from: null,
            category: 'general',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'wizard-memorize-spell' } }] },
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'wizard', 1), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'wizard', 1),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'wizard', 2), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'wizard', 2),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      EMPTY_LEVEL,
      {
        grants: [
          { type: 'asi', key: createChoiceKey('asi', 'class', 'wizard', 3), points: 2, from: null },
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'wizard', 3),
            from: null,
            category: 'general',
          },
        ],
      },
      EMPTY_LEVEL,
      { grants: [{ type: 'feature', feature: { id: 'wizard-spell-mastery' } }] },
      {
        // L19: Epic Boon — an Epic Boon feat or another feat the character qualifies for (SRD 5.2.1).
        // Index 19 (the level) keeps this key clear of the ASI either-or pairs and of decisions
        // saved under the 2014-style L19 ASI that this slot replaced.
        grants: [
          {
            type: 'feat-choice',
            key: createChoiceKey('feat-choice', 'class', 'wizard', 19),
            from: null,
            category: 'epicBoon',
          },
        ],
      },
      { grants: [{ type: 'feature', feature: { id: 'wizard-signature-spells' } }] },
    ],
  },
];
