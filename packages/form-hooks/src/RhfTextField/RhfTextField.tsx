import { type ReactNode, useMemo } from 'react';
import { type FieldValues, useController, type UseControllerProps, useFormContext } from 'react-hook-form';

import { TextField, type TextFieldProps } from '@navikt/ds-react';

import { getError, getValidationRules, type ValidationReturnType } from '../formUtils';
import { ReadOnlyField } from '../ReadOnlyField/ReadOnlyField';
import { getReadOnlyClassName, getReadOnlyLabel, type ReadOnlyVariantProps } from '../readOnlyVariant';

import styles from './rhfTextField.module.css';

type Props<T extends FieldValues, V extends string | number = string> = {
  name: string;
  label?: ReactNode;
  type?: 'email' | 'password' | 'tel' | 'text' | 'url';
  isEdited?: boolean;
  validate?: ((value: string) => ValidationReturnType)[] | ((value: number) => ValidationReturnType)[];
  onBlur?: (value: string) => void;
  onChange?: (value: NoInfer<V> | string | null) => void;
  shouldValidateOnBlur?: boolean;
  autoFocus?: boolean;
  parse?: (value: string) => V;
  format?: (value: string) => string | undefined;
  normalizeOnBlur?: (value: NoInfer<V> | string) => string | number;
  control: UseControllerProps<T>['control'];
  align?: 'left' | 'right';
} & ReadOnlyVariantProps &
  Omit<TextFieldProps, 'value' | 'defaultValue' | 'onChange' | 'onBlur' | 'label'> &
  Omit<UseControllerProps<T>, 'control'>;

export const RhfTextField = <T extends FieldValues, V extends string | number = string>({
  name,
  control,
  label,
  hideLabel,
  validate = [],
  readOnly,
  readOnlyVariant = 'legacy',
  type,
  shouldValidateOnBlur = false,
  onBlur,
  onChange,
  parse,
  format = value => value,
  normalizeOnBlur,
  isEdited,
  autoComplete = 'off',
  size = 'small',
  align,
  className = align === 'right' ? styles.alignRight : undefined,
  ...props
}: Props<T, V>) => {
  const tilVerdi = (tekst: string): V | string => (parse ? parse(tekst) : tekst);

  const {
    formState: { errors },
    trigger,
  } = useFormContext();

  const { field } = useController({
    name,
    control,
    rules: {
      validate: useMemo(() => getValidationRules(validate), [validate]),
    },
  });

  if (readOnly && readOnlyVariant === 'legacy') {
    return (
      <ReadOnlyField
        label={label}
        value={field.value}
        isEdited={isEdited}
        hideLabel={hideLabel}
        size={size}
        align={align}
      />
    );
  }

  return (
    <TextField
      className={getReadOnlyClassName(className, readOnly ? readOnlyVariant : undefined)}
      size={size}
      hideLabel={hideLabel}
      label={getReadOnlyLabel(label, readOnly && isEdited)}
      readOnly={readOnly}
      error={getError(errors, name)}
      {...field}
      value={field.value || field.value === 0 ? format(field.value) : ''}
      autoComplete={autoComplete}
      type={type}
      onChange={event => {
        if (readOnly) {
          return;
        }
        const verdi = event.currentTarget.value ? tilVerdi(event.currentTarget.value) : null;
        if (onChange) {
          onChange(verdi);
        }
        return field.onChange(verdi);
      }}
      onBlur={async event => {
        if (readOnly) {
          return;
        }
        field.onBlur();
        if (shouldValidateOnBlur) {
          const isValidationOk = await trigger();
          if (onBlur && isValidationOk) {
            onBlur(event?.target?.value);
          }
        } else if (onBlur) {
          onBlur(event?.target?.value);
        }
        if (normalizeOnBlur) {
          field.onChange(event?.target?.value ? normalizeOnBlur(tilVerdi(event.target.value)) : null);
        }
      }}
      {...props}
    />
  );
};
