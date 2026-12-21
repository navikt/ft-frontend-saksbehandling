import preview from '../../../internal/storybook/.storybook/preview';
import { rhfDecorator } from '../../.storybook/decorators';
import { Feltvarianter } from '../../.storybook/Feltvarianter';
import { RhfTextarea } from './RhfTextarea';

const meta = preview.meta({
  component: RhfTextarea,
  tags: ['autodocs'],
  decorators: [rhfDecorator],
  args: {
    name: 'field',
    label: 'Label',
    control: undefined, // This will be provided by the decorator
    readOnly: false,
    isEdited: false,
    disabled: false,
    hideLabel: false,
  },
});

export const Default = meta.story({
  args: {
    description: 'Dette er et tekstfelt',
  },
});

export const MedVerdi = meta.story({
  parameters: {
    defaultValues: {
      field: 'Ein tekst med linjeskift.\nNeste linje, så to linjeskift.\n\nSå tre linjeskift.\n\n\nSiste linje',
    },
  },
  args: {
    description: 'Dette er et tekstfelt der verdi er valgt',
  },
});

export const ReadOnly = meta.story({
  name: 'Feltvarianter',
  parameters: {
    defaultValues: {
      editable: 'Første linje.\nAndre linje.',
      field: 'Første linje.\nAndre linje.',
      unlocked: 'Første linje.\nAndre linje.',
      locked: 'Første linje.\nAndre linje.',
      disabled: 'Første linje.\nAndre linje.',
    },
  },
  render: args => <Feltvarianter>{(felt, label) => <RhfTextarea {...args} {...felt} label={label} />}</Feltvarianter>,
});

export const MedMaxLength = meta.story({
  args: {
    description: 'Dette er et tekstfelt med maks lengde',
    maxLength: 50,
  },
});

export const MedMBadge = meta.story({
  args: {
    description: 'Dette er et tekstfelt med badge',
    badges: [
      {
        type: 'warning',
        titleText: 'Dette er en test',
      },
    ],
  },
});
