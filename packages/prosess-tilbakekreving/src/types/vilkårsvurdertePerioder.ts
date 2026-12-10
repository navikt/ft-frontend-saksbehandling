export type AktsomhetInfo = {
  sarligGrunner: (string | { kode: string })[];
  harGrunnerTilReduksjon: boolean;
  andelTilbakekreves: number;
  ileggRenter: boolean;
  tilbakekrevesBelop: number;
  tilbakekrevSelvOmBeloepErUnder4Rettsgebyr: boolean;
  annetBegrunnelse: string;
  sarligGrunnerBegrunnelse: string;
};

type VilkarResultatInfo = {
  begrunnelse: string;
  aktsomhet?: string;
  aktsomhetInfo?: AktsomhetInfo;
  erBelopetIBehold?: boolean;
  tilbakekrevesBelop?: number;
};

export type VilkårsvurdertPeriode = {
  fom: string;
  tom: string;
  vilkarResultat: string;
  begrunnelse: string;
  vilkarResultatInfo: VilkarResultatInfo;
  feilutbetalingBelop: number;
};

export type VilkårsvurdertePerioderWrapper = {
  vilkarsVurdertePerioder: VilkårsvurdertPeriode[];
};
