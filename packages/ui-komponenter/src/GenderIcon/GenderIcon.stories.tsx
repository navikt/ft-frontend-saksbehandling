import type { Meta, StoryObj } from '@storybook/react-vite';

import { GenderIcon } from './GenderIcon';

const meta = {
  component: GenderIcon,
  args: { gender: 'K', size: 'medium' },
  argTypes: {
    gender: { control: 'select', options: ['K', 'M', '-'] },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
    fontSize: { control: 'text' },
  },
} satisfies Meta<typeof GenderIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Kvinne: Story = {};

export const Mann: Story = {
  args: { gender: 'M' },
};

export const Ukjent: Story = {
  args: { gender: '-' },
};

export const Barn: Story = {
  args: { gender: '-', isChild: true },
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
