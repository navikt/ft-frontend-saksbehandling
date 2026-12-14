import { Checkbox } from '@navikt/ds-react';

import preview from '../../../internal/storybook/.storybook/preview';
import { rhfDecorator } from '../../.storybook/decorators';
import { ReadOnlyEksempler } from '../../.storybook/ReadOnlyEksempler';
import { RhfCheckboxGroup } from './RhfCheckboxGroup';

const meta = preview.meta({
  component: RhfCheckboxGroup,
  tags: ['autodocs'],
  args: {
    name: 'field',
    legend: 'Legend',
    readOnly: false,
    isEdited: false,
    disabled: false,
    hideLegend: false,
    control: undefined,
    children: [
      <Checkbox key="verdi1" value="verdi1">
        Verdi 1
      </Checkbox>,
      <Checkbox key="verdi2" value="verdi2">
        Verdi 2
      </Checkbox>,
      <Checkbox key="verdi3" value="verdi3">
        Verdi 3
      </Checkbox>,
    ],
  },
  decorators: [rhfDecorator],
});

export const Default = meta.story({
  args: {
    description: 'Dette er en beskrivelse',
  },
});

export const MedVerdi = meta.story({
  parameters: { defaultValues: { field: ['verdi1', 'verdi3'] } },
  args: {
    description: 'Dette er en checkboxpanel der verdi er valgt',
  },
});

export const ReadOnlyMedOverstyrtMarkering = meta.story({
  parameters: { defaultValues: { field: ['verdi1', 'verdi3'] } },
  args: {
    readOnly: true,
    isEdited: true,
    description: 'Dette er en readonly checkboxpanel med overstyrt markering',
  },
});

export const ReadOnlyVarianter = meta.story({
  parameters: {
    defaultValues: { field: ['verdi1', 'verdi3'], unlocked: ['verdi1', 'verdi3'], locked: ['verdi1', 'verdi3'] },
  },
  args: { readOnly: true },
  render: args => (
    <ReadOnlyEksempler>{(felt, legend) => <RhfCheckboxGroup {...args} {...felt} legend={legend} />}</ReadOnlyEksempler>
  ),
});

export const MedValidering = meta.story({
  args: {
    description: 'Dette er en checkboks med validering',
    validate: [checkedElements => (checkedElements?.length ? undefined : 'Velg minst  ett element')],
    children: [
      <Checkbox key="deaktivert" value="deaktivert" disabled>
        Deaktivert
      </Checkbox>,
      <Checkbox key="verdi" value="verdi">
        Verdi
      </Checkbox>,
    ],
  },
});
