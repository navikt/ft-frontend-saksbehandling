import { action } from 'storybook/actions';

import preview from '../../internal/storybook/.storybook/preview';
import { OkAvbrytModal } from './OkAvbrytModal';

const meta = preview.meta({
  component: OkAvbrytModal,
});

export const Default = meta.story({
  args: {
    text: 'Dette er ein test',
    showModal: true,
    submit: action('submit'),
    cancel: action('cancel'),
  },
});
