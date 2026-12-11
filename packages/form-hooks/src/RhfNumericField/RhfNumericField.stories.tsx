import preview from '../../../internal/storybook/.storybook/preview';
import { rhfDecorator } from '../../.storybook/decorators';
import { RhfNumericField } from './RhfNumericField';

const meta = preview.meta({
  component: RhfNumericField,
  tags: ['autodocs'],
  decorators: [rhfDecorator],
  args: {
    label: 'Label',
    hideLabel: false,
    name: 'field',
    control: undefined, // This will be provided by the decorator
    readOnly: false,
    isEdited: false,
    disabled: false,
    forceTwoDecimalDigits: false,
  },
});

export const Default = meta.story({
  args: {
    description: 'Dette er et nummerfelt',
    forceTwoDecimalDigits: true,
  },
});

export const MedVerdi = meta.story({
  parameters: { defaultValues: { field: 45.1 } },
  args: {
    description: 'Dette er et nummerfelt der verdi er valgt',
  },
});

export const ReadOnly = meta.story({
  parameters: { defaultValues: { field: 45.1 } },
  args: {
    description: 'Dette er et nummerfelt som er readonly',
    readOnly: true,
  },
});

export const MedValidering = meta.story({
  args: {
    forceTwoDecimalDigits: true,
    validate: [(value: string) => (value ? undefined : 'Skriv inn et tall')],
  },
});
