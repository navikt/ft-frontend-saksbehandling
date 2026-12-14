import { FormattedMessage, IntlProvider } from 'react-intl';

import { Heading } from '@navikt/ds-react';

import messages from '../i18n/nb_NO.json';

export const FaktaRefusjonsfristIndex = () => (
  <IntlProvider locale="nb-NO" messages={messages}>
    <Heading size="small" level="2">
      <FormattedMessage id="FaktaRefusjonsfrist.Overskrift" />
    </Heading>
  </IntlProvider>
);
