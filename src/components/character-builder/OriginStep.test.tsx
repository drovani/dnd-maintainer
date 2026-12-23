import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OriginStep } from '@/components/character-builder/OriginStep';
import type { Character } from '@/types/database';
import type { GrantBundle } from '@/types/sources';
import { createChoiceKey, type ChoiceKey } from '@/types/choices';
import type { ResolvedCharacter } from '@/types/resolved';
import { magicInitiateSpellChoices } from '@/lib/sources/magic-initiate';

// ---------------------------------------------------------------------------
// react-i18next mock
// ---------------------------------------------------------------------------

vi.mock('react-i18next', () => ({
  useTranslation: (ns?: string) => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const segments = key.split('.');
      const base = segments[segments.length - 1];
      if (opts && 'defaultValue' in opts && typeof opts.defaultValue === 'string') return opts.defaultValue;
      if (opts && 'background' in opts) return `${base}:${String(opts.background)}`;
      if (opts && 'count' in opts) return `${base}:${String(opts.count)}`;
      if (opts && 'ability' in opts) return `${base}:${String(opts.ability)}`;
      return base;
    },
    i18n: { language: 'en' },
    ns,
  }),
}));

// ---------------------------------------------------------------------------
// react-router-dom mock
// ---------------------------------------------------------------------------

vi.mock('react-router-dom', () => ({
  useParams: () => ({ campaignSlug: 'test-campaign' }),
}));

// ---------------------------------------------------------------------------
// useGameData mock — returns full lists by default
// ---------------------------------------------------------------------------

import { SPECIES_SOURCES } from '@/lib/sources/species';
import { CLASS_SOURCES } from '@/lib/sources/classes';
import { BACKGROUND_SOURCES } from '@/lib/sources/backgrounds';
import { FEAT_SOURCES } from '@/lib/sources/feats';
import { SUBCLASS_SOURCES } from '@/lib/sources/subclasses';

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
// Mock useCharacterContext
// ---------------------------------------------------------------------------

const mockUpdateCharacter = vi.fn();
const mockMakeChoice = vi.fn();
const mockClearChoice = vi.fn();

let mockCharacter: Character;
let mockBundles: readonly GrantBundle[];
let mockBuildChoices: Record<string, unknown>;
let mockResolved: Partial<ResolvedCharacter> | null;

vi.mock('@/hooks/useCharacterContext', () => ({
  useCharacterContext: () => ({
    character: mockCharacter,
    bundles: mockBundles,
    build: { choices: mockBuildChoices },
    resolved: mockResolved,
    updateCharacter: mockUpdateCharacter,
    makeChoice: mockMakeChoice,
    clearChoice: mockClearChoice,
  }),
}));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function buildSeedCharacter(overrides?: Partial<Character>): Character {
  return {
    id: '',
    slug: '',
    previous_slugs: [],
    campaign_id: 'c1',
    name: 'Test',
    player_name: null,
    character_type: 'pc',
    species: 'human',
    class: 'fighter',
    subclass: null,
    level: 1,
    background: null,
    alignment: 'lg',
    gender: null,
    size: null,
    age: null,
    height: null,
    weight: null,
    eye_color: null,
    hair_color: null,
    skin_color: null,
    hit_points_max: null,
    armor_class: null,
    speed: null,
    proficiency_bonus: null,
    personality_traits: null,
    ideals: null,
    bonds: null,
    flaws: null,
    appearance: null,
    backstory: null,
    notes: null,
    portrait_url: null,
    is_active: true,
    status: 'draft',
    created_at: '',
    updated_at: '',
    weapon_masteries: null,
    heroic_inspiration: false,
    exhaustion_level: 0 as const,
    conditions: [],
    hit_dice_used: null,
    spell_slots_used: null,
    rest_choices: {},
    ...overrides,
  };
}

const ACOLYTE_SOURCE = { origin: 'background' as const, id: 'acolyte' as const };

function makeAcolyteAsiBundle(): GrantBundle {
  return {
    source: ACOLYTE_SOURCE,
    grants: [
      {
        type: 'asi',
        key: 'asi:background:acolyte:0' as ChoiceKey,
        points: 3,
        from: ['int', 'wis', 'cha'],
      },
    ],
  };
}

function makeAcolyteFeatBundle(): GrantBundle {
  return {
    source: ACOLYTE_SOURCE,
    grants: [
      {
        type: 'feat',
        featId: 'alert',
      },
    ],
  };
}

function makeAcolyteToolChoiceBundle(): GrantBundle {
  return {
    source: ACOLYTE_SOURCE,
    grants: [
      {
        type: 'proficiency-choice',
        category: 'tool',
        key: 'tool-choice:background:acolyte:0' as ChoiceKey,
        count: 1,
        from: ['calligrapherstools', 'painterstools'],
      },
    ],
  };
}

function makeAcolyteLanguageChoiceBundle(): GrantBundle {
  return {
    source: ACOLYTE_SOURCE,
    grants: [
      {
        type: 'proficiency-choice',
        category: 'language',
        key: 'language-choice:background:acolyte:0' as ChoiceKey,
        count: 1,
        from: null,
      },
    ],
  };
}

function magicInitiateBundle(): GrantBundle {
  const magicInitiate = FEAT_SOURCES.find((f) => f.id === 'magic-initiate')!;
  return { source: { origin: 'feat', id: 'magic-initiate' }, grants: magicInitiate.grants };
}

function makeDefaultResolved(): Partial<ResolvedCharacter> {
  return {
    abilities: {
      str: { total: 10, base: 10, bonuses: [] },
      dex: { total: 10, base: 10, bonuses: [] },
      con: { total: 10, base: 10, bonuses: [] },
      int: { total: 10, base: 10, bonuses: [] },
      wis: { total: 10, base: 10, bonuses: [] },
      cha: { total: 10, base: 10, bonuses: [] },
    } as unknown as ResolvedCharacter['abilities'],
  };
}

function resetContext() {
  mockCharacter = buildSeedCharacter();
  mockBundles = [];
  mockBuildChoices = {};
  mockResolved = makeDefaultResolved();
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('OriginStep', () => {
  beforeEach(() => {
    resetContext();
    vi.clearAllMocks();
  });

  it('does not render a background selector (moved to BasicsStep)', () => {
    render(<OriginStep />);

    expect(screen.queryByText('chooseBackground')).toBeNull();
  });

  it('shows selectBackgroundInBasics hint when no background is selected', () => {
    render(<OriginStep />);

    expect(screen.getByText('selectBackgroundInBasics')).toBeTruthy();
  });

  it('does not render the ASI mode selector (moved to AbilitiesStep)', () => {
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    mockBundles = [makeAcolyteAsiBundle()];

    render(<OriginStep />);

    const radios = screen.queryAllByRole('radio') as HTMLInputElement[];
    const modeRadios = radios.filter((r) => r.name === 'asi-mode');
    expect(modeRadios).toHaveLength(0);
  });

  it('shows the Origin Feat badge when background grants a feat', () => {
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    mockBundles = [makeAcolyteAsiBundle(), makeAcolyteFeatBundle()];

    render(<OriginStep />);

    expect(screen.getByText('originFeatTitle')).toBeTruthy();
    // The feat name: t('feats.alert.name', { defaultValue: 'alert' }) → 'alert' via mock (defaultValue wins)
    expect(screen.getByText('alert')).toBeTruthy();
  });

  it('does not show Origin Feat section when background grants no feat', () => {
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    mockBundles = [makeAcolyteAsiBundle()]; // no feat grant

    render(<OriginStep />);

    expect(screen.queryByText('originFeatTitle')).toBeNull();
  });

  it('does not render a tool-choice picker (tool picks are owned by the Proficiencies step)', () => {
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    mockBundles = [makeAcolyteAsiBundle(), makeAcolyteToolChoiceBundle()];

    render(<OriginStep />);

    // Tool proficiency choices were duplicated on both Origin and Proficiencies; they now live
    // only in the Proficiencies (Details) step.
    expect(screen.queryByText('toolProficiencyTitle')).toBeNull();
  });

  it('does not render a language-choice picker (language picks are unified in DetailsStep)', () => {
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    mockBundles = [makeAcolyteAsiBundle(), makeAcolyteLanguageChoiceBundle()];

    render(<OriginStep />);

    expect(screen.queryByText('languageTitle')).toBeNull();
  });

  it('shows only the missing-background hint when no background is selected', () => {
    render(<OriginStep />);

    expect(screen.getByText('selectBackgroundInBasics')).toBeTruthy();
    expect(screen.queryByText('originFeatTitle')).toBeNull();
    expect(screen.queryByText('toolProficiencyTitle')).toBeNull();
    expect(screen.queryByText('languageTitle')).toBeNull();
  });

  // ---------------------------------------------------------------------------
  // Lineage picker (moved here from BasicsStep)
  // ---------------------------------------------------------------------------

  it('shows lineage picker when species has lineages and bundles have caught up', () => {
    mockCharacter = buildSeedCharacter({ species: 'elf' });
    mockBundles = [
      {
        source: { origin: 'species', id: 'elf' },
        grants: [
          {
            type: 'lineage-choice',
            key: 'lineage-choice:species:elf:0' as ChoiceKey,
            speciesId: 'elf',
            from: ['drow', 'high-elf', 'wood-elf'],
          },
        ],
      },
    ] as readonly GrantBundle[];

    render(<OriginStep />);

    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    const lineageRadios = radios.filter((r) => r.name?.startsWith('choice-lineage'));
    expect(lineageRadios.length).toBeGreaterThan(0);
  });

  it('shows loading hint when species has lineages but bundles have not caught up', () => {
    mockCharacter = buildSeedCharacter({ species: 'elf' });
    mockBundles = [];

    render(<OriginStep />);

    expect(screen.getByText('loadingLineage')).toBeTruthy();
  });

  it('hides lineage picker for a species without lineages (e.g. dwarf)', () => {
    mockCharacter = buildSeedCharacter({ species: 'dwarf' });
    mockBundles = [
      {
        source: { origin: 'species', id: 'dwarf' },
        grants: [],
      },
    ] as readonly GrantBundle[];

    render(<OriginStep />);

    expect(screen.queryByText('loadingLineage')).toBeNull();
  });

  // ---------------------------------------------------------------------------
  // Part 2: feat-origin feature-choice picker
  // ---------------------------------------------------------------------------

  it('renders a ChoicePicker with radios for an origin feat feature-choice', () => {
    // Magic Initiate (e.g. from a Human's Versatile pick): its spell-list choice is offered
    mockBundles = [magicInitiateBundle()];

    render(<OriginStep />);

    // ChoicePicker renders radio inputs for each option (name = choice-feature-<key>):
    // three spell lists plus the INT/WIS/CHA spellcasting ability
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    const featureRadios = radios.filter((r) => r.name?.startsWith('choice-feature-'));
    expect(featureRadios.length).toBe(6);
    const abilityKey = createChoiceKey('feature-choice', 'feat', 'magic-initiate', 1);
    expect(featureRadios.filter((r) => r.name === `choice-feature-${abilityKey}`)).toHaveLength(3);
  });

  it('renders the Magic Initiate spellcasting-ability choice a background grants (Acolyte)', () => {
    const acolyte = BACKGROUND_SOURCES.find((b) => b.id === 'acolyte')!;
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    mockBundles = [{ source: { origin: 'background', id: 'acolyte' }, grants: acolyte.grants }];

    render(<OriginStep />);

    const abilityKey = createChoiceKey('feature-choice', 'background', 'acolyte', 0);
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios.filter((r) => r.name === `choice-feature-${abilityKey}`)).toHaveLength(3);
  });

  it('fires makeChoice with the correct choiceKey and decision when a feature radio is changed', () => {
    const magicInitiateChoiceKey = createChoiceKey('feature-choice', 'feat', 'magic-initiate', 0);
    mockBundles = [magicInitiateBundle()];

    render(<OriginStep />);

    // Click the cleric radio — identified by its label text (mock returns the last key segment)
    // t('features.feat-magic-initiate-cleric.name', { defaultValue: 'feat-magic-initiate-cleric' }) → 'feat-magic-initiate-cleric'
    const clericRadio = screen.getByRole('radio', {
      name: /feat-magic-initiate-cleric/i,
    }) as HTMLInputElement;
    fireEvent.click(clericRadio);

    expect(mockMakeChoice).toHaveBeenCalledWith(magicInitiateChoiceKey, {
      type: 'feature-choice',
      optionId: 'cleric',
    });
  });

  it('keeps the spell-list picker after a list is chosen, so it can be changed', () => {
    const key = createChoiceKey('feature-choice', 'feat', 'magic-initiate', 0);
    mockBundles = [magicInitiateBundle()];
    mockBuildChoices = { [key]: { type: 'feature-choice', optionId: 'druid' } };

    render(<OriginStep />);

    expect((document.getElementById(`choice-feature-${key}-druid`) as HTMLInputElement).checked).toBe(true);
    expect(document.getElementById(`choice-feature-${key}-wizard`)).not.toBeDisabled();
  });

  it('blocks the Magic Initiate list the background already grants', () => {
    const key = createChoiceKey('feature-choice', 'feat', 'magic-initiate', 0);
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    mockBundles = [
      {
        source: { origin: 'background', id: 'acolyte' as const },
        grants: [{ type: 'feature' as const, feature: { id: 'feat-magic-initiate-cleric' } }],
      },
      magicInitiateBundle(),
    ] as readonly GrantBundle[];

    render(<OriginStep />);

    expect(document.getElementById(`choice-feature-${key}-cleric`)).toBeDisabled();
    expect(document.getElementById(`choice-feature-${key}-druid`)).not.toBeDisabled();
  });

  it("shows a non-origin feat's option picker too, so no feat's choice is left without a picker", () => {
    const elementalAdept = FEAT_SOURCES.find((f) => f.id === 'elemental-adept')!;
    mockBundles = [{ source: { origin: 'feat', id: 'elemental-adept' }, grants: elementalAdept.grants }];

    render(<OriginStep />);

    const radios = screen.queryAllByRole('radio') as HTMLInputElement[];
    expect(radios.filter((r) => r.name?.startsWith('choice-feature-')).length).toBeGreaterThan(0);
  });

  it('does not render a feat-origin feature-choice picker when no such pending choice exists', () => {
    mockResolved = {
      ...makeDefaultResolved(),
      pendingChoices: [],
    };

    render(<OriginStep />);

    const radios = screen.queryAllByRole('radio') as HTMLInputElement[];
    const featureRadios = radios.filter((r) => r.name?.startsWith('choice-feature-'));
    expect(featureRadios).toHaveLength(0);
  });

  // ---------------------------------------------------------------------------
  // Part 4: badge shows for a direct feat-magic-initiate-* feature grant (acolyte)
  // ---------------------------------------------------------------------------

  it('shows the Origin Feat badge for a direct feat-magic-initiate-cleric feature grant (acolyte style)', () => {
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    // Acolyte grants feat-magic-initiate-cleric as a direct feature, not a feat grant (post-#177)
    mockBundles = [
      {
        source: { origin: 'background', id: 'acolyte' as const },
        grants: [
          {
            type: 'feature' as const,
            feature: { id: 'feat-magic-initiate-cleric' },
          },
        ],
      },
    ] as readonly GrantBundle[];

    render(<OriginStep />);

    // originFeatTitle label renders
    expect(screen.getByText('originFeatTitle')).toBeTruthy();
    // t('features.feat-magic-initiate-cleric.name', { defaultValue: 'feat-magic-initiate-cleric' })
    // Mock: defaultValue wins → 'feat-magic-initiate-cleric'
    expect(screen.getByText('feat-magic-initiate-cleric')).toBeTruthy();
  });

  it("renders the background's Magic Initiate spell picks and records a pick", () => {
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    mockBundles = [
      {
        source: { origin: 'background', id: 'acolyte' as const },
        grants: [
          { type: 'feature' as const, feature: { id: 'feat-magic-initiate-cleric' } },
          ...magicInitiateSpellChoices('background', 'acolyte', 'cleric', 0),
        ],
      },
    ] as readonly GrantBundle[];

    render(<OriginStep />);

    const cantripKey = createChoiceKey('spell-choice', 'background', 'acolyte', 0);
    const levelOneKey = createChoiceKey('spell-choice', 'background', 'acolyte', 1);
    expect(document.getElementById(`choice-spell-${levelOneKey}-bless`)).toBeTruthy();
    // Cleric cantrips only: a Wizard cantrip is not offered
    expect(document.getElementById(`choice-spell-${cantripKey}-fire-bolt`)).toBeNull();

    fireEvent.click(document.getElementById(`choice-spell-${cantripKey}-guidance`)!);
    expect(mockMakeChoice).toHaveBeenCalledWith(cantripKey, { type: 'spell-choice', spellIds: ['guidance'] });
  });

  it('does not show Origin Feat section when background has neither feat nor direct feature grant', () => {
    mockCharacter = buildSeedCharacter({ background: 'acolyte' });
    mockBundles = [
      {
        source: { origin: 'background', id: 'acolyte' as const },
        grants: [],
      },
    ] as readonly GrantBundle[];

    render(<OriginStep />);

    expect(screen.queryByText('originFeatTitle')).toBeNull();
  });

  // ---------------------------------------------------------------------------
  // Part 5: species-origin feat-choice picker (Human Versatile)
  // ---------------------------------------------------------------------------

  it('renders a feat-choice picker (radios) when a species-origin feat-choice is pending', () => {
    mockResolved = {
      ...makeDefaultResolved(),
      pendingChoices: [
        {
          type: 'feat-choice' as const,
          choiceKey: 'feat-choice:species:human:0' as ChoiceKey,
          source: { origin: 'species', id: 'human' } as const,
          from: null,
          category: 'origin' as const,
        },
      ],
    };
    // Provide species bundles so FEAT_SOURCES are visible for rendering
    mockBundles = [
      {
        source: { origin: 'species', id: 'human' as const },
        grants: [
          {
            type: 'feat-choice' as const,
            key: 'feat-choice:species:human:0' as ChoiceKey,
            from: ['alert', 'lucky', 'skilled'] as unknown as readonly import('@/lib/dnd-helpers').FeatId[],
            category: 'origin' as const,
          },
        ],
      },
    ] as readonly GrantBundle[];

    render(<OriginStep />);

    // ChoicePicker renders radio inputs for each feat (name = choice-feat-<key>)
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    const featRadios = radios.filter((r) => r.name?.startsWith('choice-feat-'));
    expect(featRadios.length).toBeGreaterThan(0);
  });

  it('shows the source label and locks out a feat the background already granted', () => {
    // Human origin feat-choice (Savage Attacker is in the pool) + Soldier background that
    // already grants Savage Attacker → that radio must be disabled, and a "from <species>"
    // source label must render above the picker.
    mockBundles = [
      {
        source: { origin: 'species', id: 'human' as const },
        grants: [
          {
            type: 'feat-choice' as const,
            key: 'feat-choice:species:human:0' as ChoiceKey,
            from: ['alert', 'savage-attacker'] as unknown as readonly import('@/lib/dnd-helpers').FeatId[],
            category: 'origin' as const,
          },
        ],
      },
      {
        source: { origin: 'background', id: 'soldier' as const },
        grants: [{ type: 'feat' as const, featId: 'savage-attacker' as import('@/lib/dnd-helpers').FeatId }],
      },
      // collectBundles expands the background's feat into its own bundle
      {
        source: { origin: 'feat', id: 'savage-attacker' as import('@/lib/dnd-helpers').FeatId },
        grants: [{ type: 'feature' as const, feature: { id: 'feat-savage-attacker' } }],
      },
    ] as readonly GrantBundle[];

    render(<OriginStep />);

    const featRadios = (screen.getAllByRole('radio') as HTMLInputElement[]).filter((r) =>
      r.name?.startsWith('choice-feat-')
    );
    // Pool order ['alert', 'savage-attacker'] → alert enabled, savage-attacker disabled.
    expect(featRadios).toHaveLength(2);
    expect(featRadios[0].disabled).toBe(false);
    expect(featRadios[1].disabled).toBe(true);
    // Source attribution label is rendered (interpolated "from {{source}}").
    expect(screen.getByText('fromSource')).toBeInTheDocument();
  });

  it('does not render a species-origin feat-choice picker when no such pending choice exists', () => {
    mockResolved = {
      ...makeDefaultResolved(),
      pendingChoices: [],
    };

    render(<OriginStep />);

    const radios = screen.queryAllByRole('radio') as HTMLInputElement[];
    const featRadios = radios.filter((r) => r.name?.startsWith('choice-feat-'));
    expect(featRadios).toHaveLength(0);
  });

  it('fires makeChoice with the correct choiceKey and feat-choice decision when a feat radio is changed', () => {
    const featChoiceKey = createChoiceKey('feat-choice', 'species', 'human', 0);
    // The picker is now sourced from grant bundles (so it persists after selection), not from
    // resolved.pendingChoices — provide the species feat-choice grant in the bundles.
    mockBundles = [
      {
        source: { origin: 'species', id: 'human' as const },
        grants: [
          {
            type: 'feat-choice' as const,
            key: featChoiceKey,
            from: ['alert'] as unknown as readonly import('@/lib/dnd-helpers').FeatId[],
            category: 'origin' as const,
          },
        ],
      },
    ] as readonly GrantBundle[];

    render(<OriginStep />);

    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    const featRadio = radios.find((r) => r.name?.startsWith('choice-feat-'));
    expect(featRadio).toBeDefined();
    fireEvent.click(featRadio!);

    expect(mockMakeChoice).toHaveBeenCalledWith(featChoiceKey, {
      type: 'feat-choice',
      featId: 'alert',
    });
  });
});
