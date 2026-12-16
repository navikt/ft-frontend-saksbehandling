import preview from '../../../internal/storybook/.storybook/preview';
import { rhfDecorator } from '../../.storybook/decorators';
import { Feltvarianter } from '../../.storybook/Feltvarianter';
import { RhfCheckbox } from './RhfCheckbox';

const meta = preview.meta({
  component: RhfCheckbox,
  tags: ['autodocs'],
  decorators: [rhfDecorator],
  args: {
    name: 'field',
    label: 'Label',
    control: undefined, // This will be provided by the decorator
    readOnly: false,
    disabled: false,
    hideLabel: false,
  },
});

export const Default = meta.story({
  args: {
    description: 'Dette er en checkbox',
  },
});

export const MedVerdi = meta.story({
  parameters: { defaultValues: { field: true } },
  args: {
    description: 'Dette er en checkbox der verdi er valgt',
  },
});

export const ReadOnly = meta.story({
  name: 'Feltvarianter',
  parameters: { defaultValues: { editable: true, field: true, unlocked: true, locked: true, disabled: true } },
  render: args => <Feltvarianter>{(felt, label) => <RhfCheckbox {...args} {...felt} label={label} />}</Feltvarianter>,
});
