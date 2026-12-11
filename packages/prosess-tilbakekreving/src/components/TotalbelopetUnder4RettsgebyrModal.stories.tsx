import { action } from 'storybook/actions';

import { getIntlDecorator } from '@navikt/ft-frontend-storybook-utils';

import preview from '../../../internal/storybook/.storybook/preview';
import { TotalbelopetUnder4RettsgebyrModal } from './TotalbelopetUnder4RettsgebyrModal';

import messages from '../../i18n/nb_NO.json';

const withIntl = getIntlDecorator(messages);

const meta = preview.meta({
  component: TotalbelopetUnder4RettsgebyrModal,
  args: {
    submit: action('onSubmit'),
    showModal: true,
  },
  decorators: [withIntl],
});

export const Default = meta.story();
