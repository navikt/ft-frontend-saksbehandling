import type { Meta, StoryObj } from '@storybook/react-vite';

import { Gender } from './Gender';
import { GenderIcon } from './GenderIcon';

const meta = {
  component: GenderIcon,
  args: { gender: Gender.female, size: 'medium' },
  argTypes: {
    gender: { control: 'select', options: Object.values(Gender) },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
    fontSize: { control: 'text' },
  },
} satisfies Meta<typeof GenderIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Kvinne: Story = {};

export const Mann: Story = {
  args: { gender: Gender.male },
};

export const Ukjent: Story = {
  args: { gender: Gender.unknown },
};

export const Barn: Story = {
  args: { gender: Gender.unknown, isChild: true },
};

export const Liten: Story = {
  args: { size: 'small' },
};

export const Middels: Story = {
  args: { size: 'medium' },
};

export const Stor: Story = {
  args: { size: 'large' },
};
