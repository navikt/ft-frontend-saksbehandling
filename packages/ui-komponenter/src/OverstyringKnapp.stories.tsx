import preview from '../../internal/storybook/.storybook/preview';
import { OverstyringKnapp } from './OverstyringKnapp';

const meta = preview.meta({
  component: OverstyringKnapp,
});

export const VisDefaultOverstyringsknapp = meta.story(() => <OverstyringKnapp />);

export const VisOverstyringsknappNårOverstyrt = meta.story(() => <OverstyringKnapp erOverstyrt />);
