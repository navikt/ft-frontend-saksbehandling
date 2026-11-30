import type { ReactNode } from 'react';
import { FormattedMessage } from 'react-intl';

import { BriefcaseClockIcon, HourglassBottomFilledIcon } from '@navikt/aksel-icons';
import { Button, Table, Tag, VStack } from '@navikt/ds-react';

import { BeløpLabel, DateLabel, NoWrap, PeriodLabel } from '@navikt/ft-ui-komponenter';

import type { Saksdokument } from '../../types/dataTypes';
import { erAvslåttEtterFrist } from './erAvslåttEtterFrist';
import type { RefusjonsAndelTilVisning } from './formValues';
import { refusjonsandelNøkkel } from './refusjonsandelNøkkel';

interface Props {
  rader: RefusjonsAndelTilVisning[];
  dokumenter: Saksdokument[];
  åpneDokument: (journalpostId: string, dokumentId: string) => void;
  renderRowContent: (andel: RefusjonsAndelTilVisning, andelIndex: number) => ReactNode;
  åpneRader: Set<number>;
  onOpenChange: (index: number, open: boolean) => void;
}

export const RefusjonskravTabell = ({
  rader,
  dokumenter,
  åpneDokument,
  renderRowContent,
  åpneRader,
  onOpenChange,
}: Props) => (
  <Table>
    <Table.Header>
      <Table.Row>
        <Table.HeaderCell textSize="small">
          <FormattedMessage id="RefusjonskravTabell.Arbeidsgiver" />
        </Table.HeaderCell>
        <Table.HeaderCell textSize="small">
          <FormattedMessage id="RefusjonskravTabell.RefusjonFra" />
        </Table.HeaderCell>
        <Table.HeaderCell textSize="small">
          <FormattedMessage id="RefusjonskravForm.RefusjonsbeløpPrMnd" />
        </Table.HeaderCell>
        <Table.HeaderCell textSize="small">
          <FormattedMessage id="RefusjonskravTabell.SendtInn" />
        </Table.HeaderCell>
        <Table.HeaderCell textSize="small">
          <FormattedMessage id="RefusjonskravTabell.Merknad" />
        </Table.HeaderCell>
        <Table.HeaderCell textSize="small">
          <FormattedMessage id="RefusjonskravTabell.Inntektsmelding" />
        </Table.HeaderCell>
        <Table.HeaderCell textSize="small" />
      </Table.Row>
    </Table.Header>
    <Table.Body>
      {rader.map((andel, index) => {
        const { refusjonsperioder, journalpostId, arbeidsgiverTittel } = andel;
        const content = renderRowContent(andel, index);
        const dokument = dokumenter.find(d => d.journalpostId === journalpostId);

        return (
          <Table.ExpandableRow
            key={refusjonsandelNøkkel(andel)}
            content={content}
            togglePlacement="right"
            open={åpneRader.has(index)}
            onOpenChange={open => onOpenChange(index, open)}
            expandOnRowClick
            expansionDisabled={content == null}
          >
            <Table.DataCell textSize="small">{arbeidsgiverTittel}</Table.DataCell>

            <Table.DataCell textSize="small">
              {refusjonsperioder.map(krav => (
                <div key={`${krav.fom}-${krav.tom}`}>
                  <NoWrap>
                    <PeriodLabel dateStringFom={krav.fom} dateStringTom={krav.tom} />
                  </NoWrap>
                </div>
              ))}
            </Table.DataCell>

            <Table.DataCell textSize="small">
              {refusjonsperioder.map(krav => (
                <div key={`${krav.fom}-${krav.tom}`}>
                  <BeløpLabel beløp={krav.refusjonPrMnd} kr />
                </div>
              ))}
            </Table.DataCell>

            <Table.DataCell textSize="small">
              {dokument?.tidspunkt && <DateLabel dateString={dokument.tidspunkt} />}
            </Table.DataCell>

            <Table.DataCell textSize="small">
              <VStack gap="space-8" align="start">
                {andel.kilde === 'SAKSBEHANDLER' && (
                  <Tag size="small" variant="moderate" data-color="warning">
                    <FormattedMessage id="RefusjonskravTabell.Overstyrt" />
                  </Tag>
                )}
                {andel.erTilkommetAndel && (
                  <Tag size="small" variant="moderate" data-color="info" icon={<BriefcaseClockIcon aria-hidden />}>
                    <FormattedMessage id="RefusjonskravTabell.Tilkommet" />
                  </Tag>
                )}
                {refusjonsperioder.some(erAvslåttEtterFrist) && (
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
          </Table.ExpandableRow>
        );
      })}
    </Table.Body>
  </Table>
);
