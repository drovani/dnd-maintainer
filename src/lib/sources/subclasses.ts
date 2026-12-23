import type { ClassId } from '@/lib/dnd-helpers';
import type { SubclassFeature, SubclassSource } from '@/types/sources';
import { createChoiceKey } from '@/types/choices';
import { FIGHTING_STYLE_IDS } from '@/lib/dnd-helpers';

export const SUBCLASS_IDS_BY_CLASS = {
  barbarian: ['berserker', 'wildheart', 'worldtree', 'zealot'],
  bard: ['collegedance', 'collegeglamour', 'collegelore', 'collegevalor'],
  cleric: ['lifedomain', 'lightdomain', 'trickerydomain', 'wardomain'],
  druid: ['circleland', 'circlemoon', 'circlesea', 'circlestars'],
  fighter: ['champion', 'battlemaster', 'eldritchknight', 'psiwarrior'],
  monk: ['warriorofmercy', 'warriorofshadow', 'warriorofelements', 'warrioropenhand'],
  paladin: ['oathofdevotion', 'oathofglory', 'oathofancients', 'oathofvengeance'],
  ranger: ['beastmaster', 'feywanderer', 'gloomstalker', 'hunter'],
  rogue: ['thief', 'assassin', 'arcanetrickster', 'soulknife'],
  sorcerer: ['aberrantsorcery', 'clockworksorcery', 'draconicsorcery', 'wildmagicsorcery'],
  warlock: ['archfeypatron', 'celestialpatron', 'fiendpatron', 'greatoldonepatron'],
  wizard: ['abjurer', 'diviner', 'evoker', 'illusionist'],
} as const satisfies Record<ClassId, readonly [string, string, string, string]>;

export type SubclassId = (typeof SUBCLASS_IDS_BY_CLASS)[ClassId][number];
export const SUBCLASS_IDS: readonly SubclassId[] = Object.values(SUBCLASS_IDS_BY_CLASS).flat() as SubclassId[];

export const SUBCLASS_SOURCES: Record<SubclassId, SubclassSource> = {
  // Barbarian
  // Path levels follow the 2024 Barbarian table: 3 / 6 / 10 / 14.
  berserker: {
    // SRD 5.2.1
    features: [
      {
        classLevel: 3,
        grants: [{ type: 'feature', feature: { id: 'berserker-frenzy' } }],
      },
      {
        classLevel: 6,
        grants: [{ type: 'feature', feature: { id: 'berserker-mindless-rage' } }],
      },
      {
        classLevel: 10,
        grants: [{ type: 'feature', feature: { id: 'berserker-retaliation' } }],
      },
      {
        classLevel: 14,
        grants: [{ type: 'feature', feature: { id: 'berserker-intimidating-presence' } }],
      },
    ] satisfies readonly SubclassFeature[],
  },
  wildheart: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Animal Speaker: Beast Sense and Speak with Animals, castable only as Rituals (WIS).
          { type: 'feature', feature: { id: 'wildheart-animal-speaker' } },
          { type: 'spell', spellId: 'beast-sense', alwaysPrepared: true },
          { type: 'spell', spellId: 'speak-with-animals', alwaysPrepared: true },
          // Rage of the Wilds: Bear/Eagle/Wolf is chosen each time you Rage, so it stays descriptive.
          { type: 'feature', feature: { id: 'wildheart-rage-of-the-wilds' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Owl/Panther/Salmon, changeable on a Long Rest — descriptive for now.
          { type: 'feature', feature: { id: 'wildheart-aspect-of-the-wilds' } },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Nature Speaker: Commune with Nature, castable only as a Ritual.
          { type: 'feature', feature: { id: 'wildheart-nature-speaker' } },
          { type: 'spell', spellId: 'commune-with-nature', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 14,
        grants: [{ type: 'feature', feature: { id: 'wildheart-power-of-the-wilds' } }],
      },
    ] satisfies readonly SubclassFeature[],
  },
  worldtree: {
    features: [
      {
        classLevel: 3,
        grants: [{ type: 'feature', feature: { id: 'worldtree-vitality-of-the-tree' } }],
      },
      {
        classLevel: 6,
        grants: [{ type: 'feature', feature: { id: 'worldtree-branches-of-the-tree' } }],
      },
      {
        classLevel: 10,
        grants: [{ type: 'feature', feature: { id: 'worldtree-battering-roots' } }],
      },
      {
        classLevel: 14,
        grants: [{ type: 'feature', feature: { id: 'worldtree-travel-along-the-tree' } }],
      },
    ] satisfies readonly SubclassFeature[],
  },
  zealot: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Divine Fury: Necrotic or Radiant is chosen on each hit, not once at build time.
          { type: 'feature', feature: { id: 'zealot-divine-fury' } },
          { type: 'feature', feature: { id: 'zealot-warrior-of-the-gods' } },
          // Warrior of the Gods: a pool of d12 healing dice — 4, 5 at L6, 6 at L12, 7 at L17.
          {
            type: 'resource-pool',
            poolId: 'warrior-of-the-gods',
            max: {
              mode: 'level-steps',
              classId: 'barbarian',
              steps: [
                { minLevel: 3, value: 4 },
                { minLevel: 6, value: 5 },
                { minLevel: 12, value: 6 },
                { minLevel: 17, value: 7 },
              ],
            },
            regen: 'long-rest',
            dieSizeSteps: [{ minLevel: 3, dieSize: 12 }],
          },
        ],
      },
      {
        classLevel: 6,
        grants: [{ type: 'feature', feature: { id: 'zealot-fanatical-focus' } }],
      },
      {
        classLevel: 10,
        grants: [{ type: 'feature', feature: { id: 'zealot-zealous-presence' } }],
      },
      {
        classLevel: 14,
        grants: [{ type: 'feature', feature: { id: 'zealot-rage-of-the-gods' } }],
      },
    ] satisfies readonly SubclassFeature[],
  },
  // Bard
  collegedance: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Dazzling Footwork (2024): Dance Virtuoso, Unarmored Defense (10 + DEX + CHA),
          // Agile Strikes, and Bardic Damage, all while not wearing armor or wielding a Shield.
          { type: 'feature', feature: { id: 'collegedance-dazzling-footwork' } },
          { type: 'armor-class', calculation: { mode: 'unarmored', formula: 'dance' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          { type: 'feature', feature: { id: 'collegedance-inspiring-movement' } },
          { type: 'feature', feature: { id: 'collegedance-tandem-footwork' } },
        ],
      },
      { classLevel: 14, grants: [{ type: 'feature', feature: { id: 'collegedance-leading-evasion' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  collegeglamour: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Beguiling Magic: Charm Person and Mirror Image always prepared.
          { type: 'feature', feature: { id: 'collegeglamour-beguiling-magic' } },
          { type: 'spell', spellId: 'charm-person', alwaysPrepared: true },
          { type: 'spell', spellId: 'mirror-image', alwaysPrepared: true },
          { type: 'feature', feature: { id: 'collegeglamour-mantle-of-inspiration' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Mantle of Majesty: Command always prepared.
          { type: 'feature', feature: { id: 'collegeglamour-mantle-of-majesty' } },
          { type: 'spell', spellId: 'command', alwaysPrepared: true },
        ],
      },
      { classLevel: 14, grants: [{ type: 'feature', feature: { id: 'collegeglamour-unbreakable-majesty' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  collegelore: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Bonus Proficiencies: three skills (SRD 5.2.1). The picker hides skills you already have.
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'subclass', 'collegelore', 0),
            count: 3,
            from: null,
          },
          // Cutting Words: reaction to subtract Bardic die from a creature's roll
          { type: 'feature', feature: { id: 'collegelore-cutting-words' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Magical Discoveries: two Cleric/Druid/Wizard spells. Descriptive until a spell-choice
          // can draw from several class lists.
          { type: 'feature', feature: { id: 'collegelore-magical-discoveries' } },
        ],
      },
      { classLevel: 14, grants: [{ type: 'feature', feature: { id: 'collegelore-peerless-skill' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  collegevalor: {
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'feature', feature: { id: 'collegevalor-combat-inspiration' } },
          // Martial Training: Martial weapons, Medium armor and Shields; a Simple or Martial
          // weapon can serve as a spellcasting focus.
          { type: 'feature', feature: { id: 'collegevalor-martial-training' } },
          { type: 'proficiency', category: 'armor', id: 'medium' },
          { type: 'proficiency', category: 'armor', id: 'shields' },
          { type: 'proficiency', category: 'weapon', id: 'martial' },
        ],
      },
      {
        classLevel: 6,
        grants: [{ type: 'feature', feature: { id: 'collegevalor-extra-attack' } }],
      },
      { classLevel: 14, grants: [{ type: 'feature', feature: { id: 'collegevalor-battle-magic' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  // Cleric
  lifedomain: {
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'feature', feature: { id: 'lifedomain-disciple-of-life' } },
          { type: 'feature', feature: { id: 'lifedomain-preserve-life' } },
          { type: 'spell', spellId: 'aid', alwaysPrepared: true },
          { type: 'spell', spellId: 'bless', alwaysPrepared: true },
          { type: 'spell', spellId: 'cure-wounds', alwaysPrepared: true },
          { type: 'spell', spellId: 'lesser-restoration', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'mass-healing-word', alwaysPrepared: true },
          { type: 'spell', spellId: 'revivify', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [{ type: 'feature', feature: { id: 'lifedomain-blessed-healer' } }],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'aura-of-life', alwaysPrepared: true },
          { type: 'spell', spellId: 'death-ward', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'greater-restoration', alwaysPrepared: true },
          { type: 'spell', spellId: 'mass-cure-wounds', alwaysPrepared: true },
        ],
      },
      { classLevel: 17, grants: [{ type: 'feature', feature: { id: 'lifedomain-supreme-healing' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  lightdomain: {
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'feature', feature: { id: 'lightdomain-warding-flare' } },
          { type: 'feature', feature: { id: 'lightdomain-radiance-of-the-dawn' } },
          { type: 'spell', spellId: 'burning-hands', alwaysPrepared: true },
          { type: 'spell', spellId: 'faerie-fire', alwaysPrepared: true },
          { type: 'spell', spellId: 'scorching-ray', alwaysPrepared: true },
          { type: 'spell', spellId: 'see-invisibility', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'daylight', alwaysPrepared: true },
          { type: 'spell', spellId: 'fireball', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [{ type: 'feature', feature: { id: 'lightdomain-improved-warding-flare' } }],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'arcane-eye', alwaysPrepared: true },
          { type: 'spell', spellId: 'wall-of-fire', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'flame-strike', alwaysPrepared: true },
          { type: 'spell', spellId: 'scrying', alwaysPrepared: true },
        ],
      },
      { classLevel: 17, grants: [{ type: 'feature', feature: { id: 'lightdomain-corona-of-light' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  trickerydomain: {
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'feature', feature: { id: 'trickerydomain-blessing-of-the-trickster' } },
          { type: 'feature', feature: { id: 'trickerydomain-invoke-duplicity' } },
          { type: 'spell', spellId: 'charm-person', alwaysPrepared: true },
          { type: 'spell', spellId: 'disguise-self', alwaysPrepared: true },
          { type: 'spell', spellId: 'invisibility', alwaysPrepared: true },
          { type: 'spell', spellId: 'pass-without-trace', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'hypnotic-pattern', alwaysPrepared: true },
          { type: 'spell', spellId: 'nondetection', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [{ type: 'feature', feature: { id: 'trickerydomain-tricksters-transposition' } }],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'confusion', alwaysPrepared: true },
          { type: 'spell', spellId: 'dimension-door', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'dominate-person', alwaysPrepared: true },
          { type: 'spell', spellId: 'modify-memory', alwaysPrepared: true },
        ],
      },
      { classLevel: 17, grants: [{ type: 'feature', feature: { id: 'trickerydomain-improved-duplicity' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  wardomain: {
    features: [
      {
        classLevel: 3,
        grants: [
          // War Priest: Bonus Action attacks equal to your Wisdom modifier (minimum once), regained
          // on a Short or Long Rest ('short-rest' regen covers both).
          { type: 'feature', feature: { id: 'wardomain-war-priest' } },
          {
            type: 'resource-pool',
            poolId: 'war-priest',
            max: { mode: 'ability-modifier', classId: 'cleric', ability: 'wis', minimum: 1 },
            regen: 'short-rest',
          },
          { type: 'feature', feature: { id: 'wardomain-guided-strike' } },
          { type: 'spell', spellId: 'guiding-bolt', alwaysPrepared: true },
          { type: 'spell', spellId: 'magic-weapon', alwaysPrepared: true },
          { type: 'spell', spellId: 'shield-of-faith', alwaysPrepared: true },
          { type: 'spell', spellId: 'spiritual-weapon', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'crusaders-mantle', alwaysPrepared: true },
          { type: 'spell', spellId: 'spirit-guardians', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [{ type: 'feature', feature: { id: 'wardomain-war-gods-blessing' } }],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'fire-shield', alwaysPrepared: true },
          { type: 'spell', spellId: 'freedom-of-movement', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'hold-monster', alwaysPrepared: true },
          { type: 'spell', spellId: 'steel-wind-strike', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 17,
        grants: [
          { type: 'feature', feature: { id: 'wardomain-avatar-of-battle' } },
          { type: 'resistance', damageType: 'bludgeoning' },
          { type: 'resistance', damageType: 'piercing' },
          { type: 'resistance', damageType: 'slashing' },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  // Druid
  circleland: {
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'feature', feature: { id: 'circleland-lands-aid' } },
          // Land type choice: Arid/Polar/Temperate/Tropical, each granting its circle spells as
          // always-prepared (leveled) plus a terrain cantrip (alwaysPrepared:false → routes to cantrips[]).
          // Per-tier gating (issue #189): the cantrip and the L1–2 spells are available the moment the
          // subclass is chosen (druid 3); the higher tiers carry `minClassLevel` (5/7/9) and are gated
          // generically in collectBundles against the druid level — so a druid unlocks them at L5/L7/L9.
          {
            type: 'feature-choice',
            key: createChoiceKey('feature-choice', 'subclass', 'circleland', 0),
            options: [
              {
                optionId: 'arid',
                featureId: 'circleland-land-arid',
                grants: [
                  // cantrip — alwaysPrepared:false routes to cantrips[]
                  { type: 'spell', spellId: 'fire-bolt', alwaysPrepared: false },
                  // L3: spell levels 1–2
                  { type: 'spell', spellId: 'burning-hands', alwaysPrepared: true },
                  { type: 'spell', spellId: 'blur', alwaysPrepared: true },
                  // L5: spell level 3
                  { type: 'spell', spellId: 'fireball', alwaysPrepared: true, minClassLevel: 5 },
                  // L7: spell level 4
                  { type: 'spell', spellId: 'blight', alwaysPrepared: true, minClassLevel: 7 },
                  // L9: spell level 5
                  { type: 'spell', spellId: 'wall-of-stone', alwaysPrepared: true, minClassLevel: 9 },
                  // L10 Nature's Ward: Resistance to this land's damage type.
                  { type: 'resistance', damageType: 'fire', minClassLevel: 10 },
                ],
              },
              {
                optionId: 'polar',
                featureId: 'circleland-land-polar',
                grants: [
                  // cantrip — alwaysPrepared:false routes to cantrips[]
                  { type: 'spell', spellId: 'ray-of-frost', alwaysPrepared: false },
                  // L3: spell levels 1–2
                  { type: 'spell', spellId: 'fog-cloud', alwaysPrepared: true },
                  { type: 'spell', spellId: 'hold-person', alwaysPrepared: true },
                  // L5: spell level 3
                  { type: 'spell', spellId: 'sleet-storm', alwaysPrepared: true, minClassLevel: 5 },
                  // L7: spell level 4
                  { type: 'spell', spellId: 'ice-storm', alwaysPrepared: true, minClassLevel: 7 },
                  // L9: spell level 5
                  { type: 'spell', spellId: 'cone-of-cold', alwaysPrepared: true, minClassLevel: 9 },
                  // L10 Nature's Ward: Resistance to this land's damage type.
                  { type: 'resistance', damageType: 'cold', minClassLevel: 10 },
                ],
              },
              {
                optionId: 'temperate',
                featureId: 'circleland-land-temperate',
                grants: [
                  // cantrip — alwaysPrepared:false routes to cantrips[]
                  { type: 'spell', spellId: 'shocking-grasp', alwaysPrepared: false },
                  // L3: spell levels 1–2
                  { type: 'spell', spellId: 'sleep', alwaysPrepared: true },
                  { type: 'spell', spellId: 'misty-step', alwaysPrepared: true },
                  // L5: spell level 3
                  { type: 'spell', spellId: 'lightning-bolt', alwaysPrepared: true, minClassLevel: 5 },
                  // L7: spell level 4
                  { type: 'spell', spellId: 'freedom-of-movement', alwaysPrepared: true, minClassLevel: 7 },
                  // L9: spell level 5
                  { type: 'spell', spellId: 'tree-stride', alwaysPrepared: true, minClassLevel: 9 },
                  // L10 Nature's Ward: Resistance to this land's damage type.
                  { type: 'resistance', damageType: 'lightning', minClassLevel: 10 },
                ],
              },
              {
                optionId: 'tropical',
                featureId: 'circleland-land-tropical',
                grants: [
                  // cantrip — alwaysPrepared:false routes to cantrips[]
                  { type: 'spell', spellId: 'acid-splash', alwaysPrepared: false },
                  // L3: spell levels 1–2
                  { type: 'spell', spellId: 'ray-of-sickness', alwaysPrepared: true },
                  { type: 'spell', spellId: 'web', alwaysPrepared: true },
                  // L5: spell level 3
                  { type: 'spell', spellId: 'stinking-cloud', alwaysPrepared: true, minClassLevel: 5 },
                  // L7: spell level 4
                  { type: 'spell', spellId: 'polymorph', alwaysPrepared: true, minClassLevel: 7 },
                  // L9: spell level 5
                  { type: 'spell', spellId: 'insect-plague', alwaysPrepared: true, minClassLevel: 9 },
                  // L10 Nature's Ward: Resistance to this land's damage type.
                  { type: 'resistance', damageType: 'poison', minClassLevel: 10 },
                ],
              },
            ],
          },
        ],
      },
      {
        classLevel: 6,
        grants: [{ type: 'feature', feature: { id: 'circleland-natural-recovery' } }],
      },
      {
        classLevel: 10,
        // The land-specific Resistance is granted by the chosen land option (minClassLevel 10).
        // Immunity to the Poisoned condition has no grant type yet, so it is description-only.
        grants: [{ type: 'feature', feature: { id: 'circleland-natures-ward' } }],
      },
      {
        classLevel: 14,
        grants: [{ type: 'feature', feature: { id: 'circleland-natures-sanctuary' } }],
      },
    ] satisfies readonly SubclassFeature[],
  },
  circlemoon: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Circle Forms: Wild Shape up to CR = floor(druid level / 3), with temp HP and AC = 13 + WIS.
          // Wild Shape mechanics (CR cap, resource pools) modeled as an inert feature.
          { type: 'feature', feature: { id: 'circlemoon-circle-forms' } },
          // Circle of the Moon Spells, always prepared and gated by druid level. Conjure Animals (L5)
          // and Fount of Moonlight (L7) aren't in the spell catalog yet, so only the description lists them.
          { type: 'feature', feature: { id: 'circlemoon-circle-spells' } },
          { type: 'spell', spellId: 'starry-wisp', alwaysPrepared: false },
          { type: 'spell', spellId: 'cure-wounds', alwaysPrepared: true },
          { type: 'spell', spellId: 'moonbeam', alwaysPrepared: true },
          { type: 'spell', spellId: 'mass-cure-wounds', alwaysPrepared: true, minClassLevel: 9 },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Lunar Radiance (attacks may deal Radiant damage) and Increased Toughness (add WIS to CON
          // saves) while in a Wild Shape form. Conditional, so description-only.
          { type: 'feature', feature: { id: 'circlemoon-improved-circle-forms' } },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Moonlight Step: Bonus Action teleport up to 30 ft; WIS-mod uses per Long Rest (2024 PHB,
          // replaces the 2014 Elemental Wild Shape).
          { type: 'feature', feature: { id: 'circlemoon-moonlight-step' } },
          {
            type: 'resource-pool',
            poolId: 'moonlight-step',
            max: { mode: 'ability-modifier', classId: 'druid', ability: 'wis', minimum: 1 },
            regen: 'long-rest',
          },
        ],
      },
      {
        classLevel: 14,
        grants: [{ type: 'feature', feature: { id: 'circlemoon-lunar-form' } }],
      },
    ] satisfies readonly SubclassFeature[],
  },
  circlesea: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Circle of the Sea Spells, always prepared and gated by druid level. Gust of Wind, Shatter,
          // Thunderwave, Water Breathing, Control Water and Conjure Elemental aren't in the spell
          // catalog yet, so only the description lists them.
          { type: 'feature', feature: { id: 'circlesea-circle-spells' } },
          { type: 'spell', spellId: 'ray-of-frost', alwaysPrepared: false },
          { type: 'spell', spellId: 'fog-cloud', alwaysPrepared: true },
          { type: 'spell', spellId: 'lightning-bolt', alwaysPrepared: true, minClassLevel: 5 },
          { type: 'spell', spellId: 'ice-storm', alwaysPrepared: true, minClassLevel: 7 },
          { type: 'spell', spellId: 'hold-monster', alwaysPrepared: true, minClassLevel: 9 },
          // Wrath of the Sea: expend a Wild Shape use for a 5-ft Emanation that deals Cold damage and pushes.
          { type: 'feature', feature: { id: 'circlesea-wrath-of-the-sea' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Aquatic Affinity: Wrath of the Sea's Emanation grows to 10 ft, and a Swim Speed equal to
          // the Druid's Speed.
          { type: 'speed', mode: 'swim', value: 'walk-equivalent' },
          { type: 'feature', feature: { id: 'circlesea-aquatic-affinity' } },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Stormborn: while Wrath of the Sea is active, a Fly Speed equal to your Speed and Resistance
          // to Cold, Lightning and Thunder. The fly speed is a condition-tagged (display-only) grant;
          // the resistances are conditional, so they stay in the description.
          { type: 'feature', feature: { id: 'circlesea-stormborn' } },
          { type: 'speed', mode: 'fly', value: 'walk-equivalent', condition: 'wrath-of-the-sea' },
        ],
      },
      {
        classLevel: 14,
        grants: [{ type: 'feature', feature: { id: 'circlesea-oceanic-gift' } }],
      },
    ] satisfies readonly SubclassFeature[],
  },
  circlestars: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Star Map: a spellcasting focus; Guidance and Guiding Bolt always prepared.
          { type: 'feature', feature: { id: 'circlestars-star-map' } },
          { type: 'spell', spellId: 'guidance', alwaysPrepared: false },
          { type: 'spell', spellId: 'guiding-bolt', alwaysPrepared: true },
          // Starry Form: use Wild Shape to manifest a constellation (Archer, Chalice, or Dragon)
          { type: 'feature', feature: { id: 'circlestars-starry-form' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // After each Long Rest, roll d6: even = Weal, odd = Woe; Reaction to add/subtract d6 from rolls.
          // The Weal/Woe state isn't modeled; the Reaction uses (WIS modifier, min 1) reset on a Long Rest.
          { type: 'feature', feature: { id: 'circlestars-cosmic-omen' } },
          {
            type: 'resource-pool',
            poolId: 'cosmic-omen-use',
            max: { mode: 'ability-modifier', classId: 'druid', ability: 'wis', minimum: 1 },
            regen: 'long-rest',
          },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Starry Form improvements: Archer/Chalice 2d8, Dragon fly speed; change constellation each turn
          { type: 'feature', feature: { id: 'circlestars-twinkling-constellations' } },
        ],
      },
      {
        classLevel: 14,
        grants: [{ type: 'feature', feature: { id: 'circlestars-full-of-stars' } }],
      },
    ] satisfies readonly SubclassFeature[],
  },
  // Fighter
  champion: {
    // SRD 5.2.1 Champion: Improved Critical and Remarkable Athlete at 3, Additional Fighting
    // Style at 7, Heroic Warrior at 10, Superior Critical at 15, Survivor at 18.
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'feature', feature: { id: 'champion-improved-critical' } },
          { type: 'feature', feature: { id: 'champion-remarkable-athlete' } },
        ],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'feature', feature: { id: 'champion-additional-fighting-style' } },
          {
            type: 'fighting-style-choice',
            key: createChoiceKey('fighting-style-choice', 'class', 'fighter', 1),
            count: 1,
            from: FIGHTING_STYLE_IDS,
          },
        ],
      },
      { classLevel: 10, grants: [{ type: 'feature', feature: { id: 'champion-heroic-warrior' } }] },
      { classLevel: 15, grants: [{ type: 'feature', feature: { id: 'champion-superior-critical' } }] },
      { classLevel: 18, grants: [{ type: 'feature', feature: { id: 'champion-survivor' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  battlemaster: {
    features: [
      { classLevel: 3, grants: [{ type: 'feature', feature: { id: 'battlemaster-combat-superiority' } }] },
      { classLevel: 7, grants: [{ type: 'feature', feature: { id: 'battlemaster-know-your-enemy' } }] },
      { classLevel: 10, grants: [{ type: 'feature', feature: { id: 'battlemaster-improved-combat-superiority' } }] },
      { classLevel: 15, grants: [{ type: 'feature', feature: { id: 'battlemaster-relentless' } }] },
      { classLevel: 18, grants: [{ type: 'feature', feature: { id: 'battlemaster-superior-combat-superiority' } }] },
    ],
  },
  eldritchknight: {
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'spellcasting', ability: 'int', source: 'class' },
          { type: 'feature', feature: { id: 'eldritchknight-spellcasting' } },
        ],
      },
      { classLevel: 7, grants: [{ type: 'feature', feature: { id: 'eldritchknight-war-magic' } }] },
      { classLevel: 10, grants: [{ type: 'feature', feature: { id: 'eldritchknight-eldritch-strike' } }] },
      { classLevel: 15, grants: [{ type: 'feature', feature: { id: 'eldritchknight-arcane-charge' } }] },
      { classLevel: 18, grants: [{ type: 'feature', feature: { id: 'eldritchknight-improved-war-magic' } }] },
    ],
  },
  psiwarrior: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Single umbrella feature for Psionic Power pool (Protective Field, Psionic Strike,
          // Telekinetic Movement).
          { type: 'feature', feature: { id: 'psiwarrior-psionic-power' } },
          // Psionic Energy resource pool: count is 2×PB (4 at L3–4, 6 at L5–8, 8 at L9–12,
          // 10 at L13–16, 12 at L17–20 — the step values equal 2×PB at each PB breakpoint),
          // die size scales d6→d8→d10→d12 by level, and 1 die is regained on a Short Rest (all on a Long Rest).
          {
            type: 'resource-pool',
            poolId: 'psionic-energy',
            max: {
              mode: 'level-steps',
              classId: 'fighter',
              steps: [
                { minLevel: 3, value: 4 },
                { minLevel: 5, value: 6 },
                { minLevel: 9, value: 8 },
                { minLevel: 13, value: 10 },
                { minLevel: 17, value: 12 },
              ],
            },
            regen: { mode: 'compound', shortRestAmount: 1 },
            // 2024 PHB die size scales d6 (L3) → d8 (L5) → d10 (L11) → d12 (L17).
            // These thresholds differ from the 2×PB count steps above (3/5/9/13/17).
            dieSizeSteps: [
              { minLevel: 3, dieSize: 6 },
              { minLevel: 5, dieSize: 8 },
              { minLevel: 11, dieSize: 10 },
              { minLevel: 17, dieSize: 12 },
            ],
          },
          // Telekinetic Movement: usable once per Short Rest WITHOUT spending a Psionic Energy die
          // — a per-feature counter distinct from the pool.
          {
            type: 'resource-pool',
            poolId: 'telekinetic-movement-use',
            max: { mode: 'fixed', value: 1 },
            regen: 'short-rest',
          },
        ],
      },
      {
        classLevel: 7,
        grants: [
          // Umbrella feature for Psi-Powered Leap and Telekinetic Thrust.
          // Telekinetic Thrust forces a STR save vs DC 8 + PB + INT mod.
          { type: 'feature', feature: { id: 'psiwarrior-telekinetic-adept', saveDC: { dcAbility: 'int' } } },
          // Psi-Powered Leap: usable once per Short Rest WITHOUT spending a Psionic Energy die.
          {
            type: 'resource-pool',
            poolId: 'psi-powered-leap-use',
            max: { mode: 'fixed', value: 1 },
            regen: 'short-rest',
          },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Resistance to psychic damage (structural grant)
          { type: 'resistance', damageType: 'psychic' },
          // Charmed/Frightened cleansing mechanic (descriptive feature grant)
          { type: 'feature', feature: { id: 'psiwarrior-guarded-mind' } },
        ],
      },
      {
        classLevel: 15,
        grants: [
          // Spend Psionic Energy dice to grant half cover to allies within 30 ft as a Bonus Action
          { type: 'feature', feature: { id: 'psiwarrior-bulwark-of-force' } },
        ],
      },
      {
        classLevel: 18,
        grants: [
          // Cast Telekinesis (no spell slot, Concentration) using INT as spellcasting ability; also expands Psionic Strike
          { type: 'feature', feature: { id: 'psiwarrior-telekinetic-master' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  // Monk
  warriorofmercy: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Implements of Mercy: skill proficiencies in Insight, Medicine, plus Herbalism Kit tool proficiency
          { type: 'feature', feature: { id: 'warriorofmercy-implements-of-mercy' } },
          { type: 'proficiency', category: 'skill', id: 'insight' },
          { type: 'proficiency', category: 'skill', id: 'medicine' },
          { type: 'proficiency', category: 'tool', id: 'herbalismkit' },
          // Hand of Healing: Magic action, 1 Focus Point — heal Martial Arts die + WIS mod;
          // free during Flurry of Blows (replaces one Unarmed Strike)
          { type: 'feature', feature: { id: 'warriorofmercy-hand-of-healing' } },
          // Hand of Harm: once per turn, 1 Focus Point on an Unarmed Strike hit — extra Necrotic damage
          // equal to a Martial Arts die + WIS mod
          { type: 'feature', feature: { id: 'warriorofmercy-hand-of-harm' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Enhances Hand of Healing (end a condition) and Hand of Harm (Poisoned until the end of
          // your next turn, no saving throw in the 2024 PHB)
          { type: 'feature', feature: { id: 'warriorofmercy-physicians-touch' } },
        ],
      },
      {
        classLevel: 11,
        grants: [
          { type: 'feature', feature: { id: 'warriorofmercy-flurry-of-healing-and-harm' } },
          {
            type: 'resource-pool',
            poolId: 'flurry-of-healing-and-harm',
            max: { mode: 'ability-modifier', classId: 'monk', ability: 'wis', minimum: 1 },
            regen: 'long-rest',
          },
        ],
      },
      {
        classLevel: 17,
        grants: [
          { type: 'feature', feature: { id: 'warriorofmercy-hand-of-ultimate-mercy' } },
          {
            type: 'resource-pool',
            poolId: 'hand-of-ultimate-mercy',
            max: { mode: 'fixed', value: 1 },
            regen: 'long-rest',
          },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  warriorofshadow: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Darkness for 1 Focus Point, Darkvision 60 ft, and the Minor Illusion cantrip (2024 PHB).
          // TODO #93: description-only until Focus-Point spell casts are modeled as spell grants.
          { type: 'feature', feature: { id: 'warriorofshadow-shadow-arts' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Bonus Action: in dim light or darkness, teleport up to 60 ft to another dim/dark space you can see;
          // next melee attack before end of turn has Advantage
          { type: 'feature', feature: { id: 'warriorofshadow-shadow-step' } },
        ],
      },
      { classLevel: 11, grants: [{ type: 'feature', feature: { id: 'warriorofshadow-improved-shadow-step' } }] },
      { classLevel: 17, grants: [{ type: 'feature', feature: { id: 'warriorofshadow-cloak-of-shadows' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  warriorofelements: {
    features: [
      {
        classLevel: 3,
        grants: [
          // 1 Focus Point at the start of your turn, 10 min: +10 ft Unarmed Strike reach, strikes may deal
          // Acid/Cold/Fire/Lightning/Thunder damage and move the target 10 ft on a failed STR save
          { type: 'feature', feature: { id: 'warriorofelements-elemental-attunement' } },
          // Free Elementalism cantrip (WIS); modeled as inert feature grant pending spell-id catalog
          { type: 'feature', feature: { id: 'warriorofelements-manipulate-elements' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Focus Point cost: Magic action — choose a point within 120 ft; all creatures in 20-ft sphere
          // make DEX save vs Monk DC or take 3× Martial Arts die damage of attunement element, half on success
          {
            type: 'feature',
            feature: { id: 'warriorofelements-elemental-burst', saveDC: { dcAbility: 'wis' } },
          },
        ],
      },
      // Stride of the Elements: Fly and Swim Speed equal to your Speed while Elemental Attunement is active.
      { classLevel: 11, grants: [{ type: 'feature', feature: { id: 'warriorofelements-stride-of-the-elements' } }] },
      { classLevel: 17, grants: [{ type: 'feature', feature: { id: 'warriorofelements-elemental-epitome' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  warrioropenhand: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Per-hit choice on Flurry of Blows: Addle (no Opportunity Attacks, no save), Push (STR save vs Monk DC, 15 ft),
          // or Topple (DEX save vs Monk DC, Prone) — SRD 5.2.1. Sub-option choice is a runtime/gameplay decision (out of scope).
          {
            type: 'feature',
            feature: { id: 'warrioropenhand-open-hand-technique', saveDC: { dcAbility: 'wis' } },
          },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Bonus Action: regain HP equal to a Martial Arts die roll + WIS modifier (min 1);
          // WIS-modifier uses (min 1) per Long Rest (SRD 5.2.1).
          { type: 'feature', feature: { id: 'warrioropenhand-wholeness-of-body' } },
          {
            type: 'resource-pool',
            poolId: 'wholeness-of-body',
            max: { mode: 'ability-modifier', classId: 'monk', ability: 'wis', minimum: 1 },
            regen: 'long-rest',
          },
        ],
      },
      { classLevel: 11, grants: [{ type: 'feature', feature: { id: 'warrioropenhand-fleet-step' } }] },
      {
        classLevel: 17,
        grants: [{ type: 'feature', feature: { id: 'warrioropenhand-quivering-palm', saveDC: { dcAbility: 'wis' } } }],
      },
    ] satisfies readonly SubclassFeature[],
  },
  // Paladin
  oathofdevotion: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Sacred Weapon: 1 minute — weapon glows, +CHA mod to attack rolls (Channel Divinity option)
          // REMOVED: oathofdevotion-holy-rebuke — not a 2024 PHB option; 2024 Devotion has only Sacred Weapon
          { type: 'feature', feature: { id: 'oathofdevotion-sacred-weapon' } },
          // Devotion L3 oath spells (2024 PHB)
          { type: 'spell', spellId: 'protection-from-evil-and-good', alwaysPrepared: true },
          { type: 'spell', spellId: 'shield-of-faith', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          // Devotion L5 oath spells (Paladin 5 → spell levels 1–2)
          { type: 'spell', spellId: 'aid', alwaysPrepared: true },
          { type: 'spell', spellId: 'zone-of-truth', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 7,
        grants: [
          // Aura of Devotion: you and allies in your Aura of Protection (10 ft, 30 ft at L18) are immune to Charmed
          { type: 'feature', feature: { id: 'oathofdevotion-aura-of-devotion', inAuraOfProtection: true } },
        ],
      },
      {
        classLevel: 9,
        grants: [
          // Devotion L9 oath spells (Paladin 9 → spell levels 3)
          { type: 'spell', spellId: 'beacon-of-hope', alwaysPrepared: true },
          { type: 'spell', spellId: 'dispel-magic', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 13,
        grants: [
          // Devotion L13 oath spells (Paladin 13 → spell level 4)
          { type: 'spell', spellId: 'freedom-of-movement', alwaysPrepared: true },
          { type: 'spell', spellId: 'guardian-of-faith', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 15,
        grants: [
          // Smite of Protection: when you use Divine Smite, all allies within 30 ft gain a bonus to AC equal to your CHA modifier until your next turn
          { type: 'feature', feature: { id: 'oathofdevotion-smite-of-protection' } },
        ],
      },
      {
        classLevel: 17,
        grants: [
          // Devotion L17 oath spells (Paladin 17 → spell level 5)
          { type: 'spell', spellId: 'commune', alwaysPrepared: true },
          { type: 'spell', spellId: 'flame-strike', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 20,
        grants: [
          // Holy Nimbus: action, 1 minute — aura of sunlight (60 ft radius), enemies starting turn in it take 10 Radiant damage; advantage on saves vs spells cast by Fiends and Undead
          { type: 'feature', feature: { id: 'oathofdevotion-holy-nimbus' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  oathofglory: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Peerless Athlete: 1 minute — Advantage on STR/DEX checks, carry capacity doubles, jump distance doubles (Channel Divinity option)
          { type: 'feature', feature: { id: 'oathofglory-peerless-athlete' } },
          // Inspiring Smite: after Divine Smite, distribute 2d8 + Paladin level temp HP to creatures within 30 ft (Channel Divinity option)
          { type: 'feature', feature: { id: 'oathofglory-inspiring-smite' } },
          // Glory L3 oath spells (2024 PHB)
          { type: 'spell', spellId: 'guiding-bolt', alwaysPrepared: true },
          { type: 'spell', spellId: 'heroism', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          // Glory L5 oath spells (Paladin 5 → spell levels 1–2)
          { type: 'spell', spellId: 'enhance-ability', alwaysPrepared: true },
          { type: 'spell', spellId: 'magic-weapon', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 7,
        grants: [
          // Aura of Alacrity: Speed +10 ft; allies entering or starting a turn in your Aura of Protection get +10 ft.
          // Descriptive only: there is no additive speed grant yet, so resolved walking speed doesn't include the +10.
          { type: 'feature', feature: { id: 'oathofglory-aura-of-alacrity', inAuraOfProtection: true } },
        ],
      },
      {
        classLevel: 9,
        grants: [
          // Glory L9 oath spells (Paladin 9 → spell level 3)
          { type: 'spell', spellId: 'haste', alwaysPrepared: true },
          { type: 'spell', spellId: 'protection-from-energy', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 13,
        grants: [
          // Glory L13 oath spells (Paladin 13 → spell level 4)
          { type: 'spell', spellId: 'compulsion', alwaysPrepared: true },
          { type: 'spell', spellId: 'freedom-of-movement', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 15,
        grants: [
          // Glorious Defense: when you or another creature within 10 ft is hit, use your Reaction to grant a bonus to AC equal to your CHA modifier; if the attack misses, you can make one weapon attack against the attacker
          { type: 'feature', feature: { id: 'oathofglory-glorious-defense' } },
        ],
      },
      {
        classLevel: 17,
        grants: [
          // Glory L17 oath spells (Paladin 17 → spell level 5)
          { type: 'spell', spellId: 'legend-lore', alwaysPrepared: true },
          { type: 'spell', spellId: 'yolandes-regal-presence', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 20,
        grants: [
          // Living Legend: bonus action, 1 minute — become a figure of divine glory; CHA modifier replaces any ability modifier for attack rolls, and once per turn on a hit add CHA modifier as extra damage; failed saves can be rerolled once
          { type: 'feature', feature: { id: 'oathofglory-living-legend' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  oathofancients: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Nature's Wrath: STR or DEX save vs Restrained by spectral vines (Channel Divinity option)
          // saveDC uses CHA per 2024 PHB (Paladin uses CHA for spellcasting/CD DCs)
          { type: 'feature', feature: { id: 'oathofancients-natures-wrath', saveDC: { dcAbility: 'cha' } } },
          // REMOVED: oathofancients-turn-the-faithless — 2024 PHB Ancients CD has only Nature's Wrath (confirmed removal)
          // Ancients L3 oath spells (2024 PHB)
          { type: 'spell', spellId: 'ensnaring-strike', alwaysPrepared: true },
          { type: 'spell', spellId: 'speak-with-animals', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          // Ancients L5 oath spells (Paladin 5 → spell levels 1–2)
          { type: 'spell', spellId: 'misty-step', alwaysPrepared: true },
          { type: 'spell', spellId: 'moonbeam', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 7,
        grants: [
          // Aura of Warding (2024 PHB): you and allies in your Aura of Protection have Resistance to Necrotic,
          // Psychic, and Radiant damage (while you are not Incapacitated). The 2024 rule is typed
          // (not the 2014 "damage from spells"), so it maps to plain typed resistance grants — the
          // paladin is always inside their own aura. Allies are covered while in the Aura of Protection,
          // whose size (10 ft, 30 ft at L18) the sheet shows via `inAuraOfProtection`.
          { type: 'feature', feature: { id: 'oathofancients-aura-of-warding', inAuraOfProtection: true } },
          { type: 'resistance', damageType: 'necrotic' },
          { type: 'resistance', damageType: 'psychic' },
          { type: 'resistance', damageType: 'radiant' },
        ],
      },
      {
        classLevel: 9,
        grants: [
          // Ancients L9 oath spells (Paladin 9 → spell level 3)
          { type: 'spell', spellId: 'plant-growth', alwaysPrepared: true },
          { type: 'spell', spellId: 'protection-from-energy', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 13,
        grants: [
          // Ancients L13 oath spells (Paladin 13 → spell level 4)
          { type: 'spell', spellId: 'ice-storm', alwaysPrepared: true },
          { type: 'spell', spellId: 'stoneskin', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 15,
        grants: [
          // Undying Sentinel: when you are reduced to 0 HP, you can drop to 1 HP instead; you can't use this feature again until you finish a Long Rest; you don't age and can't be aged magically
          { type: 'feature', feature: { id: 'oathofancients-undying-sentinel' } },
        ],
      },
      {
        classLevel: 17,
        grants: [
          // Ancients L17 oath spells (Paladin 17 → spell level 5)
          { type: 'spell', spellId: 'commune-with-nature', alwaysPrepared: true },
          { type: 'spell', spellId: 'tree-stride', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 20,
        grants: [
          // Elder Champion: action, 1 minute — transform into avatar of ancient nature; regain 10 HP at start of each turn, Druid spells cost 1 fewer spell slot, enemies within 10 ft must save vs frightened/blinded by nature
          { type: 'feature', feature: { id: 'oathofancients-elder-champion' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  oathofvengeance: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Vow of Enmity: Bonus Action, single target within 10 ft for 1 min — Advantage on attack rolls against it (Channel Divinity option)
          { type: 'feature', feature: { id: 'oathofvengeance-vow-of-enmity' } },
          // REMOVED: oathofvengeance-abjure-enemy — 2024 PHB Vengeance CD has only Vow of Enmity (confirmed removal)
          // Vengeance L3 oath spells (2024 PHB)
          { type: 'spell', spellId: 'bane', alwaysPrepared: true },
          { type: 'spell', spellId: 'hunters-mark', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          // Vengeance L5 oath spells (Paladin 5 → spell levels 1–2)
          { type: 'spell', spellId: 'hold-person', alwaysPrepared: true },
          { type: 'spell', spellId: 'misty-step', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 7,
        grants: [
          // Relentless Avenger: when you hit with an opportunity attack, move up to half your speed (no OA provocation)
          { type: 'feature', feature: { id: 'oathofvengeance-relentless-avenger' } },
        ],
      },
      {
        classLevel: 9,
        grants: [
          // Vengeance L9 oath spells (Paladin 9 → spell level 3)
          { type: 'spell', spellId: 'haste', alwaysPrepared: true },
          { type: 'spell', spellId: 'protection-from-energy', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 13,
        grants: [
          // Vengeance L13 oath spells (Paladin 13 → spell level 4)
          { type: 'spell', spellId: 'banishment', alwaysPrepared: true },
          { type: 'spell', spellId: 'dimension-door', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 15,
        grants: [
          // Soul of Vengeance: when a creature under your Vow of Enmity makes an attack, you can use your Reaction to make a melee weapon attack against it if it is within reach
          { type: 'feature', feature: { id: 'oathofvengeance-soul-of-vengeance' } },
        ],
      },
      {
        classLevel: 17,
        grants: [
          // Vengeance L17 oath spells (Paladin 17 → spell level 5)
          { type: 'spell', spellId: 'hold-monster', alwaysPrepared: true },
          { type: 'spell', spellId: 'scrying', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 20,
        grants: [
          // Avenging Angel: action, 1 hour — sprout wings (fly speed 60 ft), aura of menace (30 ft radius) frightens enemies on failed WIS save for 1 minute, frightened creatures grant you Advantage and your attacks deal extra 2d8 Radiant damage
          { type: 'feature', feature: { id: 'oathofvengeance-avenging-angel' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  // Ranger
  beastmaster: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Primal Companion: expend 1 spell slot (or Hunter's Mark slot) to summon a Beast of the Land/Sea/Sky
          // Stat block scales with PB and Ranger level; no companion grant exists — modeled as inert feature grant
          { type: 'feature', feature: { id: 'beastmaster-primal-companion' } },
        ],
      },
      {
        classLevel: 7,
        grants: [
          // Exceptional Training: companion gains Hunter's Mark on your Hunter's Mark, and can take any
          // combat action as a Bonus Action when commanded
          { type: 'feature', feature: { id: 'beastmaster-exceptional-training' } },
        ],
      },
      { classLevel: 11, grants: [{ type: 'feature', feature: { id: 'beastmaster-bestial-fury' } }] },
      { classLevel: 15, grants: [{ type: 'feature', feature: { id: 'beastmaster-share-spells' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  feywanderer: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Dreadful Strikes: extra 1d4 Psychic on a weapon hit, once per turn per target (1d6 from Ranger 11)
          { type: 'feature', feature: { id: 'feywanderer-dreadful-strikes' } },
          // Otherworldly Glamour (skill proficiency): choose 1 of Deception, Performance, or Persuasion
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'subclass', 'feywanderer', 0),
            count: 1,
            from: ['deception', 'performance', 'persuasion'],
          },
          // Otherworldly Glamour (WIS-to-CHA bonus): inert feature grant; no modifier-substitution grant exists
          { type: 'feature', feature: { id: 'feywanderer-otherworldly-glamour' } },
          // Fey Wanderer Spells — L3 tier (2024 PHB)
          { type: 'spell', spellId: 'charm-person', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          // Fey Wanderer Spells — L5 tier
          { type: 'spell', spellId: 'misty-step', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 7,
        grants: [
          // Beguiling Twist: you and allies within 30 ft have Advantage on Charmed/Frightened saves;
          // Reaction to redirect a failed Charmed/Frightened save to another creature within range
          { type: 'feature', feature: { id: 'feywanderer-beguiling-twist', saveDC: { dcAbility: 'wis' } } },
        ],
      },
      {
        classLevel: 9,
        grants: [
          // Fey Wanderer Spells — L9 tier
          { type: 'spell', spellId: 'summon-fey', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 11,
        grants: [
          // Fey Reinforcements: Summon Fey without a Material component, and once per Long Rest without a slot.
          { type: 'feature', feature: { id: 'feywanderer-fey-reinforcements' } },
          { type: 'resource-pool', poolId: 'fey-reinforcements', max: { mode: 'fixed', value: 1 }, regen: 'long-rest' },
        ],
      },
      {
        classLevel: 13,
        grants: [
          // Fey Wanderer Spells — L13 tier
          { type: 'spell', spellId: 'dimension-door', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 15,
        grants: [
          // Misty Wanderer: Misty Step without a slot WIS-modifier times per Long Rest, bringing a willing creature.
          { type: 'feature', feature: { id: 'feywanderer-misty-wanderer' } },
          {
            type: 'resource-pool',
            poolId: 'misty-wanderer',
            max: { mode: 'ability-modifier', classId: 'ranger', ability: 'wis', minimum: 1 },
            regen: 'long-rest',
          },
        ],
      },
      {
        classLevel: 17,
        grants: [
          // Fey Wanderer Spells — L17 tier
          { type: 'spell', spellId: 'mislead', alwaysPrepared: true },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  gloomstalker: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Dread Ambusher (2024): Ambusher's Leap (+10 ft Speed on your first turn), Dreadful Strike
          // (2d6 Psychic once per turn, WIS-modifier uses per Long Rest) and +WIS to Initiative.
          // The Initiative bonus has no grant type yet, so it is description-only.
          { type: 'feature', feature: { id: 'gloomstalker-dread-ambusher' } },
          {
            type: 'resource-pool',
            poolId: 'dreadful-strike',
            max: { mode: 'ability-modifier', classId: 'ranger', ability: 'wis', minimum: 1 },
            regen: 'long-rest',
          },
          // Umbral Sight: Darkvision 60 ft (or +30 to existing); invisible to creatures relying on Darkvision
          { type: 'feature', feature: { id: 'gloomstalker-umbral-sight' } },
          // Gloom Stalker Spells — L3 tier (2024 PHB)
          { type: 'spell', spellId: 'disguise-self', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          // Gloom Stalker Spells — L5 tier
          { type: 'spell', spellId: 'rope-trick', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 7,
        grants: [
          // Iron Mind (2024 PHB): grants Wisdom saving throw proficiency. If you already have it
          // (multiclass edge), you instead choose Intelligence or Charisma. The saving-throw
          // proficiency-choice infra now exists (#202) to express that INT/CHA branch, but selecting
          // it correctly is conditional on already having WIS proficiency from a prior source —
          // conditional-grant support that doesn't exist yet (cf. #191). So single-class-correct
          // flat WIS is applied here; the conditional branch awaits conditional-grant infra.
          { type: 'feature', feature: { id: 'gloomstalker-iron-mind' } },
          { type: 'proficiency', category: 'saving-throw', id: 'wis' },
        ],
      },
      {
        classLevel: 9,
        grants: [
          // Gloom Stalker Spells — L9 tier
          { type: 'spell', spellId: 'fear', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 11,
        grants: [{ type: 'feature', feature: { id: 'gloomstalker-stalkers-flurry', saveDC: { dcAbility: 'wis' } } }],
      },
      {
        classLevel: 13,
        grants: [
          // Gloom Stalker Spells — L13 tier
          { type: 'spell', spellId: 'greater-invisibility', alwaysPrepared: true },
        ],
      },
      { classLevel: 15, grants: [{ type: 'feature', feature: { id: 'gloomstalker-shadowy-dodge' } }] },
      {
        classLevel: 17,
        grants: [
          // Gloom Stalker Spells — L17 tier
          { type: 'spell', spellId: 'seeming', alwaysPrepared: true },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  hunter: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Hunter's Lore: when you mark a creature with Hunter's Mark, you learn its damage resistances/immunities
          { type: 'feature', feature: { id: 'hunter-hunters-lore' } },
          // Hunter's Prey: choose Colossus Slayer or Horde Breaker (2024 PHB); swappable on a rest.
          {
            type: 'feature-choice',
            key: createChoiceKey('feature-choice', 'subclass', 'hunter', 0),
            options: [
              {
                optionId: 'colossus-slayer',
                featureId: 'hunter-hunters-prey-colossus-slayer',
                grants: [],
              },
              {
                optionId: 'horde-breaker',
                featureId: 'hunter-hunters-prey-horde-breaker',
                grants: [],
              },
            ],
          },
        ],
      },
      {
        classLevel: 7,
        grants: [
          // Defensive Tactics: choose Escape the Horde or Multiattack Defense (2024 PHB); swappable on a rest.
          {
            type: 'feature-choice',
            key: createChoiceKey('feature-choice', 'subclass', 'hunter', 1),
            options: [
              {
                optionId: 'escape-the-horde',
                featureId: 'hunter-defensive-tactics-escape-the-horde',
                grants: [],
              },
              {
                optionId: 'multiattack-defense',
                featureId: 'hunter-defensive-tactics-multiattack-defense',
                grants: [],
              },
            ],
          },
        ],
      },
      { classLevel: 11, grants: [{ type: 'feature', feature: { id: 'hunter-superior-hunters-prey' } }] },
      { classLevel: 15, grants: [{ type: 'feature', feature: { id: 'hunter-superior-hunters-defense' } }] },
    ] satisfies readonly SubclassFeature[],
  },
  // Rogue
  thief: {
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'feature', feature: { id: 'thief-fast-hands' } },
          { type: 'feature', feature: { id: 'thief-second-story-work' } },
          // Second-Story Work (2024 PHB): Climb Speed equals walking speed; DEX-based
          // jump distance is described only in the feature text.
          { type: 'speed', mode: 'climb', value: 'walk-equivalent' },
        ],
      },
      // Supreme Sneak (SRD 5.2.1): a Stealth Attack Cunning Strike option. The 2014 Stealth
      // Expertise is gone in 2024.
      { classLevel: 9, grants: [{ type: 'feature', feature: { id: 'thief-supreme-sneak' } }] },
      { classLevel: 13, grants: [{ type: 'feature', feature: { id: 'thief-use-magic-device' } }] },
      { classLevel: 17, grants: [{ type: 'feature', feature: { id: 'thief-thiefs-reflexes' } }] },
    ],
  },
  assassin: {
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'proficiency', category: 'tool', id: 'disguisekit' },
          { type: 'proficiency', category: 'tool', id: 'poisonerskit' },
          { type: 'feature', feature: { id: 'assassin-assassinate' } },
        ],
      },
      {
        classLevel: 9,
        grants: [{ type: 'feature', feature: { id: 'assassin-infiltration-expertise' } }],
      },
      { classLevel: 13, grants: [{ type: 'feature', feature: { id: 'assassin-envenom-weapons' } }] },
      {
        classLevel: 17,
        // Death Strike: CON save DC 8 + DEX modifier + Proficiency Bonus.
        grants: [{ type: 'feature', feature: { id: 'assassin-death-strike', saveDC: { dcAbility: 'dex' } } }],
      },
    ],
  },
  arcanetrickster: {
    features: [
      {
        classLevel: 3,
        grants: [
          { type: 'spellcasting', ability: 'int', source: 'class' },
          { type: 'feature', feature: { id: 'arcanetrickster-mage-hand-legerdemain' } },
        ],
      },
      { classLevel: 9, grants: [{ type: 'feature', feature: { id: 'arcanetrickster-magical-ambush' } }] },
      { classLevel: 13, grants: [{ type: 'feature', feature: { id: 'arcanetrickster-versatile-trickster' } }] },
      {
        classLevel: 17,
        grants: [
          { type: 'feature', feature: { id: 'arcanetrickster-spell-thief', saveDC: { dcAbility: 'int' } } },
          { type: 'resource-pool', poolId: 'spell-thief', max: { mode: 'fixed', value: 1 }, regen: 'long-rest' },
        ],
      },
    ],
  },
  soulknife: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Single umbrella feature for Psionic Power pool (Psi-Bolstered Knack, Psychic Whispers).
          { type: 'feature', feature: { id: 'soulknife-psionic-power' } },
          // Psionic Energy pool — same shape as Psi Warrior but keyed on Rogue level: 2×PB dice
          // (step values equal 2×PB at each breakpoint), die size scales d6→d12, +1 die on Short Rest.
          {
            type: 'resource-pool',
            poolId: 'psionic-energy',
            max: {
              mode: 'level-steps',
              classId: 'rogue',
              steps: [
                { minLevel: 3, value: 4 },
                { minLevel: 5, value: 6 },
                { minLevel: 9, value: 8 },
                { minLevel: 13, value: 10 },
                { minLevel: 17, value: 12 },
              ],
            },
            regen: { mode: 'compound', shortRestAmount: 1 },
            // 2024 PHB die size scales d6 (L3) → d8 (L5) → d10 (L11) → d12 (L17).
            // These thresholds differ from the 2×PB count steps above (3/5/9/13/17).
            dieSizeSteps: [
              { minLevel: 3, dieSize: 6 },
              { minLevel: 5, dieSize: 8 },
              { minLevel: 11, dieSize: 10 },
              { minLevel: 17, dieSize: 12 },
            ],
          },
          // Psychic Blades: Bonus Action to produce glowing psychic blades as Unarmed Strike alternatives;
          // 1d6 psychic damage (1d8 for the off-hand blade in a two-weapon attack); counts as Finesse for Sneak Attack.
          // No weapon-grant infrastructure exists — described entirely in feature text.
          { type: 'feature', feature: { id: 'soulknife-psychic-blades' } },
        ],
      },
      {
        classLevel: 9,
        grants: [
          // Umbrella feature for Soul Blades options (Homing Strikes, Psychic Teleportation).
          { type: 'feature', feature: { id: 'soulknife-soul-blades' } },
        ],
      },
      {
        classLevel: 13,
        grants: [
          // Psychic Veil: once per Long Rest free, or by expending a Psionic Energy die.
          { type: 'feature', feature: { id: 'soulknife-psychic-veil' } },
          { type: 'resource-pool', poolId: 'psychic-veil', max: { mode: 'fixed', value: 1 }, regen: 'long-rest' },
        ],
      },
      {
        classLevel: 17,
        grants: [
          // Rend Mind: WIS save DC 8 + DEX modifier + Proficiency Bonus; once per Long Rest free,
          // or by expending 3 Psionic Energy dice.
          { type: 'feature', feature: { id: 'soulknife-rend-mind', saveDC: { dcAbility: 'dex' } } },
          { type: 'resource-pool', poolId: 'rend-mind', max: { mode: 'fixed', value: 1 }, regen: 'long-rest' },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  // Sorcerer
  aberrantsorcery: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Telepathic Speech: speak telepathically to one willing creature within 30 ft for 10 min (Intelligence-focused)
          { type: 'feature', feature: { id: 'aberrantsorcery-telepathic-speech' } },
          // Expanded spells (always prepared); mind-sliver is a cantrip (alwaysPrepared:false routes it to cantrips)
          { type: 'spell', spellId: 'arms-of-hadar', alwaysPrepared: true },
          { type: 'spell', spellId: 'calm-emotions', alwaysPrepared: true },
          { type: 'spell', spellId: 'detect-thoughts', alwaysPrepared: true },
          { type: 'spell', spellId: 'dissonant-whispers', alwaysPrepared: true },
          { type: 'spell', spellId: 'mind-sliver', alwaysPrepared: false },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'hunger-of-hadar', alwaysPrepared: true },
          { type: 'spell', spellId: 'sending', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Psionic Sorcery: cast subclass spells without V/M components by spending additional Sorcery Points
          // (2024 PHB places this at L6, not L3)
          { type: 'feature', feature: { id: 'aberrantsorcery-psionic-sorcery' } },
          // Resistance to psychic damage (structural grant)
          { type: 'resistance', damageType: 'psychic' },
          // Psychic Defenses: advantage on saving throws vs Charmed and Frightened conditions
          { type: 'feature', feature: { id: 'aberrantsorcery-psychic-defenses' } },
        ],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'evards-black-tentacles', alwaysPrepared: true },
          { type: 'spell', spellId: 'summon-aberration', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'rarys-telepathic-bond', alwaysPrepared: true },
          { type: 'spell', spellId: 'telekinesis', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Revelation in Flesh: spend 1-4 Sorcery Points as a Bonus Action to gain temporary transformation benefits (swim speed, flight, see through walls, pass through objects) for 10 minutes
          { type: 'feature', feature: { id: 'aberrantsorcery-revelation-in-flesh' } },
        ],
      },
      {
        classLevel: 18,
        grants: [
          // Warping Implosion: Action - teleport up to 120 ft; each creature within 30 ft of origin must succeed on STR save or take 3d10 Force damage and be pulled 30 ft toward your destination
          { type: 'feature', feature: { id: 'aberrantsorcery-warping-implosion' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  clockworksorcery: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Restore Balance: Reaction within 60 ft — cancel Advantage or Disadvantage on a roll (PB/long rest)
          { type: 'feature', feature: { id: 'clockworksorcery-restore-balance' } },
          // Expanded spells (always prepared)
          { type: 'spell', spellId: 'aid', alwaysPrepared: true },
          { type: 'spell', spellId: 'alarm', alwaysPrepared: true },
          { type: 'spell', spellId: 'lesser-restoration', alwaysPrepared: true },
          { type: 'spell', spellId: 'protection-from-evil-and-good', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'dispel-magic', alwaysPrepared: true },
          { type: 'spell', spellId: 'protection-from-energy', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Bastion of Law: spend 1–5 Sorcery Points to create d8-per-SP ward on a creature within 30 ft
          { type: 'feature', feature: { id: 'clockworksorcery-bastion-of-law' } },
        ],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'freedom-of-movement', alwaysPrepared: true },
          { type: 'spell', spellId: 'summon-construct', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'greater-restoration', alwaysPrepared: true },
          { type: 'spell', spellId: 'wall-of-force', alwaysPrepared: true },
        ],
      },
      {
        // Trance of Order: 2024 PHB places this at L14 (not L3)
        classLevel: 14,
        grants: [{ type: 'feature', feature: { id: 'clockworksorcery-trance-of-order' } }],
      },
      {
        classLevel: 18,
        grants: [
          // Clockwork Cavalcade: Action - summon a parade of clockwork creatures that restore HP, repair objects, and dispel spells within a 30-ft Cube
          { type: 'feature', feature: { id: 'clockworksorcery-clockwork-cavalcade' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  draconicsorcery: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Draconic Resilience (SRD 5.2.1): HP max +3 at Sorcerer 3, +1 per later Sorcerer level (= +1 per level),
          // and base AC 10 + DEX + CHA while not wearing armor.
          { type: 'hp-bonus', perLevel: 1 },
          { type: 'armor-class', calculation: { mode: 'unarmored', formula: 'draconic' } },
          // The 2024 subclass has no Dragon Ancestor choice or Draconic language; the damage type is chosen
          // with Elemental Affinity at level 6.
          // Expanded spells (always prepared)
          { type: 'spell', spellId: 'alter-self', alwaysPrepared: true },
          { type: 'spell', spellId: 'chromatic-orb', alwaysPrepared: true },
          { type: 'spell', spellId: 'command', alwaysPrepared: true },
          { type: 'spell', spellId: 'dragons-breath', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'fear', alwaysPrepared: true },
          { type: 'spell', spellId: 'fly', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Elemental Affinity (SRD 5.2.1): choose Acid, Cold, Fire, Lightning or Poison. You have Resistance to it,
          // and add your CHA modifier to one damage roll of a spell that deals that type. The key's index 1 keeps
          // decisions saved for the removed level 3 Dragon Ancestor choice (index 0) from being read as this one.
          { type: 'feature', feature: { id: 'draconicsorcery-elemental-affinity' } },
          {
            type: 'feature-choice',
            key: createChoiceKey('feature-choice', 'subclass', 'draconicsorcery', 1),
            options: [
              {
                optionId: 'acid',
                featureId: 'draconicsorcery-elemental-affinity-acid',
                grants: [{ type: 'resistance', damageType: 'acid' }],
              },
              {
                optionId: 'cold',
                featureId: 'draconicsorcery-elemental-affinity-cold',
                grants: [{ type: 'resistance', damageType: 'cold' }],
              },
              {
                optionId: 'fire',
                featureId: 'draconicsorcery-elemental-affinity-fire',
                grants: [{ type: 'resistance', damageType: 'fire' }],
              },
              {
                optionId: 'lightning',
                featureId: 'draconicsorcery-elemental-affinity-lightning',
                grants: [{ type: 'resistance', damageType: 'lightning' }],
              },
              {
                optionId: 'poison',
                featureId: 'draconicsorcery-elemental-affinity-poison',
                grants: [{ type: 'resistance', damageType: 'poison' }],
              },
            ],
          },
        ],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'arcane-eye', alwaysPrepared: true },
          { type: 'spell', spellId: 'charm-monster', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'legend-lore', alwaysPrepared: true },
          { type: 'spell', spellId: 'summon-dragon', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Dragon Wings: Bonus Action, 60 ft Fly Speed for 1 hour; 1/Long Rest or restore with 3 Sorcery Points
          { type: 'feature', feature: { id: 'draconicsorcery-dragon-wings' } },
        ],
      },
      {
        classLevel: 18,
        grants: [
          // Dragon Companion: cast Summon Dragon without a Material component, once per Long Rest without a slot;
          // can drop Concentration (duration becomes 1 minute)
          { type: 'feature', feature: { id: 'draconicsorcery-dragon-companion' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  wildmagicsorcery: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Wild Magic Surge: after casting a L1+ Sorcerer spell, DM may have you roll d20; on 1, roll Wild Magic Surge table
          { type: 'feature', feature: { id: 'wildmagicsorcery-wild-magic-surge' } },
          // Tides of Chaos: gain Advantage on one attack roll, ability check, or saving throw per long rest;
          // automatically replenishes when you experience a Wild Magic Surge
          { type: 'feature', feature: { id: 'wildmagicsorcery-tides-of-chaos' } },
          // 2024 Wild Magic has no subclass spell list
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Bend Luck: Reaction — spend 2 Sorcery Points to add or subtract 1d4 from a creature's roll within 60 ft
          { type: 'feature', feature: { id: 'wildmagicsorcery-bend-luck' } },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Controlled Chaos: when you roll on the Wild Magic Surge table, you can roll twice and choose which result applies
          { type: 'feature', feature: { id: 'wildmagicsorcery-controlled-chaos' } },
        ],
      },
      {
        classLevel: 18,
        grants: [
          // Tamed Surge: immediately after casting a Sorcerer spell of L1+, you can create a controlled Wild Magic Surge effect chosen from the table (no d20 roll needed)
          { type: 'feature', feature: { id: 'wildmagicsorcery-tamed-surge' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  // Warlock
  archfeypatron: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Steps of the Fey: Misty Step is always prepared; Bonus Action teleport with rider effects (Refreshing Step or Taunting Step)
          { type: 'feature', feature: { id: 'archfeypatron-steps-of-the-fey' } },
          // Archfey patron spells (always prepared)
          { type: 'spell', spellId: 'calm-emotions', alwaysPrepared: true },
          { type: 'spell', spellId: 'faerie-fire', alwaysPrepared: true },
          { type: 'spell', spellId: 'misty-step', alwaysPrepared: true },
          { type: 'spell', spellId: 'phantasmal-force', alwaysPrepared: true },
          { type: 'spell', spellId: 'sleep', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'blink', alwaysPrepared: true },
          { type: 'spell', spellId: 'plant-growth', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Misty Escape: Reaction when you take damage — Misty Step and become Invisible until end of next turn; uses = PB/long rest
          { type: 'feature', feature: { id: 'archfeypatron-misty-escape' } },
          {
            type: 'resource-pool',
            poolId: 'misty-escape',
            max: { mode: 'proficiency-bonus', classId: 'warlock' },
            regen: 'long-rest',
          },
        ],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'dominate-beast', alwaysPrepared: true },
          { type: 'spell', spellId: 'greater-invisibility', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'dominate-person', alwaysPrepared: true },
          { type: 'spell', spellId: 'seeming', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Beguiling Defenses: immunity to Charmed; when a creature tries to Charm you, target makes WIS save or is Charmed by you for 1 minute
          { type: 'feature', feature: { id: 'archfeypatron-beguiling-defenses' } },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Bewitching Magic: after casting an Enchantment/Illusion spell with a Warlock slot, cast Misty Step as part of the same action without a slot
          { type: 'feature', feature: { id: 'archfeypatron-bewitching-magic' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  celestialpatron: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Bonus Proficiency: Religion skill
          { type: 'proficiency', category: 'skill', id: 'religion' },
          // Bonus Cantrips: Light and Sacred Flame (alwaysPrepared:false → routes to cantrips[] via level-0 resolver logic)
          { type: 'spell', spellId: 'light', alwaysPrepared: false },
          { type: 'spell', spellId: 'sacred-flame', alwaysPrepared: false },
          // Healing Light: pool of d6s = 1 + Warlock level; spend as Bonus Action to heal creature within 60 ft
          { type: 'feature', feature: { id: 'celestialpatron-healing-light' } },
          {
            type: 'resource-pool',
            poolId: 'healing-light',
            max: { mode: 'class-level-plus', classId: 'warlock', offset: 1 },
            regen: 'long-rest',
          },
          // Celestial patron spells (always prepared)
          { type: 'spell', spellId: 'aid', alwaysPrepared: true },
          { type: 'spell', spellId: 'cure-wounds', alwaysPrepared: true },
          { type: 'spell', spellId: 'guiding-bolt', alwaysPrepared: true },
          { type: 'spell', spellId: 'lesser-restoration', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'daylight', alwaysPrepared: true },
          { type: 'spell', spellId: 'revivify', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Radiant Soul: resistance to Radiant damage + add CHA mod to one radiant/fire spell damage roll per turn
          { type: 'resistance', damageType: 'radiant' },
          { type: 'feature', feature: { id: 'celestialpatron-radiant-soul' } },
        ],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'guardian-of-faith', alwaysPrepared: true },
          { type: 'spell', spellId: 'wall-of-fire', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'greater-restoration', alwaysPrepared: true },
          { type: 'spell', spellId: 'summon-celestial', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Celestial Resilience: gain temp HP = Warlock level + CHA mod on short/long rest; allies gain half Warlock level
          { type: 'feature', feature: { id: 'celestialpatron-celestial-resilience' } },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Searing Vengeance: Reaction when you/an ally within 60 ft drops to 0 HP — Radiant burst (2d8 + CHA) and Blind nearby foes; the creature rises with 1 HP; 1/long rest
          { type: 'feature', feature: { id: 'celestialpatron-searing-vengeance' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  fiendpatron: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Dark One's Blessing: when you reduce a hostile to 0 HP, gain temp HP = CHA mod + Warlock level
          { type: 'feature', feature: { id: 'fiendpatron-dark-ones-blessing' } },
          // Fiend patron spells (always prepared)
          { type: 'spell', spellId: 'burning-hands', alwaysPrepared: true },
          { type: 'spell', spellId: 'command', alwaysPrepared: true },
          { type: 'spell', spellId: 'scorching-ray', alwaysPrepared: true },
          { type: 'spell', spellId: 'suggestion', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'fireball', alwaysPrepared: true },
          { type: 'spell', spellId: 'stinking-cloud', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Dark One's Own Luck (SRD 5.2.1): add d10 to an ability check or save; uses = CHA modifier
          // (minimum once); all uses regained on a Long Rest.
          { type: 'feature', feature: { id: 'fiendpatron-dark-ones-own-luck' } },
          {
            type: 'resource-pool',
            poolId: 'dark-ones-own-luck',
            max: { mode: 'ability-modifier', classId: 'warlock', ability: 'cha', minimum: 1 },
            regen: 'long-rest',
          },
        ],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'fire-shield', alwaysPrepared: true },
          { type: 'spell', spellId: 'wall-of-fire', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'geas', alwaysPrepared: true },
          { type: 'spell', spellId: 'insect-plague', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Fiendish Resilience: after a Short or Long Rest, choose a damage type other than Force to resist.
          // A runtime choice, not a static grant: stored in characters.rest_choices and shown by ResistancesPanel.
          { type: 'feature', feature: { id: 'fiendpatron-fiendish-resilience' } },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Hurl Through Hell: once per turn on a hit, CHA save vs spell save DC or 8d10 Psychic (non-Fiends)
          // and Incapacitated until the end of your next turn; 1/Long Rest, or restore by expending a Pact Magic slot.
          { type: 'feature', feature: { id: 'fiendpatron-hurl-through-hell', saveDC: { dcAbility: 'cha' } } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  greatoldonepatron: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Bonus Proficiency (choice): Arcana, History, Intimidation, Nature, Religion, or Survival
          {
            type: 'proficiency-choice',
            category: 'skill',
            key: createChoiceKey('skill-choice', 'subclass', 'greatoldonepatron', 1),
            count: 1,
            from: ['arcana', 'history', 'intimidation', 'nature', 'religion', 'survival'],
          },
          // Awakened Mind: telepathic communication with creatures within 30 ft sharing a language
          { type: 'feature', feature: { id: 'greatoldonepatron-awakened-mind' } },
          // Great Old One patron spells (always prepared)
          { type: 'spell', spellId: 'detect-thoughts', alwaysPrepared: true },
          { type: 'spell', spellId: 'dissonant-whispers', alwaysPrepared: true },
          { type: 'spell', spellId: 'hideous-laughter', alwaysPrepared: true },
          { type: 'spell', spellId: 'phantasmal-force', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 5,
        grants: [
          { type: 'spell', spellId: 'clairvoyance', alwaysPrepared: true },
          { type: 'spell', spellId: 'hunger-of-hadar', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Clairvoyant Combatant: creature within 60 ft must make WIS save or you have Advantage against it and are invisible to it for 1 min; uses = PB/long rest
          { type: 'feature', feature: { id: 'greatoldonepatron-clairvoyant-combatant' } },
          {
            type: 'resource-pool',
            poolId: 'clairvoyant-combatant',
            max: { mode: 'proficiency-bonus', classId: 'warlock' },
            regen: 'long-rest',
          },
        ],
      },
      {
        classLevel: 7,
        grants: [
          { type: 'spell', spellId: 'confusion', alwaysPrepared: true },
          { type: 'spell', spellId: 'summon-aberration', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 9,
        grants: [
          { type: 'spell', spellId: 'modify-memory', alwaysPrepared: true },
          { type: 'spell', spellId: 'telekinesis', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Eldritch Hex: one creature you can see becomes Hexed; if it damages you, it takes psychic damage = PB; 1 use/long rest
          { type: 'feature', feature: { id: 'greatoldonepatron-eldritch-hex' } },
          { type: 'resource-pool', poolId: 'eldritch-hex', max: { mode: 'fixed', value: 1 }, regen: 'long-rest' },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Create Thrall: cast Dominate Monster on a Humanoid as an action without a slot (1 hour, no Concentration); the thrall is immune to Charm from others; 1/long rest
          { type: 'feature', feature: { id: 'greatoldonepatron-create-thrall' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  // Wizard
  abjurer: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Abjuration Savant: copy/inscribe Abjuration spells into spellbook at half the usual cost
          { type: 'feature', feature: { id: 'abjurer-abjuration-savant' } },
          // Arcane Ward: casting a L1+ Abjuration spell creates or repairs a ward with HP = 2× Wizard level + INT mod;
          // ward absorbs damage; casting more Abjuration spells (L1+) repairs the ward
          { type: 'feature', feature: { id: 'abjurer-arcane-ward' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Projected Ward: Reaction — when a creature within 30 ft takes damage, your Arcane Ward absorbs that damage instead
          { type: 'feature', feature: { id: 'abjurer-projected-ward' } },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Spellbreaker: Counterspell and Dispel Magic are always prepared; Dispel Magic can be cast as a
          // Bonus Action; add PB to the check; a failed Counterspell or Dispel Magic cast doesn't expend the slot
          { type: 'feature', feature: { id: 'abjurer-spellbreaker' } },
          { type: 'spell', spellId: 'counterspell', alwaysPrepared: true },
          { type: 'spell', spellId: 'dispel-magic', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Spell Resistance: Advantage on saving throws against spells, and Resistance to the damage of spells
          { type: 'feature', feature: { id: 'abjurer-spell-resistance' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  diviner: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Divination Savant: copy/inscribe Divination spells into spellbook at half the usual cost
          { type: 'feature', feature: { id: 'diviner-divination-savant' } },
          // Portent: after each long rest, roll 2 d20s; replace any attack roll, ability check, or saving throw
          // you can see with one of these rolls; each pre-rolled die can be used once
          { type: 'feature', feature: { id: 'diviner-portent' } },
          // Portent resource pool: 2 Portent dice at L3, upgrading to 3 at L14 via Greater Portent.
          // Uses level-steps (keyed on Wizard level) so the pool scales — a fixed pool cannot.
          {
            type: 'resource-pool',
            poolId: 'portent',
            max: {
              mode: 'level-steps',
              classId: 'wizard',
              steps: [
                { minLevel: 3, value: 2 },
                { minLevel: 14, value: 3 },
              ],
            },
            regen: 'long-rest',
          },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Expert Divination: when you cast a Divination spell of L2+, regain one expended spell slot of a
          // level lower than the spell cast (max L5)
          { type: 'feature', feature: { id: 'diviner-expert-divination' } },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // The Third Eye: Bonus Action — gain one of: Darkvision 120 ft, Ethereal Sight,
          // Greater Comprehension, or See Invisibility; lasts until incapacitated or until used again
          { type: 'feature', feature: { id: 'diviner-the-third-eye' } },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Greater Portent: you roll three d20s for Portent rather than two (Portent pool 2 → 3, handled above)
          { type: 'feature', feature: { id: 'diviner-greater-portent' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  evoker: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Evocation Savant: copy/inscribe Evocation spells into spellbook at half the usual cost
          { type: 'feature', feature: { id: 'evoker-evocation-savant' } },
          // Potent Cantrip: when a creature succeeds on a saving throw against a cantrip you cast,
          // it takes half damage (2024 PHB: moved from L6 to L3)
          { type: 'feature', feature: { id: 'evoker-potent-cantrip' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Sculpt Spells: when you cast an Evocation spell that affects other creatures you can see,
          // choose up to 1 + spell level allies; chosen creatures automatically succeed their saves and take no damage
          // (2024 PHB: moved from L3 to L6)
          { type: 'feature', feature: { id: 'evoker-sculpt-spells' } },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Empowered Evocation: add your INT modifier to one damage roll of any Wizard Evocation spell you cast
          { type: 'feature', feature: { id: 'evoker-empowered-evocation' } },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Overchannel: deal maximum damage with a L1–5 damage spell; repeated uses before a Long Rest
          // deal necrotic backlash damage (runtime mechanic — inert feature grant for now)
          { type: 'feature', feature: { id: 'evoker-overchannel' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
  illusionist: {
    features: [
      {
        classLevel: 3,
        grants: [
          // Illusion Savant: copy/inscribe Illusion spells into spellbook at half the usual cost
          { type: 'feature', feature: { id: 'illusionist-illusion-savant' } },
          // Improved Illusions: when you cast an Illusion spell of L1+, you can alter one feature of the
          // illusion as a Bonus Action
          { type: 'feature', feature: { id: 'illusionist-improved-illusions' } },
        ],
      },
      {
        classLevel: 6,
        grants: [
          // Phantasmal Creatures: 2024 PHB grants Summon Beast + Summon Fey always prepared (issue #213).
          // The PB free-casts-per-long-rest pool is deferred (runtime/PB-max blocker, refs #159).
          { type: 'feature', feature: { id: 'illusionist-phantasmal-creatures' } },
          { type: 'spell', spellId: 'summon-beast', alwaysPrepared: true },
          { type: 'spell', spellId: 'summon-fey', alwaysPrepared: true },
        ],
      },
      {
        classLevel: 10,
        grants: [
          // Illusory Self: Reaction — when a creature makes an attack roll against you, interpose an illusion
          // that causes the attack to automatically miss; 1 use per short rest
          { type: 'feature', feature: { id: 'illusionist-illusory-self' } },
          // Illusory Self resource pool: 1 use, recharges on Short or Long Rest
          { type: 'resource-pool', poolId: 'illusory-self', max: { mode: 'fixed', value: 1 }, regen: 'short-rest' },
        ],
      },
      {
        classLevel: 14,
        grants: [
          // Illusory Reality: make one inanimate, nonmagical object from an illusion spell real for 1 minute
          // (runtime mechanic — inert feature grant for now)
          { type: 'feature', feature: { id: 'illusionist-illusory-reality' } },
        ],
      },
    ] satisfies readonly SubclassFeature[],
  },
};

export const isSubclassId = (id: string): id is SubclassId =>
  Object.prototype.hasOwnProperty.call(SUBCLASS_SOURCES, id);
