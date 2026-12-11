import { RawIntlProvider } from 'react-intl';

import { createIntl } from '@navikt/ft-utils';

import preview from '../../internal/storybook/.storybook/preview';
import { DateTimeLabel } from './DateTimeLabel';

const intl = createIntl({});

const meta = preview.meta({
  component: DateTimeLabel,
  decorators: Story => (
    <RawIntlProvider value={intl}>
      <Story />
    </RawIntlProvider>
  ),
  argTypes: {
    year: { control: 'radio', options: ['numeric', '2-digit', undefined] },
    month: { control: 'radio', options: ['numeric', '2-digit', 'long', 'short', 'narrow', undefined] },
    day: { control: 'radio', options: ['numeric', '2-digit', undefined] },
    hour: { control: 'radio', options: ['numeric', '2-digit', undefined] },
    minute: { control: 'radio', options: ['numeric', '2-digit', undefined] },
    second: { control: 'radio', options: ['numeric', '2-digit', undefined] },
    dateTimeString: { control: 'date' },
  },
  args: {
    dateTimeString: '2024-05-02T09:54:21',
  },
});

export const Default = meta.story();

export const MedTilpassetUtrykk = meta.story({
  args: {
    separator: 'kl',
    day: 'numeric',
    month: 'long',
    year: '2-digit',
    second: '2-digit',
  },
});
