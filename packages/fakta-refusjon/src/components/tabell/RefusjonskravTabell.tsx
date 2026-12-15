import { type ReactNode, useState } from 'react';
import { FormattedMessage } from 'react-intl';

import { BriefcaseClockIcon, HourglassBottomFilledIcon, PersonHeadsetIcon } from '@navikt/aksel-icons';
import { Button, type SortState, Table, Tag, VStack } from '@navikt/ds-react';

import { BeløpLabel, DateLabel, NoWrap, PeriodLabel } from '@navikt/ft-ui-komponenter';

import type { RefusjonsandelDto, Saksdokument } from '../../types/dataTypes';
import { refusjonsandelNøkkel } from '../../utils/andelUtils';

interface Props {
  rader: RefusjonsandelDto[];
  dokumenter: Saksdokument[];
  åpneDokument: (journalpostId: string, dokumentId: string) => void;
  renderRowContent: (andel: RefusjonsandelDto, andelIndex: number) => ReactNode;
  åpneRader: Set<number>;
  onOpenChange: (index: number, open: boolean) => void;
  formaterArbeidsgiverNavn: (andel: RefusjonsandelDto) => string;
}

interface RefusjonSortering extends SortState {
  orderBy: 'arbeidsgiver' | 'refusjonFra';
}

export const RefusjonskravTabell = ({
  rader,
  dokumenter,
  åpneDokument,
  renderRowContent,
  formaterArbeidsgiverNavn,
  åpneRader,
  onOpenChange,
}: Props) => {
  const [sortering, setSortering] = useState<RefusjonSortering>({
    orderBy: 'refusjonFra',
    direction: 'ascending',
  });

  const sorterteRader = rader
    .map((andel, andelIndex) => ({
      andel,
      andelIndex,
      dokument: dokumenter.find(d => d.journalpostId === andel.journalpostId),
    }))
    .toSorted(sammenlignRader(sortering, formaterArbeidsgiverNavn));
  const visSendtInn = sorterteRader.some(({ dokument }) => dokument?.tidspunkt);
  const visMerknad = rader.some(
    andel =>
      andel.kilde === 'SAKSBEHANDLER' ||
      andel.erTilkommetAndel ||
      andel.refusjonsperioder.some(periode => periode.refusjonUtfall === 'AVSLÅTT'),
  );
  const visInntektsmelding = sorterteRader.some(({ dokument }) => dokument);

  return (
    <Table
      sort={sortering}
      onSortChange={orderBy => {
        if (orderBy === 'arbeidsgiver' || orderBy === 'refusjonFra') {
          setSortering({
            orderBy,
            direction:
              orderBy === sortering.orderBy && sortering.direction === 'ascending' ? 'descending' : 'ascending',
          });
        }
      }}
    >
      <Table.Header>
        <Table.Row>
          <Table.ColumnHeader textSize="small" sortKey="arbeidsgiver" sortable>
            <FormattedMessage id="RefusjonskravTabell.Arbeidsgiver" />
          </Table.ColumnHeader>
          <Table.ColumnHeader textSize="small" sortKey="refusjonFra" sortable>
            <FormattedMessage id="RefusjonskravTabell.RefusjonFra" />
          </Table.ColumnHeader>
          <Table.HeaderCell textSize="small" align="right">
            <FormattedMessage id="RefusjonskravForm.RefusjonsbeløpPrMnd" />
          </Table.HeaderCell>
          {visSendtInn && (
            <Table.HeaderCell textSize="small">
              <FormattedMessage id="RefusjonskravTabell.SendtInn" />
            </Table.HeaderCell>
          )}
          {visMerknad && (
            <Table.HeaderCell textSize="small">
              <FormattedMessage id="RefusjonskravTabell.Merknad" />
            </Table.HeaderCell>
          )}
          {visInntektsmelding && (
            <Table.HeaderCell textSize="small">
              <FormattedMessage id="RefusjonskravTabell.Inntektsmelding" />
            </Table.HeaderCell>
          )}
          <Table.HeaderCell textSize="small" />
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {sorterteRader.map(({ andel, andelIndex, dokument }) => {
          const { refusjonsperioder } = andel;
          const content = renderRowContent(andel, andelIndex);

          return (
            <Table.ExpandableRow
              key={refusjonsandelNøkkel(andel)}
              content={content}
              togglePlacement="right"
              open={åpneRader.has(andelIndex)}
              onOpenChange={open => onOpenChange(andelIndex, open)}
              expandOnRowClick
            >
              <Table.DataCell textSize="small">{formaterArbeidsgiverNavn(andel)}</Table.DataCell>

              <Table.DataCell textSize="small">
                {refusjonsperioder.map(krav => (
                  <div key={`${krav.fom}-${krav.tom}`}>
                    <NoWrap>
                      <PeriodLabel dateStringFom={krav.fom} dateStringTom={krav.tom} />
                    </NoWrap>
                  </div>
                ))}
              </Table.DataCell>

              <Table.DataCell textSize="small" align="right">
                {refusjonsperioder.map(krav => (
                  <div key={`${krav.fom}-${krav.tom}`}>
                    <BeløpLabel beløp={krav.refusjonPrMnd} kr />
                  </div>
                ))}
              </Table.DataCell>

              {visSendtInn && (
                <Table.DataCell textSize="small">
                  {dokument?.tidspunkt && <DateLabel dateString={dokument.tidspunkt} />}
                </Table.DataCell>
              )}

              {visMerknad && (
                <Table.DataCell textSize="small">
                  <VStack gap="space-8" align="start">
                    {andel.kilde === 'SAKSBEHANDLER' && (
                      <Tag size="small" variant="moderate" data-color="info" icon={<PersonHeadsetIcon aria-hidden />}>
                        <FormattedMessage id="RefusjonskravTabell.Overstyrt" />
                      </Tag>
                    )}
                    {andel.erTilkommetAndel && (
                      <Tag
                        size="small"
                        variant="moderate"
                        data-color="neutral"
                        icon={<BriefcaseClockIcon aria-hidden />}
                      >
                        <FormattedMessage id="RefusjonskravTabell.Tilkommet" />
                      </Tag>
                    )}
                    {refusjonsperioder.some(p => p.refusjonUtfall === 'AVSLÅTT') && (
                      <Tag
                        size="small"
                        variant="moderate"
                        data-color="danger"
                        icon={<HourglassBottomFilledIcon aria-hidden />}
                      >
                        <FormattedMessage id="RefusjonskravTabell.EtterFrist" />
                      </Tag>
                    )}
                  </VStack>
                </Table.DataCell>
              )}

              {visInntektsmelding && (
                <Table.DataCell textSize="small">
                  {dokument && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      onClick={event => {
                        event.stopPropagation();
                        åpneDokument(dokument.journalpostId, dokument.dokumentId);
                      }}
                    >
                      <FormattedMessage id="RefusjonskravTabell.ÅpnePDF" />
                    </Button>
                  )}
                </Table.DataCell>
              )}
            </Table.ExpandableRow>
          );
        })}
      </Table.Body>
    </Table>
  );
};

const sammenlignRader =
  (sortering: RefusjonSortering, formaterArbeidsgiverNavn: (andel: RefusjonsandelDto) => string) =>
  (a: { andel: RefusjonsandelDto; andelIndex: number }, b: { andel: RefusjonsandelDto; andelIndex: number }) => {
    const aVerdi =
      sortering.orderBy === 'arbeidsgiver' ? formaterArbeidsgiverNavn(a.andel) : finnRefusjonsstart(a.andel);
    const bVerdi =
      sortering.orderBy === 'arbeidsgiver' ? formaterArbeidsgiverNavn(b.andel) : finnRefusjonsstart(b.andel);
    if (aVerdi === undefined || bVerdi === undefined) {
      if (aVerdi !== bVerdi) {
        return aVerdi === undefined ? 1 : -1;
      }
    }
    const sammenligning = (aVerdi ?? '').localeCompare(bVerdi ?? '', 'nb');
    return (
      (sortering.direction === 'ascending' ? sammenligning : -sammenligning) ||
      refusjonsandelNøkkel(a.andel).localeCompare(refusjonsandelNøkkel(b.andel)) ||
      a.andelIndex - b.andelIndex
    );
  };

const finnRefusjonsstart = (andel: RefusjonsandelDto) =>
  andel.refusjonsperioder.reduce<string | undefined>(
    (første, periode) => (!første || periode.fom < første ? periode.fom : første),
    undefined,
  );
