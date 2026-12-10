import type { AktsomhetInfo } from '../../../types/vilkårsvurdertePerioder';
import { AktsomhetFormPanel } from './AktsomhetFormPanel';

const lagAktsomhetInfo = (sarligGrunner: AktsomhetInfo['sarligGrunner']): AktsomhetInfo => ({
  sarligGrunner,
  harGrunnerTilReduksjon: false,
  andelTilbakekreves: 50,
  ileggRenter: false,
  tilbakekrevesBelop: 0,
  tilbakekrevSelvOmBeloepErUnder4Rettsgebyr: false,
  annetBegrunnelse: '',
  sarligGrunnerBegrunnelse: '',
});

describe('AktsomhetFormPanel.buildInitalValues', () => {
  it.each([[['ANNET']], [[{ kode: 'ANNET' }]]])('skal krysse av særlig grunn gitt som %j', sarligGrunner => {
    const initialValues = AktsomhetFormPanel.buildInitalValues({
      aktsomhet: 'SIMPEL_UAKTSOM',
      aktsomhetInfo: lagAktsomhetInfo(sarligGrunner),
    });

    expect(initialValues).toMatchObject({ SIMPEL_UAKTSOM: { ANNET: true } });
  });
});
