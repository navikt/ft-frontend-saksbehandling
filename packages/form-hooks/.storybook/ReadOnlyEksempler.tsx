import { Fragment, type ReactNode } from 'react';

import { HStack } from '@navikt/ds-react';

const eksempler = [
  { name: 'field', readOnlyVariant: undefined, label: 'Dagens visning' },
  { name: 'unlocked', readOnlyVariant: 'unlocked', label: 'Midlertidig skrivebeskyttet' },
  { name: 'locked', readOnlyVariant: 'locked', label: 'Låst for redigering' },
] as const;

type Eksempel = (typeof eksempler)[number];

export const ReadOnlyEksempler = ({
  children,
}: {
  children: (felt: Omit<Eksempel, 'label'>, label: string) => ReactNode;
}) => (
  <HStack gap="space-24" align="start">
    {eksempler.map(({ label, ...felt }) => (
      <Fragment key={felt.name}>{children(felt, label)}</Fragment>
    ))}
  </HStack>
);
