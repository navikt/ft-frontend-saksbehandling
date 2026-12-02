import { Table } from '@navikt/ds-react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { alleKodeverk } from '@navikt/ft-frontend-storybook-utils';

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

export const AlleRoller: Story = {
  args: { size: 'small' },
  parameters: { controls: { include: ['size', 'fontSize'] } },
  render: ({ size, fontSize }) => (
    <Table size="small">
      <Table.Header>
        <Table.Row>
          <Table.HeaderCell scope="col">Relasjonsrolle</Table.HeaderCell>
          <Table.HeaderCell scope="col">Kode</Table.HeaderCell>
          <Table.HeaderCell scope="col">Ikon</Table.HeaderCell>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {[
          { kode: 'MORA', gender: Gender.female },
          { kode: 'MMOR', gender: Gender.female },
          { kode: 'FARA', gender: Gender.male },
          { kode: 'EKTE', gender: Gender.unknown },
          { kode: 'BARN', gender: Gender.unknown },
          { kode: 'REPA', gender: Gender.unknown },
          { kode: 'ANPA', gender: Gender.unknown },
          { kode: '-', gender: Gender.unknown },
          { kode: undefined, gender: Gender.unknown },
        ].map(({ kode, gender }) => (
          <Table.Row key={kode ?? 'mangler'}>
            <Table.HeaderCell scope="row">
              {kode === undefined
                ? 'Mangler rolle'
                : (alleKodeverk.RelasjonsRolleType.find(rolle => rolle.kode === kode)?.navn ?? 'Ukjent rolle')}
            </Table.HeaderCell>
            <Table.DataCell>{kode}</Table.DataCell>
            <Table.DataCell>
              <GenderIcon aria-hidden gender={gender} isChild={kode === 'BARN'} size={size} fontSize={fontSize} />
            </Table.DataCell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  ),
};
