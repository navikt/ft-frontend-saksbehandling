import { alleKodeverk, getIntlDecorator } from '@navikt/ft-frontend-storybook-utils';

import preview from '../../../../internal/storybook/.storybook/preview';
import { arbeidsgiverOpplysningerPerId } from '../../../testdata/arbeidsgivere';
import { arbeidstakerOgFrilansFP } from '../../../testdata/arbeidstakerOgFrilansFP';
import { selvstendigNæringsdrivendeFPNyoppstartet } from '../../../testdata/selvstendigNæringsdrivendeFPNyoppstartet';
import { selvstendigNæringsdrivendeFPVarigEndring } from '../../../testdata/selvstendigNæringsdrivendeFPVarigEndring';
import type { KodeverkForPanel } from '../../types/KodeverkForPanel';
import { NæringFraSøknad } from './NæringFraSøknad';

import messages from '../../../i18n/nb_NO.json';

import '@navikt/ft-ui-komponenter/dist/style.css';

const withIntl = getIntlDecorator(messages);

const meta = preview.meta({
  component: NæringFraSøknad,
  decorators: [withIntl],
  args: {
    arbeidsgiverOpplysningerPerId,
    kodeverkSamling: alleKodeverk as KodeverkForPanel,
    beregningsgrunnlag: selvstendigNæringsdrivendeFPVarigEndring.beregningsgrunnlagListe[0],
  },
});

export const VarigEndring = meta.story();

export const Nyoppstartet = meta.story({
  args: {
    beregningsgrunnlag: selvstendigNæringsdrivendeFPNyoppstartet.beregningsgrunnlagListe[0],
  },
});

export const UtenNæringsandel = meta.story({
  args: {
    beregningsgrunnlag: arbeidstakerOgFrilansFP.beregningsgrunnlagListe[0],
  },
});
