import preview from '../../internal/storybook/.storybook/preview';
import { FadingPanel } from './FadingPanel';

const meta = preview.meta({
  component: FadingPanel,
});

export const VisPanel = meta.story(() => <FadingPanel withoutTopMargin>Dette er en tekst</FadingPanel>);
