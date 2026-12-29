/**
 * Compile-time guard for the typed-key augmentation in `./i18next.d.ts`.
 *
 * If a TypeScript, i18next or react-i18next upgrade widened `t()` keys to `string`, the app
 * would still typecheck and nothing would flag the loss. Here each `@ts-expect-error` would
 * become an unused directive, which fails `npm run typecheck`.
 *
 * Nothing imports this file and Vitest does not run it: `*.test-d.ts` matches no runtime test
 * pattern. It is checked only because `tsconfig.app.json` includes all of `src`.
 */
import type i18next from 'i18next';
import type { useTranslation } from 'react-i18next';
import type { SpeciesId } from '@/lib/dnd-helpers';

declare const t: ReturnType<typeof useTranslation<'common'>>['t'];
declare const tg: ReturnType<typeof useTranslation<'gamedata'>>['t'];
declare const i18nT: (typeof i18next)['t'];
declare const speciesId: SpeciesId;

// Known keys must typecheck. Without these, the expected errors below could come from `t`
// rejecting every call rather than from an unknown key.
t('buttons.save');
tg('species.dwarf');
tg(`species.${speciesId}`);
i18nT('common:errors.saveFailed');
i18nT('errors.saveFailed', { ns: 'common' });

// @ts-expect-error — not a key in common.json
t('missing.key');

// @ts-expect-error — not a key in gamedata.json
tg('species.notaspecies');

// @ts-expect-error — a gamedata key is not valid in the common namespace
t('species.dwarf');

// @ts-expect-error — not a key in common.json
i18nT('common:missing.key');
