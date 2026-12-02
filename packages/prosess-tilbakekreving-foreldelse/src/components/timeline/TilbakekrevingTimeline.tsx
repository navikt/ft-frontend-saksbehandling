import { type ReactElement } from 'react';

import { CheckmarkCircleIcon, ExclamationmarkTriangleIcon, XMarkOctagonIcon } from '@navikt/aksel-icons';
import { HStack, Timeline, VStack } from '@navikt/ds-react';
import dayjs from 'dayjs';

import { Gender, GenderIcon, useTidslinje } from '@navikt/ft-ui-komponenter';

import type { KodeverkMedNavn } from '../../types/kodeverkMedNavn';
import type { RelasjonsRolleType } from '../../types/RelasjonsRolleType';
import type { TidslinjePeriode } from '../../types/TidslinjePeriode';

type Periode = {
  id: number;
  fom: string;
  tom: string;
  status: 'success' | 'danger' | 'warning';
};

const finnStatus = (periode: TidslinjePeriode): 'success' | 'danger' | 'warning' => {
  const status = periode.isGodkjent ? 'success' : 'danger';
  return periode.isAksjonspunktOpen ? 'warning' : status;
};

const formaterPerioder = (perioder: TidslinjePeriode[] = []): Periode[] =>
  perioder.map<Periode>(periode => ({
    id: periode.id,
    fom: periode.fom,
    tom: periode.tom,
    status: finnStatus(periode),
  }));

const PERIODE_STATUS_IKON_MAP = {
  danger: <XMarkOctagonIcon />,
  success: <CheckmarkCircleIcon />,
  warning: <ExclamationmarkTriangleIcon />,
} as Record<string, ReactElement>;

interface Props {
  perioder: TidslinjePeriode[];
  valgtPeriode?: TidslinjePeriode;
  relasjonsRolleType: RelasjonsRolleType;
  setPeriode: (periode?: TidslinjePeriode) => void;
  relasjonsRolleTypeKodeverk: KodeverkMedNavn<RelasjonsRolleType>[];
}

/**
 * TilbakekrevingTimeLine
 *
 * Masserer data og populerer felten samt formatterar tidslinjen for tilbakekreving
 */
export const TilbakekrevingTimeline = ({
  perioder,
  setPeriode,
  valgtPeriode,
  relasjonsRolleType,
  relasjonsRolleTypeKodeverk,
}: Props) => {
  const formatertePerioder = formaterPerioder(perioder);
  const { timelineProps, controllerElement } = useTidslinje({ perioder: formatertePerioder });

  const velgPeriode = (id: number): void => {
    const periode = perioder.find(p => p.id === id);
    if (periode) {
      setPeriode(periode);
    }
  };

  return (
    <VStack gap="space-16">
      <Timeline {...timelineProps}>
        <Timeline.Row
          label={relasjonsRolleTypeKodeverk.find(k => k.kode === relasjonsRolleType)?.navn || '-'}
          icon={
            <GenderIcon
              aria-hidden
              gender={finnKjønnGittRelasjon(relasjonsRolleType)}
              isChild={relasjonsRolleType === 'BARN'}
              size="small"
            />
          }
        >
          {formatertePerioder.map(periode => (
            <Timeline.Period
              key={periode.id}
              start={dayjs(periode.fom).toDate()}
              end={dayjs(periode.tom).toDate()}
              status={periode.status}
              onSelectPeriod={() => velgPeriode(periode.id)}
              isActive={valgtPeriode?.id === periode.id}
              icon={PERIODE_STATUS_IKON_MAP[periode.status]}
              aria-controls="panel-tilbakekreving-foreldelse"
              id={periode.id.toString()}
            />
          ))}
        </Timeline.Row>
      </Timeline>
      <HStack justify="end">{controllerElement}</HStack>
    </VStack>
  );
};

const finnKjønnGittRelasjon = (relasjonsRolleType: RelasjonsRolleType): Gender => {
  if (relasjonsRolleType === 'MORA' || relasjonsRolleType === 'MMOR') {
    return Gender.female;
  }
  if (relasjonsRolleType === 'FARA') {
    return Gender.male;
  }
  return Gender.unknown;
};
