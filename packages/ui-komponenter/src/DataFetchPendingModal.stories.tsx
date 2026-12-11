import type { ReactRenderer } from '@storybook/react-vite';
import type { DecoratorFunction } from 'storybook/internal/types';

import { getIntlDecorator } from '@navikt/ft-frontend-storybook-utils';

import preview from '../../internal/storybook/.storybook/preview';
import { DataFetchPendingModal } from './DataFetchPendingModal';

const withIntl = getIntlDecorator({
  'DataFetchPendingModal.LosningenJobberMedBehandlingen': 'Løsningen jobber med behandlingen...',
});

const withWidth: DecoratorFunction<ReactRenderer> = Story => (
  <div style={{ width: '200px' }}>
    <Story />
  </div>
);

const meta = preview.meta({
  component: DataFetchPendingModal,
  decorators: [withWidth, withIntl],
});

export const Default = meta.story({
  args: {
    pendingMessage: 'Henting av data pågår',
  },
});
