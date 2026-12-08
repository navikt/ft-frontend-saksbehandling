import { FormattedMessage, type IntlShape, useIntl } from 'react-intl';

import {
  Buildings3Icon,
  CheckmarkCircleIcon,
  ExclamationmarkTriangleIcon,
  PersonPencilIcon,
  XMarkOctagonIcon,
} from '@navikt/aksel-icons';
import { BodyShort, Box, HStack, Spacer, Timeline, Tooltip, VStack } from '@navikt/ds-react';
import dayjs from 'dayjs';

import { BeløpLabel, LabeledValue, PeriodLabel, useTidslinje } from '@navikt/ft-ui-komponenter';
import { ISO_DATE_FORMAT, TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto, RefusjonsperiodeDto } from '../types/dataTypes';
import { refusjonsandelNøkkel } from './Refusjonskrav/andelUtils';
import { erAvslåttEtterFrist } from './Refusjonskrav/erAvslåttEtterFrist';
import type { RefusjonsAndelTilVisning } from './Refusjonskrav/formValues';

interface Props {
  refusjonsandeler: RefusjonsAndelTilVisning[];
  formaterArbeidsgiverNavn: (andel: RefusjonsandelDto) => string;
  onSelectAndel: (andelIndex: number) => void;
  truncate?: boolean;
}

export const RefusjonsTidslinje = ({
  refusjonsandeler,
  formaterArbeidsgiverNavn,
  onSelectAndel,
  truncate = true,
}: Props) => {
  const intl = useIntl();
  const perioder = refusjonsandeler.flatMap(andel => andel.refusjonsperioder);
  const { timelineProps, controllerElement } = useTidslinje({
    perioder: perioder.map(periode => ({
      ...periode,
      tom: periode.tom === TIDENES_ENDE ? dayjs(periode.fom).endOf('month').format(ISO_DATE_FORMAT) : periode.tom,
    })),
  });

  return (
    <Box as="section" background="neutral-soft" paddingBlock="space-24" paddingInline="space-20" borderRadius="8">
      <HStack>
        <Spacer />
        {controllerElement}
      </HStack>
      <Timeline {...timelineProps}>
        {refusjonsandeler.map((andel, andelIndex) => (
          <Timeline.Row
            key={refusjonsandelNøkkel(andel)}
            label={
              <HStack gap="space-8" wrap={false} maxWidth="15rem">
                <Buildings3Icon aria-hidden style={{ flexShrink: 0 }} />
                <Tooltip content={formaterArbeidsgiverNavn(andel)} describesChild>
                  <BodyShort
                    as="h3"
                    size="small"
                    truncate={truncate}
                    style={{ whiteSpace: truncate ? undefined : 'normal' }}
                    tabIndex={0}
                  >
                    {formaterArbeidsgiverNavn(andel)}
                  </BodyShort>
                </Tooltip>
              </HStack>
            }
          >
            {andel.refusjonsperioder.map(p => (
              <Timeline.Period
                key={`${p.fom}-${p.tom}`}
                start={dayjs(p.fom).toDate()}
                end={dayjs(p.tom).toDate()}
                status={utledUtfallsFarge(p)}
                statusLabel={utledStatusLabel(p, intl)}
                onSelectPeriod={() => onSelectAndel(andelIndex)}
                icon={utledPeriodeIkon(p, intl)}
              >
                <VStack gap="space-8">
                  <LabeledValue
                    label={<FormattedMessage id="RefusjonsTidslinje.Periode" />}
                    value={<PeriodLabel dateStringFom={p.fom} dateStringTom={p.tom} />}
                  />
                  <LabeledValue
                    label={<FormattedMessage id="RefusjonskravForm.RefusjonsbeløpPrMnd" />}
                    value={<BeløpLabel beløp={p.refusjonPrMnd} kr />}
                  />
                  {erAvslåttEtterFrist(p) && (
                    <BodyShort size="small">
                      <FormattedMessage id="RefusjonsTidslinje.AvslåttEtterFrist" />
                    </BodyShort>
                  )}
                </VStack>
              </Timeline.Period>
            ))}
          </Timeline.Row>
        ))}
      </Timeline>
    </Box>
  );
};

const utledPeriodeIkon = (periode: RefusjonsperiodeDto, intl: IntlShape) => {
  if (periode.refusjonUtfall === 'AVSLÅTT') {
    return <XMarkOctagonIcon title={intl.formatMessage({ id: 'RefusjonskravOverstyring.AvslåttPeriode' })} />;
  }
  if (periode.overstyringÅrsak) {
    return <PersonPencilIcon title={intl.formatMessage({ id: 'RefusjonskravTabell.EndretAvSaksbehandler' })} />;
  }
  if (periode.refusjonUtfall === 'INNVILGET' && periode.refusjonPrMnd !== 0) return <CheckmarkCircleIcon />;
  if (periode.refusjonUtfall === undefined) {
    return <ExclamationmarkTriangleIcon title={intl.formatMessage({ id: 'RefusjonsTidslinje.ManglerUtfall' })} />;
  }
  return undefined;
};

const utledStatusLabel = (periode: RefusjonsperiodeDto, intl: IntlShape) => {
  if (periode.refusjonUtfall === 'AVSLÅTT') {
    return intl.formatMessage({ id: 'RefusjonskravOverstyring.AvslåttPeriode' });
  }
  if (periode.overstyringÅrsak) {
    return intl.formatMessage({ id: 'RefusjonskravTabell.Overstyrt' });
  }
  return intl.formatMessage({
    id: periode.refusjonPrMnd === 0 ? 'RefusjonsTidslinje.IngenRefusjon' : 'RefusjonsTidslinje.Refusjon',
  });
};

const utledUtfallsFarge = (periode: RefusjonsperiodeDto) => {
  if (periode.refusjonUtfall === 'AVSLÅTT') {
    return 'danger';
  }
  if (periode.overstyringÅrsak) {
    return 'info';
  }
  if (periode.refusjonUtfall === 'INNVILGET' && periode.refusjonPrMnd === 0) {
    return 'neutral';
  }
  if (periode.refusjonUtfall === 'REDUSERT' && periode.refusjonPrMnd === 0) {
    return 'danger'; // finnes egentlig redusert
  }
  if (periode.refusjonUtfall === 'REDUSERT' && periode.refusjonPrMnd !== 0) {
    return 'success'; // finnes egentlig redusert
  }
  if (periode.refusjonUtfall === undefined) {
    return 'warning';
  }
  if (periode.refusjonUtfall === 'INNVILGET') {
    return 'success';
  }
  if (periode.refusjonUtfall === 'REDUSERT') {
    return 'info';
  }
  return 'neutral';
};
