import preview from '../../../internal/storybook/.storybook/preview';
import { rhfDecorator } from '../../.storybook/decorators';
import { ReadOnlyEksempler } from '../../.storybook/ReadOnlyEksempler';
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
  parameters: { defaultValues: { field: true } },
  args: {
    description: 'Dette er en checkbox som er readonly',
    readOnly: true,
  },
});

export const ReadOnlyVarianter = meta.story({
  parameters: { defaultValues: { field: true, unlocked: true, locked: true } },
  args: { readOnly: true },
  render: args => (
    <ReadOnlyEksempler>{(felt, label) => <RhfCheckbox {...args} {...felt} label={label} />}</ReadOnlyEksempler>
  ),
});
