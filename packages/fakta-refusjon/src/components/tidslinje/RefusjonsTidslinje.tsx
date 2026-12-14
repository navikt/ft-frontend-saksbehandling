import { FormattedMessage, RawIntlProvider } from 'react-intl';

import { Buildings3Icon } from '@navikt/aksel-icons';
import { BodyShort, Box, HStack, Spacer, Timeline, Tooltip, VStack } from '@navikt/ds-react';
import dayjs from 'dayjs';

import { BeløpLabel, LabeledValue, PeriodLabel, useTidslinje } from '@navikt/ft-ui-komponenter';
import { createIntl, ISO_DATE_FORMAT, TIDENES_ENDE } from '@navikt/ft-utils';

import type { RefusjonsandelDto } from '../../types/dataTypes';
import { refusjonsandelNøkkel } from '../../utils/andelUtils';
import { utledPeriodeIkon, utledStatusLabel, utledUtfallsFarge } from './tidslinjeUtils';

import messages from '../../../i18n/nb_NO.json';

const intl = createIntl(messages);

export interface RefusjonsTidslinjeProps {
  refusjonsandeler: RefusjonsandelDto[];
  formaterArbeidsgiverNavn: (andel: RefusjonsandelDto) => string;
  onSelectAndel: (andelIndex: number) => void;
  truncate?: boolean;
}

export const RefusjonsTidslinje = ({
  refusjonsandeler,
  formaterArbeidsgiverNavn,
  onSelectAndel,
  truncate = true,
}: RefusjonsTidslinjeProps) => {
  const perioder = refusjonsandeler.flatMap(andel => andel.refusjonsperioder);
  const { timelineProps, controllerElement } = useTidslinje({
    perioder: perioder.map(periode => ({
      ...periode,
      tom: periode.tom === TIDENES_ENDE ? dayjs(periode.fom).endOf('month').format(ISO_DATE_FORMAT) : periode.tom,
    })),
  });

  return (
    <RawIntlProvider value={intl}>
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
                    {p.refusjonUtfall === 'AVSLÅTT' && (
                      <BodyShort size="small">
                        <FormattedMessage id="RefusjonsTidslinje.AvslåttEtterFrist" />
                      </BodyShort>
                    )}
                    {p.overstyringÅrsak && (
                      <BodyShort size="small">
                        <FormattedMessage id="RefusjonsTidslinje.ErOverstyrtAvSaksbehandler" />
                      </BodyShort>
                    )}
                    <LabeledValue
                      label={<FormattedMessage id="RefusjonsTidslinje.Periode" />}
                      value={<PeriodLabel dateStringFom={p.fom} dateStringTom={p.tom} />}
                    />
                    <LabeledValue
                      label={<FormattedMessage id="RefusjonskravForm.RefusjonsbeløpPrMnd" />}
                      value={<BeløpLabel beløp={p.refusjonPrMnd} kr />}
                    />
                  </VStack>
                </Timeline.Period>
              ))}
            </Timeline.Row>
          ))}
        </Timeline>
      </Box>
    </RawIntlProvider>
  );
};
