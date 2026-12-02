import type { Meta, StoryObj } from '@storybook/react-vite';

import { RelasjonsRolleIkon } from './RelasjonsRolleIkon';

const roller = ['MORA', 'MMOR', 'FARA', 'EKTE', 'BARN', 'REPA', 'ANPA', '-', undefined] as const;

const meta = {
  component: RelasjonsRolleIkon,
  argTypes: {
    rolle: {
      control: 'select',
      options: [...roller],
    },
  },
} satisfies Meta<typeof RelasjonsRolleIkon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Mor: Story = {
  args: { rolle: 'MORA' },
};

export const Far: Story = {
  args: { rolle: 'FARA' },
};

export const Medmor: Story = {
  args: { rolle: 'MMOR' },
};

export const AlleRoller = () => (
  <table>
    <thead>
      <tr>
        <th>Relasjonsrolle</th>
        <th>Ikon</th>
      </tr>
    </thead>
    <tbody>
      {roller.map(rolle => (
        <tr key={rolle ?? 'mangler'}>
          <td>{rolle ?? 'Mangler rolle'}</td>
          <td>
            <RelasjonsRolleIkon rolle={rolle} />
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);
