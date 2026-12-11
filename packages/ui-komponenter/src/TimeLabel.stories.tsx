import { RawIntlProvider } from 'react-intl';

import { createIntl } from '@navikt/ft-utils';

import preview from '../../internal/storybook/.storybook/preview';
import { TimeLabel } from './TimeLabel';

const intl = createIntl({});

const meta = preview.meta({
  component: TimeLabel,
});

export const VisTidslabel = meta.story(() => (
  <RawIntlProvider value={intl}>
    <TimeLabel dateTimeString="2020-08-02T00:54:25.455" />
  </RawIntlProvider>
));
