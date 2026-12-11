import preview from '../../internal/storybook/.storybook/preview';
import { BeløpLabel } from './BeløpLabel';

const meta = preview.meta({
  component: BeløpLabel,
  args: {
    beløp: 12345678,
  },
});

export const Default = meta.story({
  args: {},
});

export const MedAvrundetDesimal = meta.story({
  args: {
    beløp: 2345678.359999,
  },
});

export const MedAvrundetNagativDesimal = meta.story({
  args: {
    beløp: '-96164.456',
  },
});

export const MedKroner = meta.story({
  args: {
    kr: true,
  },
});

export const NoBeløp = meta.story({
  args: {
    beløp: undefined,
    kr: true,
  },
});
export const RødFargeBeløp = meta.story({
  args: {
    beløp: 0,
    kr: false,
    rød: true,
  },
});
