import { RawIntlProvider } from 'react-intl';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { createIntl, TIDENES_ENDE } from '@navikt/ft-utils';

import { arbeidsgiverOpplysningerPerId } from '../../../testdata/arbeidgiverOpplysningerPerId';
import { refusjonsandelerForTreArbeidsgivere } from '../../../testdata/refusjonsandeler';
import type { RefusjonsAndelTilVisning } from './formValues';
import { RefusjonskravTabell } from './RefusjonskravTabell';

import messages from '../../../i18n/nb_NO.json';

const intl = createIntl(messages);
const rader: RefusjonsAndelTilVisning[] = refusjonsandelerForTreArbeidsgivere.map(andel => ({
  ...andel,
  arbeidsgiverTittel: arbeidsgiverOpplysningerPerId[andel.arbeidsgiverIdent].navn,
  refusjonsperioder: andel.refusjonsperioder.map(periode => ({
    ...periode,
    tom: periode.tom ?? TIDENES_ENDE,
    kilde: andel.kilde,
  })),
}));

describe('RefusjonskravTabell', () => {
  it('sorterer begge kolonner i begge retninger uten å endre innkommende rekkefølge', async () => {
    const innkommendeRader = rader.toReversed();
    renderTabell(innkommendeRader);
    const fraKolonne = screen.getByRole('columnheader', { name: 'Refusjon fra' });
    const arbeidsgiverKolonne = screen.getByRole('columnheader', { name: 'Arbeidsgiver' });

    expect(radnavn()).toEqual(['Brunostfabrikken AS', 'Ostehøvel Outlet AS', 'Nordlys Teknologi AS']);
    expect(fraKolonne).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(within(fraKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Nordlys Teknologi AS', 'Ostehøvel Outlet AS', 'Brunostfabrikken AS']);
    expect(fraKolonne).toHaveAttribute('aria-sort', 'descending');

    await userEvent.click(within(arbeidsgiverKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Brunostfabrikken AS', 'Nordlys Teknologi AS', 'Ostehøvel Outlet AS']);
    expect(arbeidsgiverKolonne).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(within(arbeidsgiverKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Ostehøvel Outlet AS', 'Nordlys Teknologi AS', 'Brunostfabrikken AS']);
    expect(arbeidsgiverKolonne).toHaveAttribute('aria-sort', 'descending');
    expect(innkommendeRader).toEqual(rader.toReversed());
  });

  it('beholder rekkefølgen ved like startdatoer og legger tomme perioder sist i begge retninger', async () => {
    renderTabell([
      { ...rader[2], refusjonsperioder: [] },
      rader[0],
      {
        ...rader[1],
        refusjonsperioder: [{ ...rader[1].refusjonsperioder[0], fom: '2025-01-01' }],
      },
    ]);

    const opprinneligRekkefølge = radnavn();
    expect(opprinneligRekkefølge.at(-1)).toBe('Nordlys Teknologi AS');
    await userEvent.click(screen.getByRole('button', { name: 'Refusjon fra' }));
    expect(radnavn()).toEqual(opprinneligRekkefølge);
    await userEvent.click(screen.getByRole('button', { name: 'Refusjon fra' }));
    expect(radnavn()).toEqual(opprinneligRekkefølge);
  });
});

const renderTabell = (raderTilVisning: RefusjonsAndelTilVisning[]) =>
  render(
    <RefusjonskravTabell
      rader={raderTilVisning}
      dokumenter={[]}
      åpneDokument={vi.fn()}
      renderRowContent={() => null}
      åpneRader={new Set()}
      onOpenChange={vi.fn()}
    />,
    { wrapper: ({ children }) => <RawIntlProvider value={intl}>{children}</RawIntlProvider> },
  );

const radnavn = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map(rad => within(rad).getAllByRole('cell')[0].textContent);
