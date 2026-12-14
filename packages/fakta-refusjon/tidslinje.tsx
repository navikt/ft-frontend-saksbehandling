import { RawIntlProvider } from 'react-intl';

import { createIntl } from '@navikt/ft-utils';

import {
  RefusjonsTidslinje as RefusjonsTidslinjeInnhold,
  type RefusjonsTidslinjeProps,
} from './src/components/tidslinje/RefusjonsTidslinje';

import messages from './i18n/tidslinje/nb_NO.json';

export type { RefusjonsTidslinjeProps };
export type {
  RefusjonsandelDto,
  RefusjonsperiodeDto,
  RefusjonKilde,
  RefusjonUtfall,
  RefusjonUtfallÅrsak,
} from './src/types/dataTypes';

const intl = createIntl(messages);

export const RefusjonsTidslinje = ({
  refusjonsandeler,
  formaterArbeidsgiverNavn,
  onSelectAndel,
  truncate,
}: RefusjonsTidslinjeProps) => (
  <RawIntlProvider value={intl}>
    <RefusjonsTidslinjeInnhold
      refusjonsandeler={refusjonsandeler}
      formaterArbeidsgiverNavn={formaterArbeidsgiverNavn}
      onSelectAndel={onSelectAndel}
      truncate={truncate}
    />
  </RawIntlProvider>
);
