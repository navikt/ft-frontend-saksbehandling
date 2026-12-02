import { HStack, Tag } from '@navikt/ds-react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { EmptyPersonCard } from './EmptyPersonCard';
import { PersonCard } from './PersonCard';

import '@navikt/ft-ui-komponenter/dist/style.css';

const meta = {
  component: PersonCard,
  args: {
    name: 'Ekstremt Langt Navn Navnesen For Å Teste Hva Som Skjer Med Brytningen',
    fodselsnummer: '01019541978',
    gender: 'K',
    url: '#',
  },
} satisfies Meta<typeof PersonCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MedMenyOgAlder: Story = {
  args: {
    isActive: true,
    showPersonAge: true,
    renderMenuContent: () => (
      <div>
        <p>Hei</p>
      </div>
    ),
  },
};

export const FlereVedSiden: Story = {
  render: () => (
    <HStack wrap={false}>
      <PersonCard
        name="Ekstremt Langt Navn Navnesen For Å Teste Hva Som Skjer Med Brytningen"
        gender="K"
        fodselsnummer="12345612345"
        url="#"
        isActive
      />
      <PersonCard name="Voksen Mann" gender="M" fodselsnummer="12345612345" url="#" />
    </HStack>
  ),
};

export const VoksenKvinne: Story = {
  args: { name: 'Voksen Kvinne', gender: 'K', fodselsnummer: '12345612345' },
};

export const VoksenMann: Story = {
  args: { name: 'Voksen Mann', gender: 'M', fodselsnummer: '12345612345' },
};

export const NøytralVoksen: Story = {
  args: { name: 'Nøytral Voksen', gender: '-', fodselsnummer: '12345612345' },
};

export const Barn: Story = {
  args: {
    name: 'Barn Barnesen',
    gender: '-',
    isChild: true,
    childAge: '4 mnd',
    fodselsnummer: '1',
    url: undefined,
  },
};

export const MedLabel: Story = {
  args: {
    name: 'Pest Tersonsen',
    gender: 'K',
    fodselsnummer: '12345612346',
    url: undefined,
    renderLabelContent: () => (
      <Tag data-color="neutral" variant="outline" size="small">
        Under 18
      </Tag>
    ),
  },
};

export const Tom: Story = {
  render: () => <EmptyPersonCard namePlaceholder="Ukjent navn, mangler norsk id-nr" />,
};
