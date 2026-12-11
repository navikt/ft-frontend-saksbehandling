import { RawIntlProvider } from 'react-intl';

import { createIntl } from '@navikt/ft-utils';

import preview from '../../internal/storybook/.storybook/preview';
import { PeriodLabel } from './PeriodLabel';

const intl = createIntl({});

const meta = preview.meta({
  component: PeriodLabel,
});

export const VisPeriodelabel = meta.story(() => (
  <RawIntlProvider value={intl}>
    <PeriodLabel dateStringFom="2020-01-02" dateStringTom="2020-01-04" />
  </RawIntlProvider>
));

export const VisPeriodelabelTilDagensDato = meta.story(() => (
  <RawIntlProvider value={intl}>
    <PeriodLabel dateStringFom="2020-01-02" showTodayString />
  </RawIntlProvider>
));
