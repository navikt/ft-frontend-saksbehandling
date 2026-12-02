import { FigureCombinationFillIcon, FigureOutwardFillIcon, SilhouetteFillIcon } from '@navikt/aksel-icons';
import { composeStories } from '@storybook/react-vite';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { TilbakekrevingFormData } from './components/TilbakekrevingForm';
import * as stories from './TilbakekrevingProsessIndex.stories';

const { Default, MedToPerioder } = composeStories(stories);

describe('TilbakekrevingProsessIndex', () => {
  it.each([
    { rolle: 'MORA', ikon: FigureOutwardFillIcon },
    { rolle: 'MMOR', ikon: FigureOutwardFillIcon },
    { rolle: 'FARA', ikon: SilhouetteFillIcon },
    { rolle: 'DELTAKER', ikon: FigureCombinationFillIcon },
  ] as const)('viser riktig dekorativt personikon for $rolle', ({ rolle, ikon: ForventetIkon }) => {
    const { container } = render(
      <>
        <Default relasjonsRolleType={rolle} />
        <ForventetIkon data-testid="forventet-ikon" />
      </>,
    );
    const ikon = container.querySelector('svg[style*="background"]');

    expect(ikon).toHaveAttribute('aria-hidden', 'true');
    expect(ikon).toHaveAttribute('font-size', '24');
    expect(ikon?.querySelector('path')?.outerHTML).toBe(
      screen.getByTestId('forventet-ikon').querySelector('path')?.outerHTML,
    );
  });

  it('zoomer og navigerer tidslinjen uten å endre valgt vurderingsperiode', async () => {
    render(<MedToPerioder />);

    const forrige = screen.getByRole('button', { name: 'Scroll til venstre' });
    const neste = screen.getByRole('button', { name: 'Scroll til høyre' });
    expect(forrige).toBeDisabled();
    expect(neste).toBeDisabled();
    expect(screen.getByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Zoom inn' }));

    expect(forrige).toBeEnabled();
    expect(neste).toBeEnabled();

    await userEvent.click(neste);

    expect(neste).toBeDisabled();
    expect(screen.getByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();

    await userEvent.click(forrige);
    await userEvent.click(screen.getByRole('button', { name: 'Zoom ut' }));

    expect(forrige).toBeDisabled();
    expect(neste).toBeDisabled();
  });

  it.each([false, true])(
    'kopierer vurderingen uten å endre originalen når målperioden har flere ytelser: %s',
    async harFlereYtelser => {
      let lagretFormData: TilbakekrevingFormData | undefined;
      const perioder = stories.MedToPerioder.args!.vilkarvurderingsperioder!;
      const { unmount } = render(
        <MedToPerioder
          setFormData={data => {
            lagretFormData = data;
          }}
          vilkarvurderingsperioder={{
            ...perioder,
            perioder: perioder.perioder.map((periode, index) => ({
              ...periode,
              tom: index === 0 ? '2019-03-31' : periode.tom,
              ytelser:
                index === 1 && harFlereYtelser
                  ? [...periode.ytelser, { aktivitet: 'Frilanser', belop: 100 }]
                  : periode.ytelser,
            })),
          }}
          vilkarvurdering={{
            vilkarsVurdertePerioder: [
              {
                fom: '2019-01-01',
                tom: '2019-03-31',
                vilkarResultat: 'FORSTO_BURDE_FORSTAATT',
                begrunnelse: 'Mottaker burde forstått at utbetalingen var feil',
                vilkarResultatInfo: {
                  begrunnelse: 'Simpel uaktsomhet',
                  aktsomhet: 'SIMPEL_UAKTSOM',
                  aktsomhetInfo: {
                    sarligGrunner: ['ANNET'],
                    harGrunnerTilReduksjon: true,
                    andelTilbakekreves: 50,
                    ileggRenter: false,
                    tilbakekrevesBelop: 5,
                    tilbakekrevSelvOmBeloepErUnder4Rettsgebyr: true,
                    annetBegrunnelse: 'Andre særlige grunner',
                    sarligGrunnerBegrunnelse: 'Begrunnelse for særlige grunner',
                  },
                },
              },
            ],
          }}
        />,
      );

      expect(await screen.findByText('01.04.2019 - 01.10.2019')).toBeInTheDocument();
      await userEvent.selectOptions(screen.getByLabelText('Kopier vilkårsvurdering fra'), '2019-01-01_2019-03-31');
      unmount();

      const kopiert = lagretFormData?.kladd?.verdier.FORSTO_BURDE_FORSTAATT.SIMPEL_UAKTSOM;
      expect(kopiert).toHaveProperty('andelSomTilbakekrevesManuell', harFlereYtelser ? null : undefined);
      expect(kopiert?.andelSomTilbakekreves).toBe(harFlereYtelser ? null : '50');
      const original = lagretFormData?.perioder.find(periode => periode.fom === '2019-01-01');
      expect(original?.FORSTO_BURDE_FORSTAATT.SIMPEL_UAKTSOM?.andelSomTilbakekreves).toBe('50');
    },
  );

  it('skal vurdere perioden som God Tro og så bekrefte', async () => {
    const lagre = vi.fn(() => Promise.resolve());
    render(<Default submitCallback={lagre} />);

    expect(await screen.findByText('Tilbakekreving')).toBeInTheDocument();
    expect(
      screen.getByText('Fastsett tilbakekreving etter § 22-15. Del opp perioden ved behov for ulik vurdering'),
    ).toBeInTheDocument();
    expect(screen.getByText('Detaljer for valgt periode')).toBeInTheDocument();
    expect(screen.getByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();
    expect(screen.getByText('(13 uker)')).toBeInTheDocument();
    expect(screen.getByText('Feilutbetaling:')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('§ 14-2 Medlemskap')).toBeInTheDocument();

    expect(screen.getByText('Aktivitet')).toBeInTheDocument();
    expect(screen.getByText('Arbeidstaker')).toBeInTheDocument();
    expect(screen.getByText('Feilutbetalt beløp')).toBeInTheDocument();
    expect(screen.getByText('1 050')).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Dette er en vurdering',
    );

    await userEvent.click(screen.getByText('Nei, mottaker har mottatt beløpet i god tro (første ledd)'));

    await userEvent.type(
      screen.getByLabelText('Begrunn hvorfor mottaker er i god tro'),
      'Dette er en vurdering a god tro',
    );

    await userEvent.click(screen.getByText('Ja'));

    await userEvent.type(screen.getByLabelText('Angi beløp som skal tilbakekreves'), '100');

    await userEvent.click(screen.getByText('Oppdater'));

    expect(await screen.findByText('Beløp kan ikke være større enn feilutbetalingen')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Angi beløp som skal tilbakekreves'), '{backspace}');

    await userEvent.click(screen.getByText('Oppdater'));

    await waitFor(() => expect(screen.queryByText('Detaljer for valgt periode')).not.toBeInTheDocument());

    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, {
      '@type': '5002',
      kode: '5002',
      vilkarsVurdertePerioder: [
        {
          begrunnelse: 'Dette er en vurdering',
          fom: '2019-01-01',
          tom: '2019-04-01',
          vilkarResultat: 'GOD_TRO',
          vilkarResultatInfo: {
            '@type': 'godTro',
            begrunnelse: 'Dette er en vurdering a god tro',
            erBelopetIBehold: true,
            tilbakekrevesBelop: 10,
          },
        },
      ],
    });
  });

  it('skal vurdere perioden som Forsto eller burde forstått og så bekrefte', async () => {
    const lagre = vi.fn(() => Promise.resolve());

    render(<Default submitCallback={lagre} />);

    expect(await screen.findByText('Tilbakekreving')).toBeInTheDocument();
    expect(screen.getByText('Bekreft og fortsett').closest('button')).toBeDisabled();

    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Dette er en vurdering',
    );

    // Velg først 'Feil opplysninger' for å sjekke at denne informasjonen blir resatt når en bytter
    await userEvent.click(
      screen.getByText(
        'Ja, mottaker har forårsaket feilutbetalingen ved forsett eller uaktsomt gitt mangelfulle opplysninger (første ledd, andre punkt)',
      ),
    );
    await userEvent.click(screen.getByText('Forsett'));
    expect(await screen.findByText('Andel som skal tilbakekreves')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Det legges til 10 % renter')).toBeInTheDocument();

    // Velg så 'Forsto eller burde forstått'
    await userEvent.click(
      screen.getByText(
        'Ja, mottaker forsto eller burde forstått at utbetalingen skyldtes en feil (første ledd, første punkt)',
      ),
    );

    // Velg først 'Forsto' får å sjekk at dette blir resatt korrekt ved bytte
    await userEvent.click(screen.getByText('Forsto'));
    expect(await screen.findByText('Skal det tillegges renter?')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Ja'));

    await userEvent.click(screen.getByText('Må ha forstått'));
    expect(await screen.findByText('Særlige grunner fjerde ledd')).toBeInTheDocument();
    expect(
      screen.queryByText('Totalbeløpet er under 4 rettsgebyr (sjette ledd). Skal det tilbakekreves?'),
    ).not.toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText(
        'Vurder hvorfor mottaker burde forstått, må ha forstått eller forsto at utbetalingen skyldtes en feil',
      ),
      'Dette er en vurdering a god tro',
    );

    await userEvent.click(screen.getByText('Burde ha forstått'));
    expect(
      await screen.findByText('Totalbeløpet er under 4 rettsgebyr (sjette ledd). Skal det tilbakekreves?'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByText('Ja'));

    await userEvent.type(
      screen.getByLabelText('Vurder særlige grunner du har vektlagt for resultatet'),
      'Begrunnelse for særlige grunner',
    );

    await userEvent.click(screen.getAllByText('Ja')[1]);
    await userEvent.selectOptions(screen.getByRole('combobox', { hidden: true }), '30');

    await userEvent.click(screen.getByText('Oppdater'));

    expect(await screen.findByText('Du må velge minst en Særlig grunn')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Graden av uaktsomhet hos den kravet retter seg mot'));

    await userEvent.click(screen.getByText('Oppdater'));

    await waitFor(() => expect(screen.queryByText('Detaljer for valgt periode')).not.toBeInTheDocument());

    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, {
      '@type': '5002',
      kode: '5002',
      vilkarsVurdertePerioder: [
        {
          begrunnelse: 'Dette er en vurdering',
          fom: '2019-01-01',
          tom: '2019-04-01',
          vilkarResultat: 'FORSTO_BURDE_FORSTAATT',
          vilkarResultatInfo: {
            '@type': 'annet',
            aktsomhet: 'SIMPEL_UAKTSOM',
            aktsomhetInfo: {
              andelTilbakekreves: 30,
              annetBegrunnelse: undefined,
              harGrunnerTilReduksjon: true,
              ileggRenter: undefined,
              sarligGrunner: ['GRAD_UAKTSOMHET'],
              sarligGrunnerBegrunnelse: 'Begrunnelse for særlige grunner',
              tilbakekrevSelvOmBeloepErUnder4Rettsgebyr: true,
              tilbakekrevesBelop: undefined,
            },
            begrunnelse: 'Dette er en vurdering a god tro',
          },
        },
      ],
    });
  });

  it('skal splitte en periode i to, kopier valg fra periode, og så bekrefte', async () => {
    const lagre = vi.fn(() => Promise.resolve());

    render(<Default submitCallback={lagre} />);

    expect(await screen.findByText('Detaljer for valgt periode')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Del opp perioden'));

    expect(await screen.findAllByText('Del opp perioden')).toHaveLength(2);

    const datoForFørstePeriodeInput = screen.getByLabelText('Angi t.o.m. dato for første periode');
    await userEvent.type(datoForFørstePeriodeInput, '11.03.2018');

    await userEvent.click(screen.getByText('Ok'));

    expect(await screen.findByText('Dato må være innenfor perioden')).toBeInTheDocument();

    await userEvent.type(datoForFørstePeriodeInput, '{backspace}9');

    await userEvent.click(screen.getByText('Ok'));

    await waitFor(() => expect(screen.queryByText('Ok')).not.toBeInTheDocument());

    // Trykk på første periode
    await userEvent.click(screen.getAllByRole('button')[0]);

    expect(await screen.findByText('01.01.2019 - 11.03.2019')).toBeInTheDocument();
    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Dette er en vurdering',
    );
    await userEvent.click(screen.getByText('Nei, mottaker har mottatt beløpet i god tro (første ledd)'));
    await userEvent.type(
      screen.getByLabelText('Begrunn hvorfor mottaker er i god tro'),
      'Dette er en vurdering a god tro',
    );
    await userEvent.click(screen.getByText('Ja'));
    await userEvent.type(screen.getByLabelText('Angi beløp som skal tilbakekreves'), '10');
    await userEvent.click(screen.getByText('Oppdater'));

    expect(await screen.findByText('12.03.2019 - 01.04.2019')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByRole('combobox', { hidden: true }), '2019-01-01_2019-03-11');
    await userEvent.click(screen.getByText('Oppdater'));

    await waitFor(() => expect(screen.queryByText('Ok')).not.toBeInTheDocument());

    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, {
      '@type': '5002',
      kode: '5002',
      vilkarsVurdertePerioder: [
        {
          begrunnelse: 'Dette er en vurdering',
          fom: '2019-01-01',
          tom: '2019-03-11',
          vilkarResultat: 'GOD_TRO',
          vilkarResultatInfo: {
            '@type': 'godTro',
            begrunnelse: 'Dette er en vurdering a god tro',
            erBelopetIBehold: true,
            tilbakekrevesBelop: 10,
          },
        },
        {
          begrunnelse: 'Dette er en vurdering',
          fom: '2019-03-12',
          tom: '2019-04-01',
          vilkarResultat: 'GOD_TRO',
          vilkarResultatInfo: {
            '@type': 'godTro',
            begrunnelse: 'Dette er en vurdering a god tro',
            erBelopetIBehold: true,
            tilbakekrevesBelop: 10,
          },
        },
      ],
    });
  });

  it('skal vurdere at totalbeløpet er over 4 rettsgebyr, og ved bruk av sjette ledd må alle periodene behandles likt', async () => {
    const lagre = vi.fn(() => Promise.resolve());

    render(<MedToPerioder submitCallback={lagre} />);

    expect(await screen.findByText('Tilbakekreving')).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Dette er en vurdering',
    );
    await userEvent.click(
      screen.getByText(
        'Ja, mottaker forsto eller burde forstått at utbetalingen skyldtes en feil (første ledd, første punkt)',
      ),
    );
    await userEvent.type(
      screen.getByLabelText(
        'Vurder hvorfor mottaker burde forstått, må ha forstått eller forsto at utbetalingen skyldtes en feil',
      ),
      'Dette er en vurdering a god tro',
    );
    await userEvent.click(screen.getByText('Burde ha forstått'));
    expect(
      await screen.findByText('Totalbeløpet er under 4 rettsgebyr (sjette ledd). Skal det tilbakekreves?'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByText('Nei'));
    expect(await screen.findByText('Når sjette ledd anvendes må alle perioder behandles likt')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Oppdater'));

    expect(
      await screen.findByText(
        'Totalbeløpet er under 4 rettsgebyr. Dersom sjette ledd skal anvendes for å frafalle tilbakekrevingen, må denne anvendes likt på alle periodene.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByText('OK'));

    expect(
      await screen.findByText(
        'Totalbeløpet er under 4 rettsgebyr. Dersom sjette ledd skal anvendes for å frafalle tilbakekrevingen, må denne anvendes likt på alle periodene.',
      ),
    ).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Dette er en vurdering',
    );
    await userEvent.click(screen.getByText('Nei, mottaker har mottatt beløpet i god tro (første ledd)'));
    await userEvent.type(screen.getByLabelText('Begrunn hvorfor mottaker er i god tro'), 'Begrunnelse for god tro');
    await userEvent.click(screen.getByText('Nei'));

    await userEvent.click(screen.getByText('Oppdater'));

    await waitFor(() => expect(screen.queryByText('Oppdater')).not.toBeInTheDocument());

    expect(
      screen.getByText(
        'Totalbeløpet er under 4 rettsgebyr. Dersom sjette ledd skal anvendes for å frafalle tilbakekrevingen, må denne anvendes likt på alle periodene.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Bekreft og fortsett').closest('button')).toBeDisabled();

    // Trykk på første periode
    await userEvent.click(screen.getAllByRole('button')[0]);

    expect(await screen.findByText('(13 uker)')).toBeInTheDocument();
    const nestePeriodeKnapp = screen.getByText('Neste');
    await userEvent.click(nestePeriodeKnapp);

    await userEvent.click(
      screen.getByText(
        'Ja, mottaker forsto eller burde forstått at utbetalingen skyldtes en feil (første ledd, første punkt)',
      ),
    );
    await userEvent.type(
      screen.getByLabelText(
        'Vurder hvorfor mottaker burde forstått, må ha forstått eller forsto at utbetalingen skyldtes en feil',
      ),
      'Dette er en vurdering a god tro',
    );
    await userEvent.click(screen.getByText('Burde ha forstått'));
    expect(
      await screen.findByText('Totalbeløpet er under 4 rettsgebyr (sjette ledd). Skal det tilbakekreves?'),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByText('Nei'));
    expect(await screen.findByText('Når sjette ledd anvendes må alle perioder behandles likt')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Oppdater'));

    expect(await screen.findByText('OK')).toBeInTheDocument();

    await userEvent.click(screen.getByText('OK'));
    expect(screen.getByText('Bekreft og fortsett').closest('button')).toBeEnabled();

    await userEvent.click(screen.getByText('Bekreft og fortsett'));

    await waitFor(() => expect(lagre).toHaveBeenCalledTimes(1));
    expect(lagre).toHaveBeenNthCalledWith(1, {
      '@type': '5002',
      kode: '5002',
      vilkarsVurdertePerioder: [
        {
          begrunnelse: 'Dette er en vurdering',
          fom: '2019-01-01',
          tom: '2019-04-01',
          vilkarResultat: 'FORSTO_BURDE_FORSTAATT',
          vilkarResultatInfo: {
            '@type': 'annet',
            aktsomhet: 'SIMPEL_UAKTSOM',
            aktsomhetInfo: {
              annetBegrunnelse: undefined,
              harGrunnerTilReduksjon: undefined,
              ileggRenter: undefined,
              sarligGrunner: undefined,
              sarligGrunnerBegrunnelse: undefined,
              tilbakekrevesBelop: undefined,
              tilbakekrevSelvOmBeloepErUnder4Rettsgebyr: false,
            },
            begrunnelse: 'Dette er en vurdering a god tro',
          },
        },
        {
          begrunnelse: 'Dette er en vurdering',
          fom: '2019-04-01',
          tom: '2019-10-01',
          vilkarResultat: 'FORSTO_BURDE_FORSTAATT',
          vilkarResultatInfo: {
            '@type': 'annet',
            aktsomhet: 'SIMPEL_UAKTSOM',
            aktsomhetInfo: {
              annetBegrunnelse: undefined,
              harGrunnerTilReduksjon: undefined,
              ileggRenter: undefined,
              sarligGrunner: undefined,
              sarligGrunnerBegrunnelse: undefined,
              tilbakekrevSelvOmBeloepErUnder4Rettsgebyr: false,
              tilbakekrevesBelop: undefined,
            },
            begrunnelse: 'Begrunnelse for god troDette er en vurdering a god tro',
          },
        },
      ],
    });
  });

  it('skal mellomlagre kladd for åpent detaljpanel ved unmount, og gjenopprette den ved remount', async () => {
    const lagre = vi.fn(() => Promise.resolve());
    let lagretFormData: TilbakekrevingFormData | undefined;
    const setFormData = vi.fn((data: TilbakekrevingFormData) => {
      lagretFormData = data;
    });

    const { unmount } = render(<Default submitCallback={lagre} setFormData={setFormData} />);

    expect(await screen.findByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();

    // Skriver inn tekst i det åpne detaljpanelet, men trykker ikke "Oppdater".
    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Ikke bekreftet ennå',
    );

    // Simulerer at brukeren bytter fane - hele komponenttreet unmountes.
    unmount();

    expect(lagretFormData?.valgtPeriodeKey).toBe('2019-01-01_2019-04-01');
    expect(lagretFormData?.kladd).toEqual({
      periodeKey: '2019-01-01_2019-04-01',
      verdier: expect.objectContaining({ begrunnelse: 'Ikke bekreftet ennå' }),
    });

    render(<Default submitCallback={lagre} formData={lagretFormData} setFormData={setFormData} />);

    expect(await screen.findByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();
    expect(screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes')).toHaveValue(
      'Ikke bekreftet ennå',
    );
    // Kladden er fortsatt ubekreftede endringer, så "Oppdater" skal være trykkbar.
    expect(screen.getByText('Oppdater').closest('button')).toBeEnabled();
  });

  it('skal beholde kladd gjennom flere panelbytter uten at brukeren endrer noe', async () => {
    const lagre = vi.fn(() => Promise.resolve());
    let lagretFormData: TilbakekrevingFormData | undefined;
    const setFormData = vi.fn((data: TilbakekrevingFormData) => {
      lagretFormData = data;
    });

    const førsteVisning = render(<Default submitCallback={lagre} setFormData={setFormData} />);

    expect(await screen.findByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();
    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Ikke bekreftet ennå',
    );
    førsteVisning.unmount();

    const andreVisning = render(<Default submitCallback={lagre} formData={lagretFormData} setFormData={setFormData} />);
    expect(await screen.findByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();
    andreVisning.unmount();

    expect(lagretFormData?.kladd).toEqual({
      periodeKey: '2019-01-01_2019-04-01',
      verdier: expect.objectContaining({ begrunnelse: 'Ikke bekreftet ennå' }),
    });

    render(<Default submitCallback={lagre} formData={lagretFormData} setFormData={setFormData} />);
    expect(await screen.findByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();
    expect(screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes')).toHaveValue(
      'Ikke bekreftet ennå',
    );
  });

  it('skal beholde kladd for en periode brukeren selv har navigert til før panelbytte', async () => {
    const lagre = vi.fn(() => Promise.resolve());
    let lagretFormData: TilbakekrevingFormData | undefined;
    const setFormData = vi.fn((data: TilbakekrevingFormData) => {
      lagretFormData = data;
    });

    const { unmount } = render(<MedToPerioder submitCallback={lagre} setFormData={setFormData} />);

    expect(await screen.findByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();

    // Brukeren navigerer til en annen periode og skriver der - kladden hører til den nye perioden.
    await userEvent.click(screen.getByText('Neste'));
    expect(await screen.findByText('01.04.2019 - 01.10.2019')).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Skrevet etter periodebytte',
    );

    unmount();

    expect(lagretFormData?.valgtPeriodeKey).toBe(lagretFormData?.kladd?.periodeKey);
    expect(lagretFormData?.kladd).toBeDefined();

    render(<MedToPerioder submitCallback={lagre} formData={lagretFormData} setFormData={setFormData} />);

    expect(await screen.findByText('01.04.2019 - 01.10.2019')).toBeInTheDocument();
    expect(screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes')).toHaveValue(
      'Skrevet etter periodebytte',
    );
  });

  it('skal forkaste kladd når brukeren bytter periode uten å trykke "Oppdater"', async () => {
    const lagre = vi.fn(() => Promise.resolve());
    let lagretFormData: TilbakekrevingFormData | undefined;
    const setFormData = vi.fn((data: TilbakekrevingFormData) => {
      lagretFormData = data;
    });

    const { unmount } = render(<MedToPerioder submitCallback={lagre} setFormData={setFormData} />);

    expect(await screen.findByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Skal forkastes',
    );

    await userEvent.click(screen.getByText('Neste'));
    expect(await screen.findByText('01.04.2019 - 01.10.2019')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Forrige'));
    expect(await screen.findByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();

    expect(screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes')).toHaveValue('');

    unmount();

    expect(lagretFormData?.kladd).toBeUndefined();
  });

  it('skal ikke mellomlagre kladd når "Avbryt" trykkes', async () => {
    const lagre = vi.fn(() => Promise.resolve());
    let lagretFormData: TilbakekrevingFormData | undefined;
    const setFormData = vi.fn((data: TilbakekrevingFormData) => {
      lagretFormData = data;
    });

    const { unmount } = render(<Default submitCallback={lagre} setFormData={setFormData} />);

    expect(await screen.findByText('01.01.2019 - 01.04.2019')).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText('Vurder hvilken hjemmel i § 22-15 første ledd som skal benyttes'),
      'Skal forkastes',
    );

    await userEvent.click(screen.getByText('Avbryt'));

    unmount();

    expect(lagretFormData?.kladd).toBeUndefined();
    expect(lagretFormData?.valgtPeriodeKey).toBeUndefined();
  });
});
