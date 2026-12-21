import { Fragment, type ReactNode } from 'react';

import { BodyShort, Heading, HStack, VStack } from '@navikt/ds-react';

import type { ReadOnlyVariant } from '../src/readOnlyVariant';

type Eksempel = {
  name: string;
  readOnly: boolean;
  disabled: boolean;
  readOnlyVariant?: ReadOnlyVariant;
  label: string;
  description: string;
};

const redigerbart: Eksempel = {
  name: 'editable',
  readOnly: false,
  disabled: false,
  label: 'Redigerbart',
  description: 'Bruk når saksbehandleren skal redigere verdien i en åpen behandling.',
};

const readonlyEksempler: Eksempel[] = [
  {
    name: 'field',
    readOnly: true,
    disabled: false,
    readOnlyVariant: 'text',
    label: 'Readonly som tekst',
    description:
      'Bruk unntaksvis når saken eller feltet er i lesemodus. Det gjelder for eksempel felt som ikke har vært redigerbare tidligere i behandlingen, ' +
      'eller verdier i en tabellcelle som kan redigeres ved overstyring eller når et aksjonspunkt behandles.',
  },
  {
    name: 'unlocked',
    readOnly: true,
    disabled: false,
    readOnlyVariant: 'input',
    label: 'Readonly som input uten lås (ny)',
    description:
      'Velg denne varianten som hovedregel for skrivebeskyttede felt. Bruk den når feltet har vært eller kan bli redigerbart, men ikke kan endres nå. ' +
      'For eksempel når en veileder ser på en åpen behandling, eller når aksjonspunktet er utført i en avsluttet behandling.',
  },
  {
    name: 'locked',
    readOnly: true,
    disabled: false,
    readOnlyVariant: 'input-locked',
    label: 'Readonly som input med lås (ny)',
    description:
      'Bruk unntaksvis når feltet er låst for redigering, mens andre felt i samme skjema fortsatt kan redigeres.',
  },
];

const deaktivert: Eksempel = {
  name: 'disabled',
  readOnly: false,
  disabled: true,
  label: 'Deaktivert',
  description:
    'Aksel fraråder å deaktivere felt. Velg heller en readonly-variant hvis saksbehandleren fortsatt trenger å lese verdien.',
};

const eksempler = [redigerbart, ...readonlyEksempler, deaktivert];
const listStyle = { margin: 0, paddingInlineStart: '1.25em' };

export const Feltvarianter = ({
  children,
}: {
  children: (felt: Omit<Eksempel, 'label' | 'description'>, label: string) => ReactNode;
}) => (
  <VStack gap="space-24">
    <HStack gap="space-24" align="start">
      {eksempler.map(({ name, label, readOnly, disabled, readOnlyVariant }) => (
        <Fragment key={name}>{children({ name, readOnly, disabled, readOnlyVariant }, label)}</Fragment>
      ))}
    </HStack>
    <VStack as="section" gap="space-12">
      <Heading level="2" size="small">
        Når skal du bruke de ulike variantene?
      </Heading>
      <VStack as="ul" gap="space-16" style={listStyle}>
        <Variantforklaring eksempel={redigerbart} />
        <li>
          <VStack gap="space-8">
            <BodyShort size="small" weight="semibold">
              Readonly <code>{'readOnly={true}'}</code>
            </BodyShort>
            <VStack as="ul" gap="space-12" style={listStyle}>
              {readonlyEksempler.map(eksempel => (
                <Variantforklaring key={eksempel.name} eksempel={eksempel} />
              ))}
            </VStack>
          </VStack>
        </li>
        <Variantforklaring eksempel={deaktivert} />
      </VStack>
    </VStack>
  </VStack>
);

const Variantforklaring = ({ eksempel: { label, description, readOnlyVariant, disabled } }: { eksempel: Eksempel }) => {
  const visningsprop = readOnlyVariant
    ? `readOnlyVariant="${readOnlyVariant}"`
    : disabled
      ? 'disabled={true}'
      : undefined;
  return (
    <li>
      <VStack gap="space-4">
        <BodyShort size="small" weight="semibold">
          {label}:
          {visningsprop && (
            <>
              {' '}
              <code style={{ overflowWrap: 'anywhere' }}>{visningsprop}</code>
            </>
          )}
        </BodyShort>
        <BodyShort size="small">{description}</BodyShort>
        {!visningsprop && (
          <BodyShort size="small" textColor="subtle">
            Ingen ekstra props.
          </BodyShort>
        )}
      </VStack>
    </li>
  );
};
