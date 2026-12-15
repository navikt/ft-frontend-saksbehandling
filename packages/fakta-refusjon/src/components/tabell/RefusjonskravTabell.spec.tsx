import { RawIntlProvider } from 'react-intl';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { createIntl } from '@navikt/ft-utils';

import type { RefusjonsandelDto, Saksdokument } from '../../types/dataTypes';
import { RefusjonskravTabell } from './RefusjonskravTabell';

import messages from '../../../i18n/nb_NO.json';

const intl = createIntl(messages);

describe('RefusjonskravTabell', () => {
  it('skjuler tomme kolonner selv om det finnes dokumenter for andre andeler', () => {
    renderTabell(
      [lagRad('Alfa AS'), lagRad('Bravo AS')],
      [{ journalpostId: 'annen-journalpost', dokumentId: 'dokument', tidspunkt: '2025-01-01' }],
    );

    expect(screen.queryByRole('columnheader', { name: 'Sendt inn' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Merknad' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Inntektsmelding' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')).toHaveLength(4);
    for (const rad of screen.getAllByRole('row').slice(1)) {
      expect(within(rad).getAllByRole('cell')).toHaveLength(4);
    }
  });

  it.each([undefined, ''])('viser dokumentkolonnen uten sendt inn når tidspunkt er %s', tidspunkt => {
    renderTabell(
      [{ ...lagRad('Alfa AS'), journalpostId: 'journalpost' }],
      [{ journalpostId: 'journalpost', dokumentId: 'dokument', tidspunkt }],
    );

    expect(screen.queryByRole('columnheader', { name: 'Sendt inn' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Merknad' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Inntektsmelding' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Åpne PDF' })).toBeVisible();
    expect(within(screen.getAllByRole('row')[1]).getAllByRole('cell')).toHaveLength(5);
  });

  it.each([
    { merknad: 'Overstyrt', endring: { kilde: 'SAKSBEHANDLER' } },
    { merknad: 'Tilkommet', endring: { erTilkommetAndel: true } },
    {
      merknad: 'Etter frist',
      endring: {
        refusjonsperioder: [{ fom: '2025-01-01', tom: '2025-01-31', refusjonPrMnd: 1000, refusjonUtfall: 'AVSLÅTT' }],
      },
    },
  ] satisfies { merknad: string; endring: Partial<RefusjonsandelDto> }[])(
    'beholder kolonnene for alle rader når én rad har dokument, dato og merknaden $merknad',
    ({ merknad, endring }) => {
      renderTabell(
        [
          lagRad('Alfa AS', '2025-01-01'),
          { ...lagRad('Bravo AS', '2025-01-01'), ...endring, journalpostId: 'journalpost' },
        ],
        [{ journalpostId: 'journalpost', dokumentId: 'dokument', tidspunkt: '2025-01-15' }],
      );

      expect(screen.getAllByRole('columnheader')).toHaveLength(7);
      const tommeCeller = within(screen.getByRole('row', { name: /Alfa AS/ })).getAllByRole('cell');
      expect(tommeCeller).toHaveLength(7);
      for (const celle of tommeCeller.slice(3, 6)) {
        expect(celle.textContent).toBe('');
      }
      const fylteCeller = within(screen.getByRole('row', { name: /Bravo AS/ })).getAllByRole('cell');
      expect(fylteCeller).toHaveLength(7);
      expect(fylteCeller[3]).toHaveTextContent('15.01.2025');
      expect(fylteCeller[4]).toHaveTextContent(merknad);
      expect(within(fylteCeller[5]).getByRole('button', { name: 'Åpne PDF' })).toBeVisible();
    },
  );

  it('sorterer begge kolonner i begge retninger uten å endre innkommende rekkefølge', async () => {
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
    expect(radnavn()).toEqual(forventetRekkefølge);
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

const renderTabell = (raderTilVisning: RefusjonsandelDto[], dokumenter: Saksdokument[] = []) =>
  render(
    <RefusjonskravTabell
      rader={raderTilVisning}
      dokumenter={dokumenter}
      åpneDokument={vi.fn()}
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
