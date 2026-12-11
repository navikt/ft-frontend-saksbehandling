import preview from '../../internal/storybook/.storybook/preview';
import { LabelWithHeader } from './LabelWithHeader';

const meta = preview.meta({
  component: LabelWithHeader,
});

export const Default = meta.story(() => (
  <LabelWithHeader header="Dette er en header" texts={['Dette er tekst 1', 'Dette er tekst 2']} />
));
