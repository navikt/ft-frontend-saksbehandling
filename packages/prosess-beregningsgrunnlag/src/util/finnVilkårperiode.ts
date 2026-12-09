import type { Vilkår, Vilkårperiode } from '../types/Vilkår';

export const finnVilkårperiode = (vilkår: Vilkår, vilkårsperiodeFom: string): Vilkårperiode => {
  const vilkårperiode = vilkår.perioder.find(({ periode }) => periode.fom === vilkårsperiodeFom);
  if (!vilkårperiode) {
    throw new Error(`Fant ikke vilkårsperiode med fom ${vilkårsperiodeFom}`);
  }
  return vilkårperiode;
};
