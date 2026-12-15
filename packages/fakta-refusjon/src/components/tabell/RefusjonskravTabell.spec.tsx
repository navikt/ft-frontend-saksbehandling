import { RawIntlProvider } from 'react-intl';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { createIntl } from '@navikt/ft-utils';

import type { RefusjonsandelDto } from '../../types/dataTypes';
import { RefusjonskravTabell } from './RefusjonskravTabell';

import messages from '../../../i18n/nb_NO.json';

const intl = createIntl(messages);

describe('RefusjonskravTabell', () => {
  it('sorterer først kronologisk uten valgt kolonne og lar brukeren sortere begge kolonner', async () => {
    const innkommendeRader = [
      lagRad('Bravo AS', '2025-03-01'),
      lagRad('Charlie AS', '2025-01-01'),
      lagRad('Alfa AS', '2025-02-01'),
    ];
    const opprinneligeRader = structuredClone(innkommendeRader);
    renderTabell(innkommendeRader);
    const fraKolonne = screen.getByRole('columnheader', { name: 'Refusjon fra' });
    const arbeidsgiverKolonne = screen.getByRole('columnheader', { name: 'Arbeidsgiver' });

    expect(radnavn()).toEqual(['Charlie AS', 'Alfa AS', 'Bravo AS']);
    expect(fraKolonne).toHaveAttribute('aria-sort', 'none');
    expect(arbeidsgiverKolonne).toHaveAttribute('aria-sort', 'none');
    await userEvent.click(within(fraKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Charlie AS', 'Alfa AS', 'Bravo AS']);
    expect(fraKolonne).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(within(fraKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Bravo AS', 'Alfa AS', 'Charlie AS']);
    expect(fraKolonne).toHaveAttribute('aria-sort', 'descending');

    await userEvent.click(within(arbeidsgiverKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Alfa AS', 'Bravo AS', 'Charlie AS']);
    expect(arbeidsgiverKolonne).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(within(arbeidsgiverKolonne).getByRole('button'));
    expect(radnavn()).toEqual(['Charlie AS', 'Bravo AS', 'Alfa AS']);
    expect(arbeidsgiverKolonne).toHaveAttribute('aria-sort', 'descending');
    expect(innkommendeRader).toEqual(opprinneligeRader);
  });

  it('sorterer like startdatoer stabilt og legger tomme perioder sist i begge retninger', async () => {
    renderTabell([lagRad('Charlie AS'), lagRad('Bravo AS', '2025-01-01'), lagRad('Alfa AS', '2025-01-01')]);

    const forventetRekkefølge = ['Alfa AS', 'Bravo AS', 'Charlie AS'];
    expect(radnavn()).toEqual(['Bravo AS', 'Alfa AS', 'Charlie AS']);
    await userEvent.click(screen.getByRole('button', { name: 'Refusjon fra' }));
    expect(radnavn()).toEqual(forventetRekkefølge);
    await userEvent.click(screen.getByRole('button', { name: 'Refusjon fra' }));
    expect(radnavn()).toEqual(forventetRekkefølge);
  });
});

const lagRad = (arbeidsgiverTittel: string, fom?: string): RefusjonsandelDto => ({
  arbeidsgiverIdent: arbeidsgiverTittel,
  kilde: 'INNTEKTSMELDING',
  refusjonsperioder: fom ? [{ fom, tom: fom, refusjonPrMnd: 1000 }] : [],
});

const renderTabell = (raderTilVisning: RefusjonsandelDto[]) =>
  render(
    <RefusjonskravTabell
      rader={raderTilVisning}
      dokumenter={[]}
      renderRowContent={() => null}
      åpneRader={new Set()}
      onOpenChange={vi.fn()}
      formaterArbeidsgiverNavn={andel => andel.arbeidsgiverIdent}
    />,
    { wrapper: ({ children }) => <RawIntlProvider value={intl}>{children}</RawIntlProvider> },
  );

const radnavn = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map(rad => within(rad).getAllByRole('cell')[0].textContent);
