import preview from '../../internal/storybook/.storybook/preview';
import { ArrowBox } from './ArrowBox';

const meta = preview.meta({
  component: ArrowBox,
});

export const MedPilPåToppen = meta.story(() => (
  <div style={{ width: '200px' }}>
    <ArrowBox>Dette er en tekst</ArrowBox>
  </div>
));

export const MedFlyttetPilPåToppen = meta.story(() => (
  <div style={{ width: '200px' }}>
    <ArrowBox alignOffset={80}>Dette er en tekst</ArrowBox>
  </div>
));

export const MedPilTilVenstre = meta.story(() => (
  <div style={{ marginLeft: '20px', width: '200px' }}>
    <ArrowBox alignLeft alignOffset={20}>
      Dette er en tekst
    </ArrowBox>
  </div>
));
