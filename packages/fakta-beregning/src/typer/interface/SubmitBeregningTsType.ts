import type {
  AvklarBeregningsaktiviteterAP,
  BeregningFaktaOgOverstyringAP,
  OverstyrBeregningsaktiviteterAP,
} from './BeregningFaktaAP';

export type SubmitBeregningType =
  | BeregningFaktaOgOverstyringAP
  | OverstyrBeregningsaktiviteterAP
  | AvklarBeregningsaktiviteterAP;
