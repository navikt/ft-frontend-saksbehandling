import { getIntlDecorator } from '@navikt/ft-frontend-storybook-utils';

import preview from '../../internal/storybook/.storybook/preview';
import { DateLabel } from './DateLabel';

const withIntl = getIntlDecorator({
  'OkAvbrytModal.Ok': 'Ok',
  'OkAvbrytModal.Avbryt': 'Avbryt',
  'Test.Test': 'Dette er ein test',
});

const meta = preview.meta({
  component: DateLabel,
  decorators: [withIntl],
  argTypes: {
    year: { control: 'radio', options: ['numeric', '2-digit', undefined] },
    month: { control: 'radio', options: ['numeric', '2-digit', 'long', 'short', 'narrow', undefined] },
    day: { control: 'radio', options: ['numeric', '2-digit', undefined] },
    dateString: { control: 'date' },
  },
  args: {
    dateString: '2017-10-02',
  },
});

export const Default = meta.story();

export const MedTilpassetUtrykk = meta.story({
  args: {
    day: 'numeric',
    month: 'long',
    year: '2-digit',
  },
});
