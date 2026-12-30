import preview from '../../../internal/storybook/.storybook/preview';
import { rhfDecorator } from '../../.storybook/decorators';
import { Feltvarianter } from '../../.storybook/Feltvarianter';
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
  name: 'Feltvarianter',
  parameters: {
    defaultValues: {
      editable: 'Hei hei',
      field: 'Hei hei',
      unlocked: 'Hei hei',
      locked: 'Hei hei',
      disabled: 'Hei hei',
    },
  },
  render: args => <Feltvarianter>{(felt, label) => <RhfTextField {...args} {...felt} label={label} />}</Feltvarianter>,
});

export const Høyrestilt = meta.story({
  parameters: MedVerdi.input.parameters,
  args: {
    ...MedVerdi.input.args,
    align: 'right',
  },
});
