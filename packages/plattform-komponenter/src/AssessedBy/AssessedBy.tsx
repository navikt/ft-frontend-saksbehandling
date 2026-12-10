import { use } from 'react';

import { PersonPencilFillIcon } from '@navikt/aksel-icons';
import { BodyShort } from '@navikt/ds-react';

import { createIntl, dateFormat } from '@navikt/ft-utils';

import { SaksbehandlernavnContext } from './SaksbehandlernavnContext';

import styles from './assessedBy.module.css';

import messages from '../../i18n/nb_NO.json';

const intl = createIntl(messages);

interface IAssessedByProps {
  date?: string;
  ident?: string;
}

/* For å få opp saksbehandlerens navn må sette saksbehandlernavn i SaksbehandlernavnContext.Provider
 */
export const AssessedBy = ({ ident, date }: IAssessedByProps) => {
  const saksbehandlernavn = use(SaksbehandlernavnContext);
  if (!ident) {
    return null;
  }
  const name = saksbehandlernavn[ident] ?? ident;
  const text = date
    ? intl.formatMessage({ id: 'AssessedBy.VurderingAvMedDato' }, { navn: name, dato: dateFormat(date) })
    : intl.formatMessage({ id: 'AssessedBy.VurderingAv' }, { navn: name });

  return (
    <div className={styles['assessed-by']}>
      <PersonPencilFillIcon height="1em" width="1em" aria-hidden />
      <BodyShort size="small">{text}</BodyShort>
    </div>
  );
};
