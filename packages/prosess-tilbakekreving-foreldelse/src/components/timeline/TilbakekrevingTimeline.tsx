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

import type { KodeverkMedNavn } from '../../types/kodeverkMedNavn';
import { RelasjonsRolleType } from '../../types/RelasjonsRolleType';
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

const finnIkonGittRelasjon = (relasjonsRolleType: string): ReactElement => {
  if (relasjonsRolleType === RelasjonsRolleType.MOR || relasjonsRolleType === RelasjonsRolleType.MEDMOR) {
    return <FigureOutwardFillIcon width={20} height={20} color="var(--ax-text-danger-decoration)" />;
  }
  if (relasjonsRolleType === RelasjonsRolleType.FAR) {
    return <SilhouetteFillIcon width={20} height={20} color="var(--ax-text-accent-decoration)" />;
  }
  return <FigureCombinationFillIcon width={20} height={20} color="var(--ax-text-neutral-decoration)" />;
};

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
          icon={finnIkonGittRelasjon(relasjonsRolleType)}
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
