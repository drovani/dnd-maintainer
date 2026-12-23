import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { buildCharacterJson, formatCharacterJson, stripJsonSuffix, useIsCharacterJsonView } from '@/lib/character-json';
import type { CharacterJsonInput } from '@/lib/character-json';
import type { BuildLevelRow } from '@/lib/build-reconstruction';
import type { Character } from '@/types/database';
import type { ResolvedCharacter } from '@/types/resolved';

const creationRow: BuildLevelRow = {
  sequence: 0,
  base_abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
  ability_method: 'standard-array',
  class_id: null,
  class_level: null,
  subclass_id: null,
  asi_allocation: null,
  feat_id: null,
  hp_roll: null,
  choices: null,
  deleted_at: null,
};

const fighterRow: BuildLevelRow = {
  sequence: 1,
  base_abilities: null,
  ability_method: null,
  class_id: 'fighter',
  class_level: 1,
  subclass_id: null,
  asi_allocation: null,
  feat_id: null,
  hp_roll: null,
  choices: { 'skill-choice:class:fighter:0': { type: 'skill-choice', skills: ['athletics'] } },
  deleted_at: null,
};

const row = (sequence: 0 | 1): BuildLevelRow => (sequence === 0 ? creationRow : fighterRow);

const input = (overrides: Partial<CharacterJsonInput> = {}): CharacterJsonInput => ({
  character: { id: 'c1', name: 'Ghesh', slug: 'ghesh-dcb2b3ee' } as unknown as Character,
  buildLevels: [row(1), row(0)],
  items: [{ item_id: 'longsword', quantity: 1, equipped: true }],
  resolved: { proficiencyBonus: 2 } as unknown as ResolvedCharacter,
  buildError: null,
  exportedAt: new Date('2026-12-10T08:00:00Z'),
  appVersion: '0.1.0',
  ...overrides,
});

describe('buildCharacterJson', () => {
  it('holds meta, the stored rows (build levels in sequence order, with choices), items and the resolved character', () => {
    const doc = buildCharacterJson(input());
    expect(doc.meta).toEqual({ exportedAt: '2026-12-10T08:00:00.000Z', appVersion: '0.1.0', buildError: null });
    expect(doc.stored.character).toMatchObject({ id: 'c1', name: 'Ghesh' });
    expect(doc.stored.buildLevels.map((r) => r.sequence)).toEqual([0, 1]);
    expect(doc.stored.buildLevels[1].choices).toEqual({
      'skill-choice:class:fighter:0': { type: 'skill-choice', skills: ['athletics'] },
    });
    expect(doc.stored.items).toEqual([{ item_id: 'longsword', quantity: 1, equipped: true }]);
    expect(doc.resolved).toEqual({ proficiencyBonus: 2 });
  });

  it('still includes the stored data when the build failed to resolve', () => {
    const doc = buildCharacterJson(input({ resolved: null, buildError: 'Unknown class "x"' }));
    expect(doc.resolved).toBeNull();
    expect(doc.meta.buildError).toBe('Unknown class "x"');
    expect(doc.stored.buildLevels).toHaveLength(2);
  });

  it('does not reorder the caller’s array', () => {
    const levels = [row(1), row(0)];
    buildCharacterJson(input({ buildLevels: levels }));
    expect(levels.map((r) => r.sequence)).toEqual([1, 0]);
  });
});

describe('formatCharacterJson', () => {
  it('is pretty-printed JSON that parses back to the document', () => {
    const text = formatCharacterJson(input());
    expect(text).toContain('\n  "meta": {');
    expect(JSON.parse(text)).toEqual(buildCharacterJson(input()));
  });
});

describe('stripJsonSuffix', () => {
  it.each([
    ['ghesh-dcb2b3ee.json', 'ghesh-dcb2b3ee'],
    ['ghesh-dcb2b3ee', null],
    ['.json', null],
    [undefined, null],
  ])('%s → %s', (slug, expected) => {
    expect(stripJsonSuffix(slug)).toBe(expected);
  });
});

describe('useIsCharacterJsonView', () => {
  it.each([
    ['/campaign/demo/character/ghesh-dcb2b3ee.json', true],
    ['/campaign/demo/character/ghesh-dcb2b3ee.json/', true],
    ['/campaign/demo/character/ghesh-dcb2b3ee', false],
    ['/campaign/demo/session/s1.json', false],
    ['/campaign/demo.json', false],
  ])('%s → %s', (path, expected) => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(MemoryRouter, { initialEntries: [path] }, children);
    const { result } = renderHook(() => useIsCharacterJsonView(), { wrapper });
    expect(result.current).toBe(expected);
  });
});
