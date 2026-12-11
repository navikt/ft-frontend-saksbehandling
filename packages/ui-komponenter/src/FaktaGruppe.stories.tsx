import preview from '../../internal/storybook/.storybook/preview';
import { FaktaGruppe } from './FaktaGruppe';

const meta = preview.meta({
  component: FaktaGruppe,
});

export const VisDefaultFaktagruppe = meta.story(() => <FaktaGruppe>Dette er en tekst</FaktaGruppe>);

export const VisFaktagruppeMedTittel = meta.story(() => (
  <FaktaGruppe title="Dette er en tittel">Dette er en tekst</FaktaGruppe>
));

export const VisFaktagruppeUtenKantlinje = meta.story(() => (
  <FaktaGruppe title="Dette er en tittel" withoutBorder>
    Dette er en tekst
  </FaktaGruppe>
));

export const VisFaktagruppeMedMerknadFraBeslutter = meta.story(() => (
  <FaktaGruppe title="Dette er en tittel" merknaderFraBeslutter={{ notAccepted: true }}>
    Dette er en tekst
  </FaktaGruppe>
));
