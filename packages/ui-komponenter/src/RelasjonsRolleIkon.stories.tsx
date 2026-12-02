import { Table } from '@navikt/ds-react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { alleKodeverk } from '@navikt/ft-frontend-storybook-utils';

import { RelasjonsRolleIkon } from './RelasjonsRolleIkon';

const roller = ['MORA', 'MMOR', 'FARA', 'EKTE', 'BARN', 'REPA', 'ANPA', '-', undefined] as const;

const meta = {
  component: RelasjonsRolleIkon,
  args: { fontSize: 24 },
  argTypes: {
    rolle: {
      control: {
        type: 'select',
        labels: {
          ...Object.fromEntries(alleKodeverk.RelasjonsRolleType.map(({ kode, navn }) => [kode, navn])),
          '-': 'Ukjent rolle',
          undefined: 'Mangler rolle',
        },
      },
      options: [...roller],
    },
    fontSize: { control: 'text' },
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

export const Barn: Story = {
  args: { rolle: 'BARN' },
};

export const Stor: Story = {
  args: { rolle: 'MORA', fontSize: 32 },
};

export const AlleRoller: Story = {
  render: ({ fontSize }) => (
    <Table size="small">
      <Table.Header>
        <Table.Row>
          <Table.HeaderCell scope="col">Relasjonsrolle</Table.HeaderCell>
          <Table.HeaderCell scope="col">Kode</Table.HeaderCell>
          <Table.HeaderCell scope="col">Ikon</Table.HeaderCell>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {roller.map(rolle => (
          <Table.Row key={rolle ?? 'mangler'}>
            <Table.HeaderCell scope="row">
              {rolle === undefined
                ? 'Mangler rolle'
                : (alleKodeverk.RelasjonsRolleType.find(({ kode }) => kode === rolle)?.navn ?? 'Ukjent rolle')}
            </Table.HeaderCell>
            <Table.DataCell>{rolle}</Table.DataCell>
            <Table.DataCell>
              <RelasjonsRolleIkon rolle={rolle} fontSize={fontSize} />
            </Table.DataCell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  ),
};
