import { type ReactElement } from 'react';

import {
  CheckmarkCircleIcon,
  ExclamationmarkTriangleIcon,
  FigureCombinationFillIcon,
  FigureOutwardFillIcon,
  SilhouetteFillIcon,
  XMarkOctagonIcon,
} from '@navikt/aksel-icons';
import { HStack, Timeline, VStack } from '@navikt/ds-react';
import dayjs from 'dayjs';

import { useTidslinje } from '@navikt/ft-ui-komponenter';
import { sortPeriodsByFom } from '@navikt/ft-utils';

import type { KodeverkMedNavn } from '../../types/kodeverkMedNavn';
import type { RelasjonsRolleType } from '../../types/relasjonsRolleType';
import type { TidslinjePeriode } from '../../types/tidslinjePeriode';

type Periode = {
  id: number;
  fom: string;
  tom: string;
  status: 'success' | 'danger' | 'warning';
};

const PERIODE_STATUS_IKON_MAP = {
  danger: <XMarkOctagonIcon />,
  success: <CheckmarkCircleIcon />,
  warning: <ExclamationmarkTriangleIcon />,
} as Record<string, ReactElement>;

const finnStatus = (periode: TidslinjePeriode): 'success' | 'danger' | 'warning' => {
  const status = periode.isGodkjent ? 'success' : 'danger';
  return periode.isAksjonspunktOpen ? 'warning' : status;
};

const formaterPerioder = (periodItems: TidslinjePeriode[] = []): Periode[] =>
  periodItems.toSorted(sortPeriodsByFom).map(p => ({
    ...p,
    status: finnStatus(p),
  }));

const finnIkonGittRelasjon = (relasjonsRolleType: RelasjonsRolleType): ReactElement => {
  if (relasjonsRolleType === 'MORA' || relasjonsRolleType === 'MMOR') {
    return <FigureOutwardFillIcon width={20} height={20} color="var(--ax-text-danger-decoration)" />;
  }
  if (relasjonsRolleType === 'FARA') {
    return <SilhouetteFillIcon width={20} height={20} color="var(--ax-text-accent-decoration)" />;
  }
  return <FigureCombinationFillIcon width={20} height={20} color="var(--ax-text-neutral-decoration)" />;
};

interface Props {
  perioder: TidslinjePeriode[];
  valgtPeriode?: TidslinjePeriode;
  setPeriode: (periode?: TidslinjePeriode) => void;
  relasjonsRolleType: RelasjonsRolleType;
  relasjonsRolleTypeKodeverk: KodeverkMedNavn<RelasjonsRolleType>[];
}

/**
 * TilbakekrevingTimeLine
 *
 * Masserer data og populerer felten samt formatterar tidslinjen for tilbakekreving
 */
export const TilbakekrevingTimeline = ({
  perioder,
  valgtPeriode,
  setPeriode,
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
          icon={finnIkonGittRelasjon(relasjonsRolleType)}
        >
          {formatertePerioder.map(periode => (
            <Timeline.Period
              key={periode.id}
              start={dayjs(periode.fom).toDate()}
              end={dayjs(periode.tom).toDate()}
              status={periode.status}
              icon={PERIODE_STATUS_IKON_MAP[periode.status]}
              onSelectPeriod={() => velgPeriode(periode.id)}
              isActive={valgtPeriode?.id === periode.id}
              aria-controls="panel-tilbakekreving"
              id={periode.id.toString()}
            />
          ))}
        </Timeline.Row>
      </Timeline>
      <HStack justify="end">{controllerElement}</HStack>
    </VStack>
  );
};
