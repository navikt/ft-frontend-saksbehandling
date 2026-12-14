import preview from '../../../internal/storybook/.storybook/preview';
import { rhfDecorator } from '../../.storybook/decorators';
import { ReadOnlyEksempler } from '../../.storybook/ReadOnlyEksempler';
import { RhfTextField } from './RhfTextField';

const meta = preview.meta({
  component: RhfTextField,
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
    align: undefined,
  },
});

export const Default = meta.story({
  args: {
    description: 'Dette er et inputfelt',
  },
});

export const MedVerdi = meta.story({
  parameters: { defaultValues: { field: 'Hei hei' } },
  args: {
    description: 'Dette er et inputfelt der verdi er valgt',
  },
});

export const ReadOnly = meta.story({
  parameters: MedVerdi.input.parameters,
  args: {
    description: 'Dette er et inputfelt som er readonly',
    readOnly: true,
  },
});

export const ReadOnlyVarianter = meta.story({
  parameters: { defaultValues: { field: 'Hei hei', unlocked: 'Hei hei', locked: 'Hei hei' } },
  args: { readOnly: true },
  render: args => (
    <ReadOnlyEksempler>{(felt, label) => <RhfTextField {...args} {...felt} label={label} />}</ReadOnlyEksempler>
  ),
});

export const Høyrestilt = meta.story({
  parameters: MedVerdi.input.parameters,
  args: {
    ...MedVerdi.input.args,
    align: 'right',
  },
});
