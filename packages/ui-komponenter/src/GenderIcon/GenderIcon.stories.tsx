import preview from '../../../internal/storybook/.storybook/preview';
import { GenderIcon } from './GenderIcon';

const meta = preview.meta({
  component: GenderIcon,
  args: { gender: 'K', size: 'medium' },
  argTypes: {
    gender: { control: 'select', options: ['K', 'M', '-'] },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
  },
});

export const Kvinne = meta.story();

export const Mann = meta.story({
  args: { gender: 'M' },
});

export const Ukjent = meta.story({
  args: { gender: '-' },
});

export const Barn = meta.story({
  args: { gender: '-', isChild: true },
});

export const Liten = meta.story({
  args: { size: 'small' },
});

export const Middels = meta.story({
  args: { size: 'medium' },
});

export const Stor = meta.story({
  args: { size: 'large' },
});
