import { useMemo, useState } from 'react';
import { type FieldValues, useController, type UseControllerProps, useFormContext } from 'react-hook-form';

import { TextField, type TextFieldProps } from '@navikt/ds-react';

import { getError, getValidationRules, type ValidationReturnType } from '../formUtils';
import { ReadOnlyField } from '../ReadOnlyField/ReadOnlyField';
import { getReadOnlyClassName, getReadOnlyLabel, type ReadOnlyVariantProps } from '../readOnlyVariant';

const TWO_DECIMALS_REGEXP = /^(\d+,?(\d{1,2})?)$/;
const DECIMAL_REGEXP = /^(\d{1,20}[,.]?(\d{1,10})?)$/;

type Props<T extends FieldValues> = {
  validate?: ((value: string) => ValidationReturnType)[] | ((value: number) => ValidationReturnType)[];
  autoFocus?: boolean;
  isEdited?: boolean;
  forceTwoDecimalDigits?: boolean;
  returnAsNumber?: boolean;
  onChange?: (value: string | number | null | undefined) => void;
  control: UseControllerProps<T>['control'];
} & ReadOnlyVariantProps &
  Omit<UseControllerProps<T>, 'control'> &
  Omit<TextFieldProps, 'value' | 'defaultValue' | 'type' | 'inputMode' | 'onChange'>;

export const RhfNumericField = <T extends FieldValues>({
  label,
  hideLabel,
  validate = [],
  readOnly,
  readOnlyVariant = 'legacy',
  description,
  isEdited,
  forceTwoDecimalDigits = false,
  returnAsNumber = false,
  onChange,
  autoComplete = 'off',
  size = 'small',
  name,
  control,
  disabled,
  className,
  ...rest
}: Props<T>) => {
  const [hasFocus, setHasFocus] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const {
    formState: { errors },
  } = useFormContext();
  const { field } = useController({
    name,
    control,
    rules: {
      validate: useMemo(() => getValidationRules(validate), [validate]),
    },
  });

  if (readOnly && readOnlyVariant === 'legacy') {
    return <ReadOnlyField label={label} value={field.value} isEdited={isEdited} hideLabel={hideLabel} size={size} />;
  }

  const regex = forceTwoDecimalDigits ? TWO_DECIMALS_REGEXP : DECIMAL_REGEXP;

  const fieldValue = field.value?.toString() ?? '';
  const isEditing = hasFocus && !readOnly;
  const value = isEditing && returnAsNumber && Number.parseFloat(inputValue) === field.value ? inputValue : fieldValue;
  const formattedValue =
    !isEditing && forceTwoDecimalDigits && value !== '' && !Number.isNaN(value)
      ? Number.parseFloat(value).toFixed(2)
      : value;

  return (
    <TextField
      className={getReadOnlyClassName(className, readOnly ? readOnlyVariant : undefined)}
      size={size}
      description={description}
      label={getReadOnlyLabel(label, readOnly && isEdited)}
      readOnly={readOnly}
      error={getError(errors, name)}
      {...field}
      value={formattedValue.replace('.', ',')}
      autoComplete={autoComplete}
      disabled={disabled}
      type="text"
      hideLabel={hideLabel}
      inputMode="decimal"
      onChange={event => {
        if (readOnly) {
          return;
        }
        setHasFocus(true);
        const targetValue = event.currentTarget.value;
        let newValue;
        if (targetValue === '') {
          newValue = null;
          setInputValue('');
        } else if (regex.test(targetValue)) {
          newValue = targetValue.replace(',', '.');
          setInputValue(newValue);
        } else {
          newValue = field.value;
        }

        if (onChange) {
          onChange(newValue);
        }

        if (newValue && returnAsNumber) {
          newValue = Number.parseFloat(newValue);
          if (Number.isNaN(newValue)) {
            newValue = null;
          }
        }

        return field.onChange(newValue);
      }}
      onBlur={() => {
        setHasFocus(false);
        if (readOnly) {
          return;
        }
        field.onBlur();

        if (forceTwoDecimalDigits && !returnAsNumber && value.slice(-1) === '.') {
          field.onChange(value + 0);
        }
      }}
      {...rest}
    />
  );
};
