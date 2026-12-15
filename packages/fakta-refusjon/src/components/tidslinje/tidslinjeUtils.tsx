import type { IntlShape } from 'react-intl';

import {
  CheckmarkCircleIcon,
  ExclamationmarkTriangleIcon,
  PersonPencilIcon,
  XMarkOctagonIcon,
} from '@navikt/aksel-icons';

import type { RefusjonsperiodeDto } from '../../types/dataTypes';

export const utledPeriodeIkon = (periode: RefusjonsperiodeDto, intl: IntlShape) => {
  if (periode.refusjonUtfall === 'AVSLÅTT') {
    return <XMarkOctagonIcon title={intl.formatMessage({ id: 'RefusjonskravOverstyring.AvslåttPeriode' })} />;
  }
  if (periode.overstyringÅrsak) {
    return <PersonPencilIcon title={intl.formatMessage({ id: 'RefusjonskravTabell.EndretAvSaksbehandler' })} />;
  }
  if (periode.refusjonUtfall === 'INNVILGET' && periode.refusjonPrMnd !== 0) {
    return <CheckmarkCircleIcon title={intl.formatMessage({ id: 'RefusjonsTidslinje.InnvilgetPeriode' })} />;
  }
  if (periode.refusjonUtfall === undefined) {
    return <ExclamationmarkTriangleIcon title={intl.formatMessage({ id: 'RefusjonsTidslinje.ManglerUtfall' })} />;
  }
  return undefined;
};

export const utledStatusLabel = (periode: RefusjonsperiodeDto, intl: IntlShape) => {
  if (periode.refusjonUtfall === 'AVSLÅTT') {
    return intl.formatMessage({ id: 'RefusjonskravOverstyring.AvslåttPeriode' });
  }

  if (periode.refusjonPrMnd === 0) {
    return intl.formatMessage({
      id: 'RefusjonsTidslinje.IngenRefusjon',
    });
  }

  if (periode.overstyringÅrsak) {
    return intl.formatMessage({ id: 'RefusjonskravTabell.Overstyrt' });
  }

  return intl.formatMessage({
    id: 'RefusjonsTidslinje.Refusjon',
  });
};

export const utledUtfallsFarge = (periode: RefusjonsperiodeDto) => {
  if (periode.refusjonUtfall === 'AVSLÅTT') {
    return 'danger';
  }
  if (periode.refusjonUtfall === 'INNVILGET' && periode.refusjonPrMnd === 0) {
    return 'neutral';
  }
  if (periode.overstyringÅrsak) {
    return 'info';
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
