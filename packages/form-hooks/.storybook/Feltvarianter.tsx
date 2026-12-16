import { Fragment, type ReactNode } from 'react';

import { BodyShort, Heading, HStack, VStack } from '@navikt/ds-react';

import type { ReadOnlyVariant } from '../src/readOnlyVariant';

type Eksempel = {
  name: string;
  readOnly: boolean;
  disabled: boolean;
  readOnlyVariant?: ReadOnlyVariant;
  showLockIcon?: boolean;
  label: string;
  description: string;
};

const eksempler: Eksempel[] = [
  {
    name: 'editable',
    readOnly: false,
    disabled: false,
    label: 'Redigerbart',
    description: 'Bruk når saksbehandleren skal fylle ut eller endre verdien.',
  },
  {
    name: 'field',
    readOnly: true,
    disabled: false,
    readOnlyVariant: 'text',
    label: 'Readonly som tekst',
    description: 'Bruk når saksbehandleren bare trenger å lese verdien.',
  },
  {
    name: 'unlocked',
    readOnly: true,
    disabled: false,
    readOnlyVariant: 'input',
    label: 'Readonly som input uten lås',
    description: 'Bruk når feltet har vært eller kan bli redigerbart, men ikke kan endres nå.',
  },
  {
    name: 'locked',
    readOnly: true,
    disabled: false,
    readOnlyVariant: 'input',
    showLockIcon: true,
    label: 'Readonly som input med lås',
    description: 'Bruk når det skal være tydelig at feltet er låst for redigering.',
  },
  {
    name: 'disabled',
    readOnly: false,
    disabled: true,
    label: 'Deaktivert',
    description:
      'Aksel fraråder å deaktivere felt. Velg heller en readonly-variant hvis saksbehandleren fortsatt trenger å lese verdien.',
  },
];

export const Feltvarianter = ({
  children,
}: {
  children: (felt: Omit<Eksempel, 'label' | 'description'>, label: string) => ReactNode;
}) => (
  <VStack gap="space-24">
    <HStack gap="space-24" align="start">
      {eksempler.map(({ name, label, readOnly, disabled, readOnlyVariant, showLockIcon }) => (
        <Fragment key={name}>{children({ name, readOnly, disabled, readOnlyVariant, showLockIcon }, label)}</Fragment>
      ))}
    </HStack>
    <section>
      <Heading level="2" size="small">
        Når skal du bruke de ulike variantene?
      </Heading>
      <ul>
        {eksempler.map(({ name, label, description }) => (
          <BodyShort as="li" key={name} size="small">
            <strong>{label}:</strong> {description}
          </BodyShort>
        ))}
      </ul>
    </section>
  </VStack>
);
