import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ClassStep } from '@/components/character-builder/ClassStep';
import type { ResolvedCharacter, ResolvedSpellcasting, ResolvedFeature, PendingChoice } from '@/types/resolved';
import type { CharacterBuild, ChoiceKey } from '@/types/choices';
import type { GrantBundle } from '@/types/sources';

// ---------------------------------------------------------------------------
// i18n mock — returns the last segment of the key so we can assert on it
// ---------------------------------------------------------------------------

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const segments = key.split('.');
      // fightingStyles.<id>.name / .description -> "<id>:name" / "<id>:description"
      if (segments[0] === 'fightingStyles' && segments.length === 3) {
        return `${segments[1]}:${segments[2]}`;
      }
      const last = segments[segments.length - 1];
      if (opts && 'count' in opts) return `${last}:${String(opts.count)}`;
      if (opts && 'source' in opts) return `${last}:${String(opts.source)}`;
      return last;
    },
    i18n: { language: 'en' },
  }),
}));

// ---------------------------------------------------------------------------
// react-router-dom mock
// ---------------------------------------------------------------------------

vi.mock('react-router-dom', () => ({
  useParams: () => ({ campaignSlug: 'test-campaign' }),
}));

// ---------------------------------------------------------------------------
// useGameData mock — returns full SUBCLASS_SOURCES by default
// ---------------------------------------------------------------------------

import { SUBCLASS_SOURCES } from '@/lib/sources/subclasses';
import { CLASS_SOURCES } from '@/lib/sources/classes';
import { SPECIES_SOURCES } from '@/lib/sources/species';
import { BACKGROUND_SOURCES } from '@/lib/sources/backgrounds';
import { FEAT_SOURCES } from '@/lib/sources/feats';

vi.mock('@/hooks/useGameData', () => ({
  useGameData: () => ({
    species: SPECIES_SOURCES,
    classes: CLASS_SOURCES,
    backgrounds: BACKGROUND_SOURCES,
    feats: FEAT_SOURCES,
    subclasses: SUBCLASS_SOURCES,
    allowedSourceBooks: ['phb-2024'],
  }),
}));

// ---------------------------------------------------------------------------
// Context mock
// ---------------------------------------------------------------------------

const mockMakeChoice = vi.fn();
const mockClearChoice = vi.fn();

let mockContextValue: {
  bundles: readonly GrantBundle[];
  resolved: Partial<ResolvedCharacter> | null;
  build: Pick<CharacterBuild, 'choices'> | null;
  makeChoice: typeof mockMakeChoice;
  clearChoice: typeof mockClearChoice;
};

vi.mock('@/hooks/useCharacterContext', () => ({
  useCharacterContext: () => mockContextValue,
}));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const FIGHTER_CHOICE_KEY = 'fighting-style-choice:class:fighter:0' as ChoiceKey;

function fighterFightingStyleBundle(): GrantBundle {
  return {
    source: { origin: 'class', id: 'fighter', level: 1 },
    grants: [
      {
        type: 'fighting-style-choice',
        key: FIGHTER_CHOICE_KEY,
        count: 1,
        from: ['archery', 'defense', 'dueling'] as const,
      },
    ],
  };
}

function wizardSpellcasting(): ResolvedSpellcasting {
  return {
    ability: 'int',
    spellSaveDC: 13,
    spellAttackBonus: 5,
    cantrips: ['Fire Bolt', 'Mage Hand', 'Prestidigitation'],
    cantripsKnown: 0,
    knownSpells: [],
    spellsKnown: [],
    alwaysPreparedSpells: [],
    slots: [2],
    preparedCount: 3,
    pactMagic: null,
    featCasting: [],
  };
}

// ---------------------------------------------------------------------------
// Additional fixtures
// ---------------------------------------------------------------------------

const ROGUE_SUBCLASS_CHOICE_KEY = 'subclass:class:rogue:0' as ChoiceKey;

function rogueL1Features(): readonly ResolvedFeature[] {
  return [
    {
      feature: { id: 'rogue-sneak-attack' },
      source: { origin: 'class', id: 'rogue', level: 1 },
    },
    {
      feature: { id: 'rogue-thieves-cant' },
      source: { origin: 'class', id: 'rogue', level: 1 },
    },
  ];
}

function rogueSubclassChoice(): Extract<PendingChoice, { type: 'subclass' }> {
  return {
    type: 'subclass',
    choiceKey: ROGUE_SUBCLASS_CHOICE_KEY,
    classId: 'rogue',
    source: { origin: 'class', id: 'rogue', level: 3 },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ClassStep', () => {
  beforeEach(() => {
    mockContextValue = {
      bundles: [],
      resolved: { spellcasting: null } as Partial<ResolvedCharacter>,
      build: { choices: {} },
      makeChoice: mockMakeChoice,
      clearChoice: mockClearChoice,
    };
  });

  it('renders fighting-style radios from the bundle grant for a Fighter', () => {
    mockContextValue.bundles = [fighterFightingStyleBundle()];

    render(<ClassStep />);

    expect(screen.getByText('fightingStyles')).toBeTruthy();
    expect(screen.getByText('archery:name')).toBeTruthy();
    expect(screen.getByText('defense:name')).toBeTruthy();
    expect(screen.getByText('dueling:name')).toBeTruthy();
  });

  it('calls makeChoice with fighting-style-choice decision when a style is selected', () => {
    mockContextValue.bundles = [fighterFightingStyleBundle()];

    render(<ClassStep />);

    const defenseRadio = document.getElementById(`fighting-style-${FIGHTER_CHOICE_KEY}-defense`) as HTMLInputElement;
    expect(defenseRadio).toBeTruthy();

    fireEvent.click(defenseRadio);

    expect(mockMakeChoice).toHaveBeenCalledWith(FIGHTER_CHOICE_KEY, {
      type: 'fighting-style-choice',
      styles: ['defense'],
    });
  });

  it('renders cantrips when the resolved character has spellcasting', () => {
    mockContextValue.resolved = {
      spellcasting: wizardSpellcasting(),
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    expect(screen.getByText('spellcasting')).toBeTruthy();
    expect(screen.getByText(/Fire Bolt, Mage Hand, Prestidigitation/)).toBeTruthy();
  });

  it('renders always-prepared section with translated spell names', () => {
    mockContextValue.resolved = {
      spellcasting: {
        ...wizardSpellcasting(),
        alwaysPreparedSpells: ['speak-with-animals'],
      },
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    // The i18n mock returns the last segment: spells.speak-with-animals.name -> "name"
    // The alwaysPrepared label renders as "alwaysPrepared: " (with trailing colon+space)
    expect(screen.getByText(/alwaysPrepared/)).toBeTruthy();
    expect(screen.getByText('name')).toBeTruthy();
  });

  it('renders fallback when class has no fighting styles and no spellcasting', () => {
    // default context: no bundles, no spellcasting
    render(<ClassStep />);

    expect(screen.getByText('noClassChoices')).toBeTruthy();
    expect(screen.queryByText('fightingStyles')).toBeNull();
    expect(screen.queryByText('spellcasting')).toBeNull();
  });

  it('renders both sections when class has fighting styles and spellcasting', () => {
    mockContextValue.bundles = [fighterFightingStyleBundle()];
    mockContextValue.resolved = {
      spellcasting: wizardSpellcasting(),
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    expect(screen.getByText('fightingStyles')).toBeTruthy();
    expect(screen.getByText('spellcasting')).toBeTruthy();
    expect(screen.queryByText('noClassChoices')).toBeNull();
  });

  it('renders level-1 class features with name and description', () => {
    mockContextValue.resolved = {
      spellcasting: null,
      features: rogueL1Features(),
      pendingChoices: [],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    // The i18n mock returns the last segment: features.<id>.name -> "name"
    // Both features share the same last segment, so we use getAllByText
    expect(screen.getAllByText('name')).toHaveLength(2);
    // Section heading: last segment of characterBuilder.classFeatures.features -> "features"
    expect(screen.getByText('features')).toBeTruthy();
  });

  it('filters out features not from class L1', () => {
    mockContextValue.resolved = {
      spellcasting: null,
      features: [
        // L1 class feature — should render
        {
          feature: { id: 'rogue-sneak-attack' },
          source: { origin: 'class', id: 'rogue', level: 1 },
        },
        // species feature — should NOT render
        {
          feature: { id: 'darkvision' },
          source: { origin: 'species', id: 'elf', level: 0 },
        },
        // class L3 feature — should NOT render
        {
          feature: { id: 'rogue-uncanny-dodge' },
          source: { origin: 'class', id: 'rogue', level: 3 },
        },
      ] as ResolvedFeature[],
      pendingChoices: [],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    // Only one feature list item should appear
    const listItems = document.querySelectorAll('li');
    expect(listItems).toHaveLength(1);
  });

  it('renders SubclassPicker for each pending subclass choice', () => {
    mockContextValue.resolved = {
      spellcasting: null,
      features: [],
      pendingChoices: [rogueSubclassChoice()],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    // The SubclassPicker heading: last segment of characterSheet.subclassPicker.chooseSubclass -> "chooseSubclass"
    expect(screen.getByText('chooseSubclass')).toBeTruthy();
  });

  it('invokes makeChoice with correct payload when a subclass is auto-committed', () => {
    mockContextValue.resolved = {
      spellcasting: null,
      features: [],
      pendingChoices: [rogueSubclassChoice()],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    // SUBCLASS_SOURCES contains thief, assassin, arcanetrickster for rogue.
    // The SubclassPicker renders them as <button> elements. Click the first one.
    const subclassButtons = screen.getAllByRole('button');
    expect(subclassButtons.length).toBeGreaterThan(0);
    fireEvent.click(subclassButtons[0]);

    expect(mockMakeChoice).toHaveBeenCalledWith(
      ROGUE_SUBCLASS_CHOICE_KEY,
      expect.objectContaining({ type: 'subclass', subclassId: expect.any(String) })
    );
  });

  it('renders SubclassPicker for non-Fighter/non-Rogue classes (e.g. wizard) at L3', () => {
    const WIZARD_SUBCLASS_CHOICE_KEY = 'subclass:class:wizard:0' as ChoiceKey;
    const wizardSubclassChoice: Extract<PendingChoice, { type: 'subclass' }> = {
      type: 'subclass',
      choiceKey: WIZARD_SUBCLASS_CHOICE_KEY,
      classId: 'wizard',
      source: { origin: 'class', id: 'wizard', level: 3 },
    };

    mockContextValue.resolved = {
      spellcasting: null,
      features: [],
      pendingChoices: [wizardSubclassChoice],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    // SubclassPicker heading should be present
    expect(screen.getByText('chooseSubclass')).toBeTruthy();

    // SUBCLASS_SOURCES has abjurer, diviner, evoker, illusionist for wizard.
    // The picker renders them as <button> elements — assert at least one is available.
    const subclassButtons = screen.getAllByRole('button');
    expect(subclassButtons.length).toBeGreaterThan(0);

    // Clicking a wizard subclass button should call makeChoice with the wizard choice key
    fireEvent.click(subclassButtons[0]);
    expect(mockMakeChoice).toHaveBeenCalledWith(
      WIZARD_SUBCLASS_CHOICE_KEY,
      expect.objectContaining({ type: 'subclass', subclassId: expect.any(String) })
    );
  });

  it('shows the no-choices notice when only L1 class features are present (no actionable choices)', () => {
    // Display-only features (e.g. Barbarian Rage / Unarmored Defense) are not choices, so the
    // soft notice still surfaces to tell the user there's nothing to decide on this step.
    mockContextValue.resolved = {
      spellcasting: null,
      features: rogueL1Features(),
      pendingChoices: [],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    // The features still render above the notice...
    expect(screen.getAllByText('name').length).toBeGreaterThan(0);
    // ...and the notice is shown because there are no actionable choices.
    expect(screen.getByText('noClassChoices')).toBeTruthy();
  });

  it('renders a feature-choice picker for class-origin pending choices', () => {
    const CLERIC_FEATURE_CHOICE_KEY = 'feature-choice:class:cleric:0' as ChoiceKey;
    mockContextValue.resolved = {
      spellcasting: null,
      features: [],
      pendingChoices: [
        {
          type: 'feature-choice',
          choiceKey: CLERIC_FEATURE_CHOICE_KEY,
          source: { origin: 'class', id: 'cleric', level: 1 },
          options: [
            { optionId: 'protector', featureId: 'cleric-divine-order-protector' },
            { optionId: 'thaumaturge', featureId: 'cleric-divine-order-thaumaturge' },
          ],
        },
      ],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
  });

  it('does NOT render feature-choice pickers from non-class origins (regression guard)', () => {
    const SPECIES_FEATURE_CHOICE_KEY = 'feature-choice:species:human:0' as ChoiceKey;
    mockContextValue.resolved = {
      spellcasting: null,
      features: [],
      pendingChoices: [
        {
          type: 'feature-choice',
          choiceKey: SPECIES_FEATURE_CHOICE_KEY,
          source: { origin: 'species', id: 'human' },
          options: [
            { optionId: 'a', featureId: 'human-foo' },
            { optionId: 'b', featureId: 'human-bar' },
          ],
        },
      ],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('dispatches makeChoice with the optionId when a feature-choice radio is clicked', () => {
    const CLERIC_FEATURE_CHOICE_KEY = 'feature-choice:class:cleric:0' as ChoiceKey;
    mockContextValue.resolved = {
      spellcasting: null,
      features: [],
      pendingChoices: [
        {
          type: 'feature-choice',
          choiceKey: CLERIC_FEATURE_CHOICE_KEY,
          source: { origin: 'class', id: 'cleric', level: 1 },
          options: [
            { optionId: 'protector', featureId: 'cleric-divine-order-protector' },
            { optionId: 'thaumaturge', featureId: 'cleric-divine-order-thaumaturge' },
          ],
        },
      ],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    const protectorRadio = document.getElementById(
      `choice-feature-${CLERIC_FEATURE_CHOICE_KEY}-protector`
    ) as HTMLInputElement;
    expect(protectorRadio).toBeTruthy();
    fireEvent.click(protectorRadio);

    expect(mockMakeChoice).toHaveBeenCalledWith(CLERIC_FEATURE_CHOICE_KEY, {
      type: 'feature-choice',
      optionId: 'protector',
    });
  });

  it('renders a feature-choice picker for subclass-origin pending choices (Circle of the Land terrain)', () => {
    const TERRAIN_CHOICE_KEY = 'feature-choice:subclass:circleland:0' as ChoiceKey;
    mockContextValue.resolved = {
      spellcasting: null,
      features: [],
      pendingChoices: [
        {
          type: 'feature-choice',
          choiceKey: TERRAIN_CHOICE_KEY,
          source: { origin: 'subclass', id: 'circleland', classId: 'druid', level: 3 },
          options: [
            { optionId: 'arid', featureId: 'circleland-land-arid' },
            { optionId: 'polar', featureId: 'circleland-land-polar' },
            { optionId: 'temperate', featureId: 'circleland-land-temperate' },
            { optionId: 'tropical', featureId: 'circleland-land-tropical' },
          ],
        },
      ],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    // All 4 terrain options should render as radio inputs
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(4);
  });

  it('dispatches makeChoice with terrain optionId when a terrain radio is clicked', () => {
    const TERRAIN_CHOICE_KEY = 'feature-choice:subclass:circleland:0' as ChoiceKey;
    mockContextValue.resolved = {
      spellcasting: null,
      features: [],
      pendingChoices: [
        {
          type: 'feature-choice',
          choiceKey: TERRAIN_CHOICE_KEY,
          source: { origin: 'subclass', id: 'circleland', classId: 'druid', level: 3 },
          options: [
            { optionId: 'arid', featureId: 'circleland-land-arid' },
            { optionId: 'polar', featureId: 'circleland-land-polar' },
            { optionId: 'temperate', featureId: 'circleland-land-temperate' },
            { optionId: 'tropical', featureId: 'circleland-land-tropical' },
          ],
        },
      ],
    } as Partial<ResolvedCharacter>;

    render(<ClassStep />);

    const aridRadio = document.getElementById(`choice-feature-${TERRAIN_CHOICE_KEY}-arid`) as HTMLInputElement;
    expect(aridRadio).toBeTruthy();
    fireEvent.click(aridRadio);

    expect(mockMakeChoice).toHaveBeenCalledWith(TERRAIN_CHOICE_KEY, {
      type: 'feature-choice',
      optionId: 'arid',
    });
  });
});
