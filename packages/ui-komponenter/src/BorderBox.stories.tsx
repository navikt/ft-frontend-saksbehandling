import preview from '../../internal/storybook/.storybook/preview';
import { BorderBox } from './BorderBox';

const meta = preview.meta({
  component: BorderBox,
});

export const VisBoksDerEnIkkeHarFeil = meta.story(() => <BorderBox error={false}>Dette er en tekst</BorderBox>);

export const VisBoksDerEnHarFeil = meta.story(() => <BorderBox error>Dette er en tekst</BorderBox>);
