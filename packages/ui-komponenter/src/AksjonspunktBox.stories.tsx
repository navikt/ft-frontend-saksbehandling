import preview from '../../internal/storybook/.storybook/preview';
import { AksjonspunktBox } from './AksjonspunktBox';

const meta = preview.meta({
  component: AksjonspunktBox,
});

export const VisBoksDerAksjonspunktErÅpent = meta.story(() => (
  <AksjonspunktBox erAksjonspunktApent erIkkeGodkjentAvBeslutter={false}>
    <div>Dette er en aksjonspunktboks</div>
  </AksjonspunktBox>
));

export const VisBoksDerAksjonspunktErLukket = meta.story(() => (
  <AksjonspunktBox erAksjonspunktApent={false} erIkkeGodkjentAvBeslutter={false}>
    <div>Dette er en aksjonspunktboks</div>
  </AksjonspunktBox>
));

export const VisBoksDerAksjonspunktetIkkeErGodkjentAvBeslutter = meta.story(() => (
  <AksjonspunktBox erAksjonspunktApent erIkkeGodkjentAvBeslutter>
    <div>Dette er en aksjonspunktboks</div>
  </AksjonspunktBox>
));
