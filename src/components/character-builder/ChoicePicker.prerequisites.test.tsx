// Uses the real translations, to check the text a blocked feat shows.
import '@/lib/i18n';
import { ChoicePicker } from '@/components/character-builder/ChoicePicker';
import type { UnmetFeatPrerequisites } from '@/lib/sources/feat-prerequisites';
import type { ChoiceDecision, ChoiceKey } from '@/types/choices';
import type { PendingChoice } from '@/types/resolved';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const choice: Extract<PendingChoice, { type: 'feat-choice' }> = {
  type: 'feat-choice',
  choiceKey: 'feat-choice:class:fighter:0' as ChoiceKey,
  source: { origin: 'class', id: 'fighter', level: 4 },
  from: null,
  category: 'general',
};
const unmet: UnmetFeatPrerequisites = new Map([
  ['athlete', [{ type: 'ability-minimum', anyOf: ['str', 'dex'], minimum: 13 }]],
  ['ritual-caster', [{ type: 'ability-minimum', anyOf: ['int', 'wis', 'cha'], minimum: 13 }]],
  ['heavy-armor-master', [{ type: 'armor-training', armor: 'heavy' }]],
  ['shield-master', [{ type: 'armor-training', armor: 'shields' }]],
  ['spell-sniper', [{ type: 'spellcasting' }]],
]);
const radio = (featId: string) =>
  document.getElementById(`choice-feat-${choice.choiceKey}-${featId}`) as HTMLInputElement;
const renderPicker = (currentDecision?: ChoiceDecision) =>
  render(
    <ChoicePicker
      choice={choice}
      currentDecision={currentDecision}
      onDecide={vi.fn()}
      onClear={vi.fn()}
      unmetPrerequisites={unmet}
    />
  );

describe('ChoicePicker feat prerequisites', () => {
  it('blocks feats the character does not qualify for and says what they require', () => {
    renderPicker();
    expect(radio('spell-sniper')).toBeDisabled();
    expect(radio('durable')).not.toBeDisabled();
    for (const text of [
      'Requires Strength or Dexterity 13+',
      'Requires Intelligence, Wisdom, or Charisma 13+',
      'Requires Heavy armor training',
      'Requires Shield training',
      'Requires Spellcasting or Pact Magic',
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it('keeps a feat already taken selected when its requirement is no longer met', () => {
    renderPicker({ type: 'feat-choice', featId: 'athlete' });
    expect(radio('athlete').checked).toBe(true);
    expect(radio('athlete')).not.toBeDisabled();
  });
});
