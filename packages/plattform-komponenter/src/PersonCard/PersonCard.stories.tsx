import { HStack, Tag } from '@navikt/ds-react';

import preview from '../../../internal/storybook/.storybook/preview';
import { EmptyPersonCard } from './EmptyPersonCard';
import { PersonCard } from './PersonCard';

import '@navikt/ft-ui-komponenter/dist/style.css';

const meta = preview.meta({
  component: PersonCard,
  args: {
    name: 'Ekstremt Langt Navn Navnesen For Å Teste Hva Som Skjer Med Brytningen',
    fodselsnummer: '01019541978',
    gender: 'K',
    url: '#',
  },
});

export const MedMenyOgAlder = meta.story({
  args: {
    isActive: true,
    showPersonAge: true,
    renderMenuContent: () => (
      <div>
        <p>Hei</p>
      </div>
    ),
  },
});

export const FlereVedSiden = meta.story({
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
});

export const VoksenKvinne = meta.story({
  args: { name: 'Voksen Kvinne', gender: 'K', fodselsnummer: '12345612345' },
});

export const VoksenMann = meta.story({
  args: { name: 'Voksen Mann', gender: 'M', fodselsnummer: '12345612345' },
});

export const NøytralVoksen = meta.story({
  args: { name: 'Nøytral Voksen', gender: '-', fodselsnummer: '12345612345' },
});

export const Barn = meta.story({
  args: {
    name: 'Barn Barnesen',
    gender: '-',
    isChild: true,
    childAge: '4 mnd',
    fodselsnummer: '1',
    url: undefined,
  },
});

export const MedLabel = meta.story({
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
});

export const Tom = meta.story({
  render: () => <EmptyPersonCard namePlaceholder="Ukjent navn, mangler norsk id-nr" />,
});
