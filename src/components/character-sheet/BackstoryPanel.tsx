import { SectionHeader } from '@/components/character-sheet/SectionHeader';
import type { Character } from '@/types/database';
import { useTranslation } from 'react-i18next';

export function BackstoryPanel({
  character,
  onEditBackstory,
  onEditAppearance,
}: {
  character: Character;
  onEditBackstory: () => void;
  onEditAppearance: () => void;
}) {
  const { t: tc } = useTranslation('common');

  return (
    <>
      <div className="sheet-panel">
        <SectionHeader title={tc('characterSheet.sections.backstory')} onEdit={onEditBackstory} />
        {character.backstory ? (
          <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap">{character.backstory}</p>
        ) : (
          <p className="text-sm text-muted-foreground italic">{tc('characterSheet.emptyState.backstory')}</p>
        )}
      </div>

      <div className="sheet-panel mt-6">
        <SectionHeader title={tc('characterSheet.sections.appearance')} onEdit={onEditAppearance} />
        {character.appearance ? (
          <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap">{character.appearance}</p>
        ) : (
          <p className="text-sm text-muted-foreground italic">{tc('characterSheet.emptyState.appearance')}</p>
        )}
      </div>
    </>
  );
}
