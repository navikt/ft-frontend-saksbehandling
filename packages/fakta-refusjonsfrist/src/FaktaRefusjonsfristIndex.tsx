import { FormattedMessage, RawIntlProvider } from 'react-intl';

import { Heading, VStack } from '@navikt/ds-react';

import { RefusjonsTidslinje, type RefusjonsTidslinjeProps } from '@navikt/ft-fakta-refusjon/tidslinje';
import { createIntl } from '@navikt/ft-utils';

import messages from '../i18n/nb_NO.json';

const intl = createIntl(messages);

export type FaktaRefusjonsfristIndexProps = RefusjonsTidslinjeProps;

export const FaktaRefusjonsfristIndex = ({
  refusjonsandeler,
  formaterArbeidsgiverNavn,
  onSelectAndel,
  truncate,
}: FaktaRefusjonsfristIndexProps) => (
  <RawIntlProvider value={intl}>
    <VStack gap="space-20">
      <Heading size="small" level="2">
        <FormattedMessage id="FaktaRefusjonsfrist.Overskrift" />
      </Heading>
      {refusjonsandeler.length > 0 && (
        <RefusjonsTidslinje
          refusjonsandeler={refusjonsandeler}
          formaterArbeidsgiverNavn={formaterArbeidsgiverNavn}
          onSelectAndel={onSelectAndel}
          truncate={truncate}
        />
      )}
    </VStack>
  </RawIntlProvider>
);
