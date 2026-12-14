import { FormattedMessage, IntlProvider } from 'react-intl';

import { Heading, VStack } from '@navikt/ds-react';

import { RefusjonsTidslinje, type RefusjonsTidslinjeProps } from '@navikt/ft-fakta-refusjon/tidslinje';

import messages from '../i18n/nb_NO.json';

export type FaktaRefusjonsfristIndexProps = RefusjonsTidslinjeProps;

export const FaktaRefusjonsfristIndex = (props: FaktaRefusjonsfristIndexProps) => (
  <IntlProvider locale="nb-NO" messages={messages}>
    <VStack gap="space-20">
      <Heading size="small" level="2">
        <FormattedMessage id="FaktaRefusjonsfrist.Overskrift" />
      </Heading>
      {props.refusjonsandeler.length > 0 && <RefusjonsTidslinje {...props} />}
    </VStack>
  </IntlProvider>
);
