import preview from '../../../internal/storybook/.storybook/preview';
import { rhfDecorator } from '../../.storybook/decorators';
import { ReadOnlyEksempler } from '../../.storybook/ReadOnlyEksempler';
import { RhfSelect } from './RhfSelect';

const meta = preview.meta({
  component: RhfSelect,
  tags: ['autodocs'],
  decorators: [rhfDecorator],
  args: {
    label: 'Label',
    name: 'field',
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
    description: 'Dette er en dropdown',
    selectValues: [
      <option value="value1" key="1">
        Test 1
      </option>,
      <option value="value2" key="2">
        Test 2
      </option>,
    ],
  },
});

export const MedVerdi = meta.story({
  parameters: { defaultValues: { field: 'value3' } },
  args: {
    description: 'Dette er en dropdown der verdi er valgt',
    selectValues: [
      <option value="value3" key="1">
        Test 3
      </option>,
      <option value="value4" key="2">
        Test 4
      </option>,
    ],
  },
});

export const ReadOnly = meta.story({
  parameters: MedVerdi.input.parameters,
  args: {
    description: 'Dette er en dropdown som er readonly',
    readOnly: true,
    selectValues: [
      <option value="value3" key="1">
        Test 3
      </option>,
      <option value="value4" key="2">
        Test 4
      </option>,
    ],
  },
});

export const ReadOnlyVarianter = meta.story({
  parameters: { defaultValues: { field: 'value3', unlocked: 'value3', locked: 'value3' } },
  args: { readOnly: true, selectValues: MedVerdi.input.args.selectValues },
  render: args => (
    <ReadOnlyEksempler>{(felt, label) => <RhfSelect {...args} {...felt} label={label} />}</ReadOnlyEksempler>
  ),
});

export const Høyrestilt = meta.story({
  parameters: MedVerdi.input.parameters,
  args: {
    ...MedVerdi.input.args,
    align: 'right',
  },
});

export const Deaktivert = meta.story({
  parameters: MedVerdi.input.parameters,
  args: {
    ...MedVerdi.input.args,
    description: 'Dette er en dropdown som er deaktivert',
    disabled: true,
  },
});

export const MedValidering = meta.story({
  args: {
    ...Default.input.args,
    validate: [value => (value ? undefined : 'Velg en verdi')],
  },
});
