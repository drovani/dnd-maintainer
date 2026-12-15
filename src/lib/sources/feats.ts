import { createChoiceKey } from '@/types/choices';
import type { FeatSource } from '@/types/sources';
import { ARTISAN_TOOL_IDS, MUSICAL_INSTRUMENT_IDS } from '@/lib/sources/tool-groups';
import { magicInitiateAbilityChoice, magicInitiateSpellChoices } from '@/lib/sources/magic-initiate';

export const FEAT_SOURCES: readonly FeatSource[] = [
  // Origin feats — no level prerequisite, granted by backgrounds
  {
    id: 'alert',
    category: 'origin',
    prerequisites: [],
    grants: [
      { type: 'feature', feature: { id: 'feat-alert' } },
      { type: 'initiative-bonus', value: 'proficiency-bonus' },
    ],
  },
  {
    id: 'crafter',
    category: 'origin',
    prerequisites: [],
    grants: [
      { type: 'feature', feature: { id: 'feat-crafter' } },
      {
        type: 'proficiency-choice',
        category: 'tool',
        key: createChoiceKey('tool-choice', 'feat', 'crafter', 0),
        count: 3,
        from: ARTISAN_TOOL_IDS,
      },
    ],
  },
  {
    id: 'healer',
    category: 'origin',
    prerequisites: [],
    // TODO(#162-followup): needs healerskit ToolProficiencyId + bonus-action heal grant type — deferred
    grants: [{ type: 'feature', feature: { id: 'feat-healer' } }],
  },
  {
    id: 'lucky',
    category: 'origin',
    prerequisites: [],
    // TODO(#162-followup): needs resource-pool with max=proficiency-bonus mode — deferred
    grants: [{ type: 'feature', feature: { id: 'feat-lucky' } }],
  },
  {
    id: 'magic-initiate',
    category: 'origin',
    prerequisites: [],
    repeatable: true,
    // 2024 PHB: pick the Cleric, Druid or Wizard list, then learn two cantrips and one level 1
    // spell from it, and pick INT, WIS or CHA as the spellcasting ability for them. Each list's picks have their own keys so switching lists can't carry
    // spells over from the other list.
    grants: [
      {
        type: 'feature-choice',
        key: createChoiceKey('feature-choice', 'feat', 'magic-initiate', 0),
        options: [
          {
            optionId: 'cleric',
            featureId: 'feat-magic-initiate-cleric',
            grants: magicInitiateSpellChoices('feat', 'magic-initiate', 'cleric', 0),
          },
          {
            optionId: 'druid',
            featureId: 'feat-magic-initiate-druid',
            grants: magicInitiateSpellChoices('feat', 'magic-initiate', 'druid', 2),
          },
          {
            optionId: 'wizard',
            featureId: 'feat-magic-initiate-wizard',
            grants: magicInitiateSpellChoices('feat', 'magic-initiate', 'wizard', 4),
          },
        ],
      },
      // Spellcasting ability for these spells: Intelligence, Wisdom or Charisma.
      magicInitiateAbilityChoice('feat', 'magic-initiate', 1),
    ],
  },
  {
    id: 'musician',
    category: 'origin',
    prerequisites: [],
    grants: [
      { type: 'feature', feature: { id: 'feat-musician' } },
      {
        type: 'proficiency-choice',
        category: 'tool',
        key: createChoiceKey('tool-choice', 'feat', 'musician', 0),
        count: 3,
        from: MUSICAL_INSTRUMENT_IDS,
      },
    ],
  },
  {
    id: 'savage-attacker',
    category: 'origin',
    prerequisites: [],
    // TODO(#162-followup): needs damage-reroll grant type — deferred
    grants: [{ type: 'feature', feature: { id: 'feat-savage-attacker' } }],
  },
  {
    id: 'skilled',
    category: 'origin',
    prerequisites: [],
    repeatable: true,
    grants: [
      {
        type: 'proficiency-choice',
        category: 'skill',
        key: createChoiceKey('skill-choice', 'feat', 'skilled', 0),
        count: 3,
        from: null,
      },
    ],
  },
  {
    id: 'tavern-brawler',
    category: 'origin',
    prerequisites: [],
    // TODO(#162-followup): needs unarmed-die upgrade + grapple grant types — deferred
    grants: [{ type: 'feature', feature: { id: 'feat-tavern-brawler' } }],
  },
  {
    id: 'tough',
    category: 'origin',
    prerequisites: [],
    grants: [
      { type: 'feature', feature: { id: 'feat-tough' } },
      { type: 'hp-bonus', perLevel: 2 },
    ],
  },

  // Fighting Style feats — grants must be kept manually in sync with FIGHTING_STYLE_SOURCES
  {
    id: 'archery',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [{ type: 'feature', feature: { id: 'fighting-style-archery' } }],
  },
  {
    id: 'defense',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [
      { type: 'feature', feature: { id: 'fighting-style-defense' } },
      { type: 'ac-bonus', bonus: 1 },
    ],
  },
  {
    id: 'dueling',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [{ type: 'feature', feature: { id: 'fighting-style-dueling' } }],
  },
  {
    id: 'great-weapon-fighting',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [{ type: 'feature', feature: { id: 'fighting-style-great-weapon-fighting' } }],
  },
  {
    id: 'protection',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [{ type: 'feature', feature: { id: 'fighting-style-protection' } }],
  },
  {
    id: 'two-weapon-fighting',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [{ type: 'feature', feature: { id: 'fighting-style-two-weapon-fighting' } }],
  },
  {
    id: 'blind-fighting',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [{ type: 'feature', feature: { id: 'fighting-style-blind-fighting' } }],
  },
  {
    id: 'interception',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [{ type: 'feature', feature: { id: 'fighting-style-interception' } }],
  },
  {
    id: 'thrown-weapon-fighting',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [{ type: 'feature', feature: { id: 'fighting-style-thrown-weapon-fighting' } }],
  },
  {
    id: 'unarmed-fighting',
    category: 'fightingStyle',
    prerequisites: [],
    grants: [{ type: 'feature', feature: { id: 'fighting-style-unarmed-fighting' } }],
  },

  // General feats — level 4+ prerequisite
  {
    id: 'actor',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['cha'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'actor', 0),
        count: 1,
        bonus: 1,
        from: ['cha'],
      },
      { type: 'feature', feature: { id: 'feat-actor' } },
    ],
  },
  {
    id: 'athlete',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['str', 'dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'athlete', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-athlete' } },
    ],
  },
  {
    id: 'charger',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['str', 'dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'charger', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-charger' } },
    ],
  },
  {
    id: 'chef',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'chef', 0),
        count: 1,
        bonus: 1,
        from: ['con', 'wis'],
      },
      { type: 'proficiency', category: 'tool', id: 'cooksutensils' },
      { type: 'feature', feature: { id: 'feat-chef' } },
    ],
  },
  {
    id: 'crossbow-expert',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'crossbow-expert', 0),
        count: 1,
        bonus: 1,
        from: ['dex'],
      },
      { type: 'feature', feature: { id: 'feat-crossbow-expert' } },
    ],
  },
  {
    id: 'crusher',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'crusher', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'con'],
      },
      { type: 'feature', feature: { id: 'feat-crusher' } },
    ],
  },
  {
    id: 'defensive-duelist',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'defensive-duelist', 0),
        count: 1,
        bonus: 1,
        from: ['dex'],
      },
      { type: 'feature', feature: { id: 'feat-defensive-duelist' } },
    ],
  },
  {
    id: 'dual-wielder',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['str', 'dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'dual-wielder', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-dual-wielder' } },
    ],
  },
  {
    id: 'durable',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'durable', 0),
        count: 1,
        bonus: 1,
        from: ['con'],
      },
      { type: 'feature', feature: { id: 'feat-durable' } },
    ],
  },
  {
    id: 'elemental-adept',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }, { type: 'spellcasting' }],
    repeatable: true,
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'elemental-adept', 0),
        count: 1,
        bonus: 1,
        from: ['int', 'wis', 'cha'],
      },

      {
        type: 'feature-choice',
        key: createChoiceKey('feature-choice', 'feat', 'elemental-adept', 0),
        options: [
          {
            optionId: 'acid',
            featureId: 'feat-elemental-adept-acid',
            grants: [],
          },
          {
            optionId: 'cold',
            featureId: 'feat-elemental-adept-cold',
            grants: [],
          },
          {
            optionId: 'fire',
            featureId: 'feat-elemental-adept-fire',
            grants: [],
          },
          {
            optionId: 'lightning',
            featureId: 'feat-elemental-adept-lightning',
            grants: [],
          },
          {
            optionId: 'thunder',
            featureId: 'feat-elemental-adept-thunder',
            grants: [],
          },
        ],
      },
    ],
  },
  {
    id: 'fey-touched',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'fey-touched', 0),
        count: 1,
        bonus: 1,
        from: ['int', 'wis', 'cha'],
      },
      { type: 'feature', feature: { id: 'feat-fey-touched' } },
    ],
  },
  {
    id: 'grappler',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['str', 'dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'grappler', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-grappler' } },
    ],
  },
  {
    id: 'great-weapon-master',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['str'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'great-weapon-master', 0),
        count: 1,
        bonus: 1,
        from: ['str'],
      },
      { type: 'feature', feature: { id: 'feat-great-weapon-master' } },
    ],
  },
  {
    id: 'heavily-armored',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'armor-training', armor: 'medium' },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'heavily-armored', 0),
        count: 1,
        bonus: 1,
        from: ['con', 'str'],
      },
      { type: 'proficiency', category: 'armor', id: 'heavy' },
      { type: 'feature', feature: { id: 'feat-heavily-armored' } },
    ],
  },
  {
    id: 'heavy-armor-master',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'armor-training', armor: 'heavy' },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'heavy-armor-master', 0),
        count: 1,
        bonus: 1,
        from: ['con', 'str'],
      },
      { type: 'feature', feature: { id: 'feat-heavy-armor-master' } },
    ],
  },
  {
    id: 'inspiring-leader',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['wis', 'cha'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'inspiring-leader', 0),
        count: 1,
        bonus: 1,
        from: ['wis', 'cha'],
      },
      { type: 'feature', feature: { id: 'feat-inspiring-leader' } },
    ],
  },
  {
    id: 'keen-mind',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['int'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'keen-mind', 0),
        count: 1,
        bonus: 1,
        from: ['int'],
      },
      {
        type: 'proficiency-choice',
        category: 'skill',
        key: createChoiceKey('skill-choice', 'feat', 'keen-mind', 0),
        count: 1,
        from: ['arcana', 'history', 'investigation', 'nature', 'religion'],
      },
      { type: 'feature', feature: { id: 'feat-keen-mind' } },
    ],
  },
  {
    id: 'lightly-armored',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'lightly-armored', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'proficiency', category: 'armor', id: 'light' },
      { type: 'proficiency', category: 'armor', id: 'shields' },
      { type: 'feature', feature: { id: 'feat-lightly-armored' } },
    ],
  },
  {
    id: 'mage-slayer',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'mage-slayer', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-mage-slayer' } },
    ],
  },
  {
    id: 'medium-armor-master',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'armor-training', armor: 'medium' },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'medium-armor-master', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-medium-armor-master' } },
    ],
  },
  {
    id: 'moderately-armored',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'armor-training', armor: 'light' },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'moderately-armored', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'proficiency', category: 'armor', id: 'medium' },
      { type: 'feature', feature: { id: 'feat-moderately-armored' } },
    ],
  },
  {
    id: 'mounted-combatant',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'mounted-combatant', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex', 'wis'],
      },
      { type: 'feature', feature: { id: 'feat-mounted-combatant' } },
    ],
  },
  {
    id: 'observant',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['int', 'wis'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'observant', 0),
        count: 1,
        bonus: 1,
        from: ['int', 'wis'],
      },
      {
        type: 'proficiency-choice',
        category: 'skill',
        key: createChoiceKey('skill-choice', 'feat', 'observant', 0),
        count: 1,
        from: ['insight', 'investigation', 'perception'],
      },
      { type: 'feature', feature: { id: 'feat-observant' } },
    ],
  },
  {
    id: 'piercer',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'piercer', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-piercer' } },
    ],
  },
  {
    id: 'poisoner',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'poisoner', 0),
        count: 1,
        bonus: 1,
        from: ['dex', 'int'],
      },
      { type: 'proficiency', category: 'tool', id: 'poisonerskit' },
      { type: 'feature', feature: { id: 'feat-poisoner' } },
    ],
  },
  {
    id: 'polearm-master',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['str', 'dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'polearm-master', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-polearm-master' } },
    ],
  },
  {
    id: 'resilient',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'feature-choice',
        key: createChoiceKey('feature-choice', 'feat', 'resilient', 0),
        options: [
          {
            optionId: 'strength',
            featureId: 'feat-resilient-strength',
            grants: [
              { type: 'ability-bonus', ability: 'str', bonus: 1 },
              { type: 'proficiency', category: 'saving-throw', id: 'str' },
            ],
          },
          {
            optionId: 'dexterity',
            featureId: 'feat-resilient-dexterity',
            grants: [
              { type: 'ability-bonus', ability: 'dex', bonus: 1 },
              { type: 'proficiency', category: 'saving-throw', id: 'dex' },
            ],
          },
          {
            optionId: 'constitution',
            featureId: 'feat-resilient-constitution',
            grants: [
              { type: 'ability-bonus', ability: 'con', bonus: 1 },
              { type: 'proficiency', category: 'saving-throw', id: 'con' },
            ],
          },
          {
            optionId: 'intelligence',
            featureId: 'feat-resilient-intelligence',
            grants: [
              { type: 'ability-bonus', ability: 'int', bonus: 1 },
              { type: 'proficiency', category: 'saving-throw', id: 'int' },
            ],
          },
          {
            optionId: 'wisdom',
            featureId: 'feat-resilient-wisdom',
            grants: [
              { type: 'ability-bonus', ability: 'wis', bonus: 1 },
              { type: 'proficiency', category: 'saving-throw', id: 'wis' },
            ],
          },
          {
            optionId: 'charisma',
            featureId: 'feat-resilient-charisma',
            grants: [
              { type: 'ability-bonus', ability: 'cha', bonus: 1 },
              { type: 'proficiency', category: 'saving-throw', id: 'cha' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'ritual-caster',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['int', 'wis', 'cha'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'ritual-caster', 0),
        count: 1,
        bonus: 1,
        from: ['int', 'wis', 'cha'],
      },
      { type: 'feature', feature: { id: 'feat-ritual-caster' } },
    ],
  },
  {
    id: 'sentinel',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['str', 'dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'sentinel', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-sentinel' } },
    ],
  },
  {
    id: 'shadow-touched',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'shadow-touched', 0),
        count: 1,
        bonus: 1,
        from: ['int', 'wis', 'cha'],
      },
      { type: 'feature', feature: { id: 'feat-shadow-touched' } },
    ],
  },
  {
    id: 'sharpshooter',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'sharpshooter', 0),
        count: 1,
        bonus: 1,
        from: ['dex'],
      },
      { type: 'feature', feature: { id: 'feat-sharpshooter' } },
    ],
  },
  {
    id: 'shield-master',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'armor-training', armor: 'shields' },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'shield-master', 0),
        count: 1,
        bonus: 1,
        from: ['str'],
      },
      { type: 'feature', feature: { id: 'feat-shield-master' } },
    ],
  },
  {
    id: 'skill-expert',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'skill-expert', 0),
        count: 1,
        bonus: 1,
        from: null,
      },
      {
        type: 'proficiency-choice',
        category: 'skill',
        key: createChoiceKey('skill-choice', 'feat', 'skill-expert', 0),
        count: 1,
        from: null,
      },
      {
        type: 'expertise-choice',
        key: createChoiceKey('expertise-choice', 'feat', 'skill-expert', 0),
        count: 1,
        from: null,
        fromTools: [],
      },
      { type: 'feature', feature: { id: 'feat-skill-expert' } },
    ],
  },
  {
    id: 'skulker',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['dex'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'skulker', 0),
        count: 1,
        bonus: 1,
        from: ['dex'],
      },
      { type: 'feature', feature: { id: 'feat-skulker' } },
    ],
  },
  {
    id: 'slasher',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'slasher', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'feature', feature: { id: 'feat-slasher' } },
    ],
  },
  {
    id: 'speedy',
    category: 'general',
    prerequisites: [
      { type: 'level-minimum', level: 4 },
      { type: 'ability-minimum', anyOf: ['dex', 'con'], minimum: 13 },
    ],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'speedy', 0),
        count: 1,
        bonus: 1,
        from: ['dex', 'con'],
      },
      { type: 'feature', feature: { id: 'feat-speedy' } },
    ],
  },
  {
    id: 'spell-sniper',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }, { type: 'spellcasting' }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'spell-sniper', 0),
        count: 1,
        bonus: 1,
        from: ['int', 'wis', 'cha'],
      },
      { type: 'feature', feature: { id: 'feat-spell-sniper' } },
    ],
  },
  {
    id: 'telekinetic',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'telekinetic', 0),
        count: 1,
        bonus: 1,
        from: ['int', 'wis', 'cha'],
      },
      { type: 'feature', feature: { id: 'feat-telekinetic' } },
    ],
  },
  {
    id: 'telepathic',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'telepathic', 0),
        count: 1,
        bonus: 1,
        from: ['int', 'wis', 'cha'],
      },
      { type: 'feature', feature: { id: 'feat-telepathic' } },
    ],
  },
  {
    id: 'war-caster',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }, { type: 'spellcasting' }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'war-caster', 0),
        count: 1,
        bonus: 1,
        from: ['int', 'wis', 'cha'],
      },
      { type: 'feature', feature: { id: 'feat-war-caster' } },
    ],
  },
  {
    id: 'weapon-master',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'weapon-master', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      {
        type: 'weapon-mastery-choice',
        key: createChoiceKey('weapon-mastery-choice', 'feat', 'weapon-master', 0),
        count: 1,
      },
      { type: 'feature', feature: { id: 'feat-weapon-master' } },
    ],
  },
  {
    id: 'martial-weapon-training',
    category: 'general',
    prerequisites: [{ type: 'level-minimum', level: 4 }],
    grants: [
      {
        type: 'ability-choice',
        key: createChoiceKey('ability-choice', 'feat', 'martial-weapon-training', 0),
        count: 1,
        bonus: 1,
        from: ['str', 'dex'],
      },
      { type: 'proficiency', category: 'weapon', id: 'martial' },
      { type: 'feature', feature: { id: 'feat-martial-weapon-training' } },
    ],
  },

  // Epic Boon feats — level 19+ prerequisite
  {
    id: 'boon-of-combat-prowess',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-combat-prowess' } }],
  },
  {
    id: 'boon-of-dimensional-travel',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-dimensional-travel' } }],
  },
  {
    id: 'boon-of-energy-resistance',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-energy-resistance' } }],
  },
  {
    id: 'boon-of-fate',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-fate' } }],
  },
  {
    id: 'boon-of-fortitude',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-fortitude' } }],
  },
  {
    id: 'boon-of-irresistible-offense',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-irresistible-offense' } }],
  },
  {
    id: 'boon-of-night-spirit',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-night-spirit' } }],
  },
  {
    id: 'boon-of-recovery',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-recovery' } }],
  },
  {
    id: 'boon-of-skill',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-skill' } }],
  },
  {
    id: 'boon-of-speed',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-speed' } }],
  },
  {
    id: 'boon-of-spell-recall',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-spell-recall' } }],
  },
  {
    id: 'boon-of-truesight',
    category: 'epicBoon',
    prerequisites: [{ type: 'level-minimum', level: 19 }],
    grants: [{ type: 'feature', feature: { id: 'feat-boon-of-truesight' } }],
  },
];
