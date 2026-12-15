import { RawIntlProvider } from 'react-intl';

import type { ArbeidsgiverOpplysningerPerId } from '@navikt/ft-types';
import { createIntl } from '@navikt/ft-utils';

import { RefusjonskravForm } from './RefusjonskravForm';
import type { AksjonspunktRefusjon, OverstyrRefusjonskravSubmitType } from './types/aksjonspunkt';
import type { FordelingGrunnlagDto, Saksdokument } from './types/dataTypes';
import type { OverstyrRefusjonFormValues } from './types/formValues';

import messages from '../i18n/nb_NO.json';

const intl = createIntl(messages);

export interface FaktaRefusjonIndexProps {
  aksjonspunkt: AksjonspunktRefusjon[];
  refusjonsandeler: FordelingGrunnlagDto['refusjonsandeler'];
  dokumenter: Saksdokument[];
  åpneDokument: (journalpostId: string, dokumentId: string) => void;
  arbeidsgiverOpplysningerPerId: ArbeidsgiverOpplysningerPerId;
  readOnly: boolean;
  erOverstyrer: boolean;
  kunOpphørAvRefusjon?: boolean;
  submitCallback: (aksjonspunktData: OverstyrRefusjonskravSubmitType) => Promise<void>;
  formData?: OverstyrRefusjonFormValues;
  setFormData: (data: OverstyrRefusjonFormValues) => void;
}

export const FaktaRefusjonIndex = ({
  aksjonspunkt,
  refusjonsandeler,
  dokumenter,
  åpneDokument,
  arbeidsgiverOpplysningerPerId,
  readOnly,
  erOverstyrer,
  kunOpphørAvRefusjon = false,
  submitCallback,
  formData,
  setFormData,
}: FaktaRefusjonIndexProps) => (
  <RawIntlProvider value={intl}>
    <RefusjonskravForm
      originaleRefusjonsandeler={refusjonsandeler}
      dokumenter={dokumenter}
      åpneDokument={åpneDokument}
      arbeidsgiverOpplysningerPerId={arbeidsgiverOpplysningerPerId}
      readOnly={readOnly}
      erOverstyrer={erOverstyrer}
      kunOpphørAvRefusjon={kunOpphørAvRefusjon}
      submitCallback={submitCallback}
      formData={formData}
      setFormData={setFormData}
      aksjonspunkt={aksjonspunkt}
    />
  </RawIntlProvider>
);
