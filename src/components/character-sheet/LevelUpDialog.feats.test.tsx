// Integration test against real source data: picking a feat at an ASI level surfaces the
// feat's own sub-choices in the dialog and gates Confirm on them.
import { LevelUpDialog } from '@/components/character-sheet/LevelUpDialog';
import type { FeatId } from '@/lib/dnd-helpers';
import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import type { ResolvedCharacter } from '@/types/resolved';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const ability = (total: number) => ({ base: total, bonuses: [], total, modifier: 0 });
const skill = (proficient: boolean) => ({ proficient, expertise: false, bonus: 0 });

const ABILITIES = {
  str: ability(12),
  dex: ability(14),
  con: ability(13),
  int: ability(12),
  wis: ability(8),
  cha: ability(16),
} as unknown as ResolvedCharacter['abilities'];

const SKILLS = {
  performance: skill(true),
  persuasion: skill(true),
  stealth: skill(false),
  athletics: skill(false),
} as unknown as ResolvedCharacter['skills'];

function checkbox(idFragment: string): Element {
  const el = Array.from(document.querySelectorAll('[role="checkbox"]')).find((b) =>
    (b.getAttribute('aria-labelledby') ?? b.id).includes(idFragment)
  );
  if (!el) throw new Error(`checkbox ${idFragment} not found`);
  return el;
}

function renderBardLevel4(
  onConfirm = vi.fn(),
  existingFeats?: ReadonlySet<FeatId>,
  ownedFeatureIds?: ReadonlySet<string>
) {
  render(
    <LevelUpDialog
      open
      onOpenChange={vi.fn()}
      onConfirm={onConfirm}
      hitDie={8}
      className="Bard"
      targetLevel={4}
      classId="bard"
      currentSubclassId={null}
      currentAbilities={ABILITIES}
      alreadyChosenStyles={[]}
      resolvedWeaponProficiencies={[]}
      resolvedSkills={SKILLS}
      allDecisions={{} as Readonly<Record<ChoiceKey, ChoiceDecision>>}
      existingFeats={existingFeats}
      ownedFeatureIds={ownedFeatureIds}
    />
  );
  // Fill the non-feat choices for this level (one cantrip, one 2nd-level spell)
  fireEvent.click(checkbox('spell-choice:class:bard:1-'));
  fireEvent.click(checkbox('spell-choice:class:bard:6-'));
  fireEvent.click(screen.getByText('characterSheet.levelUp.chooseFeat'));
  return onConfirm;
}

const confirmButton = () => screen.getByText('characterSheet.levelManagement.confirmLevelUp');

describe('LevelUpDialog feat sub-choices', () => {
  it('shows Skill Expert sub-choices and blocks Confirm until they are made', () => {
    const onConfirm = renderBardLevel4();
    fireEvent.click(document.getElementById('choice-feat-feat-choice:class:bard:0-skill-expert')!);

    expect(confirmButton()).toBeDisabled();

    fireEvent.click(checkbox('choice-ability-ability-choice:feat:skill-expert:0-cha'));
    fireEvent.click(checkbox('choice-skill-skill-choice:feat:skill-expert:0-stealth'));
    expect(confirmButton()).toBeDisabled();

    // The skill picked a moment ago is eligible for expertise in the same dialog
    fireEvent.click(checkbox('expertise-expertise-choice:feat:skill-expert:0-skill-stealth'));
    expect(confirmButton()).not.toBeDisabled();

    fireEvent.click(confirmButton());
    const decisions = onConfirm.mock.calls[0][1] as ReadonlyMap<ChoiceKey, ChoiceDecision>;
    expect(decisions.get('feat-choice:class:bard:0' as ChoiceKey)).toEqual({
      type: 'feat-choice',
      featId: 'skill-expert',
    });
    expect(decisions.get('ability-choice:feat:skill-expert:0' as ChoiceKey)).toEqual({
      type: 'ability-choice',
      abilities: ['cha'],
    });
    expect(decisions.has('skill-choice:feat:skill-expert:0' as ChoiceKey)).toBe(true);
    expect(decisions.has('expertise-choice:feat:skill-expert:0' as ChoiceKey)).toBe(true);
  });

  it("drops a previous feat's sub-choices when the feat is changed", () => {
    const onConfirm = renderBardLevel4();
    fireEvent.click(document.getElementById('choice-feat-feat-choice:class:bard:0-skill-expert')!);
    fireEvent.click(checkbox('choice-ability-ability-choice:feat:skill-expert:0-cha'));

    fireEvent.click(document.getElementById('choice-feat-feat-choice:class:bard:0-actor')!);
    fireEvent.click(checkbox('choice-ability-ability-choice:feat:actor:0-cha'));
    expect(confirmButton()).not.toBeDisabled();

    fireEvent.click(confirmButton());
    const decisions = onConfirm.mock.calls[0][1] as ReadonlyMap<ChoiceKey, ChoiceDecision>;
    expect(decisions.has('ability-choice:feat:skill-expert:0' as ChoiceKey)).toBe(false);
    expect(decisions.has('ability-choice:feat:actor:0' as ChoiceKey)).toBe(true);
  });

  it('a second copy of a repeatable feat gets its own choice keys', () => {
    const onConfirm = renderBardLevel4(vi.fn(), new Set<FeatId>(['elemental-adept']));
    fireEvent.click(document.getElementById('choice-feat-feat-choice:class:bard:0-elemental-adept')!);
    expect(confirmButton()).toBeDisabled();

    fireEvent.click(checkbox('choice-ability-ability-choice:feat:elemental-adept@bard-0:0-cha'));
    fireEvent.click(document.getElementById('choice-feature-feature-choice:feat:elemental-adept@bard-0:0-cold')!);
    expect(confirmButton()).not.toBeDisabled();

    fireEvent.click(confirmButton());
    const decisions = onConfirm.mock.calls[0][1] as ReadonlyMap<ChoiceKey, ChoiceDecision>;
    expect(decisions.get('feature-choice:feat:elemental-adept@bard-0:0' as ChoiceKey)).toEqual({
      type: 'feature-choice',
      optionId: 'cold',
    });
    expect(decisions.has('feature-choice:feat:elemental-adept:0' as ChoiceKey)).toBe(false);
  });

  it('drops expertise in a skill that is no longer picked, so Confirm waits for a new expertise pick', () => {
    const onConfirm = renderBardLevel4();
    fireEvent.click(document.getElementById('choice-feat-feat-choice:class:bard:0-skill-expert')!);
    fireEvent.click(checkbox('choice-ability-ability-choice:feat:skill-expert:0-cha'));
    fireEvent.click(checkbox('choice-skill-skill-choice:feat:skill-expert:0-stealth'));
    fireEvent.click(checkbox('expertise-expertise-choice:feat:skill-expert:0-skill-stealth'));
    expect(confirmButton()).not.toBeDisabled();

    // Swap the proficiency to Athletics: expertise in Stealth no longer applies
    fireEvent.click(checkbox('choice-skill-skill-choice:feat:skill-expert:0-stealth'));
    fireEvent.click(checkbox('choice-skill-skill-choice:feat:skill-expert:0-athletics'));
    expect(confirmButton()).toBeDisabled();

    fireEvent.click(checkbox('expertise-expertise-choice:feat:skill-expert:0-skill-athletics'));
    expect(confirmButton()).not.toBeDisabled();

    fireEvent.click(confirmButton());
    const decisions = onConfirm.mock.calls[0][1] as ReadonlyMap<ChoiceKey, ChoiceDecision>;
    expect(decisions.get('expertise-choice:feat:skill-expert:0' as ChoiceKey)).toEqual({
      type: 'expertise-choice',
      skills: ['athletics'],
      tools: [],
    });
  });

  it("blocks a feat's option the character already has", () => {
    renderBardLevel4(vi.fn(), new Set<FeatId>(['elemental-adept']), new Set(['feat-elemental-adept-cold']));
    fireEvent.click(document.getElementById('choice-feat-feat-choice:class:bard:0-elemental-adept')!);
    expect(document.getElementById('choice-feature-feature-choice:feat:elemental-adept@bard-0:0-cold')).toBeDisabled();
    expect(
      document.getElementById('choice-feature-feature-choice:feat:elemental-adept@bard-0:0-fire')
    ).not.toBeDisabled();
  });

  it('a non-repeatable feat the character already has cannot be picked again', () => {
    renderBardLevel4(vi.fn(), new Set<FeatId>(['durable', 'elemental-adept']));
    expect(document.getElementById('choice-feat-feat-choice:class:bard:0-durable')).toBeDisabled();
    expect(document.getElementById('choice-feat-feat-choice:class:bard:0-elemental-adept')).not.toBeDisabled();
    expect(document.getElementById('choice-feat-feat-choice:class:bard:0-actor')).not.toBeDisabled();
  });

  it('Weapon Master asks for +1 Str/Dex and a weapon not already mastered', () => {
    const onConfirm = vi.fn();
    const mastered = 'weapon-mastery-choice:class:fighter:0' as ChoiceKey;
    const own = 'weapon-mastery-choice:class:fighter:1' as ChoiceKey;
    const fromFeat = 'weapon-mastery-choice:feat:weapon-master:0' as ChoiceKey;
    render(
      <LevelUpDialog
        open
        onOpenChange={vi.fn()}
        onConfirm={onConfirm}
        hitDie={10}
        className="Fighter"
        targetLevel={4}
        classId="fighter"
        currentSubclassId={null}
        currentAbilities={ABILITIES}
        alreadyChosenStyles={[]}
        resolvedWeaponProficiencies={[{ value: 'simple' }, { value: 'martial' }]}
        resolvedSkills={SKILLS}
        allDecisions={{ [mastered]: { type: 'weapon-mastery-choice' as const, weaponIds: ['longsword'] } }}
      />
    );
    fireEvent.click(screen.getByText('characterSheet.levelUp.chooseFeat'));
    fireEvent.click(document.getElementById('choice-feat-feat-choice:class:fighter:0-weapon-master')!);
    fireEvent.click(checkbox('choice-ability-ability-choice:feat:weapon-master:0-str'));

    // Longsword was mastered at level 1
    expect(checkbox(`choice-mastery-${own}-longsword`)).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(checkbox(`choice-mastery-${own}-greatsword`));
    expect(confirmButton()).toBeDisabled();
    // Greatsword was just picked for the Fighter's own level 4 mastery
    expect(checkbox(`choice-mastery-${fromFeat}-greatsword`)).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(checkbox(`choice-mastery-${fromFeat}-mace`));

    fireEvent.click(confirmButton());
    const decisions = onConfirm.mock.calls[0][1] as ReadonlyMap<ChoiceKey, ChoiceDecision>;
    expect(decisions.get(own)).toEqual({ type: 'weapon-mastery-choice', weaponIds: ['greatsword'] });
    expect(decisions.get(fromFeat)).toEqual({ type: 'weapon-mastery-choice', weaponIds: ['mace'] });
  });
});
