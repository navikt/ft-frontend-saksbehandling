import { type ReactNode, useMemo } from 'react';
import { type FieldValues, useController, type UseControllerProps, useFormContext } from 'react-hook-form';

import { Checkbox, type CheckboxProps, ErrorMessage } from '@navikt/ds-react';

import { getError, getValidationRules, type ValidationReturnType } from '../formUtils';
import { ReadOnlyField } from '../ReadOnlyField/ReadOnlyField';
import { getReadOnlyClassName, type ReadOnlyVariantProps } from '../readOnlyVariant';

type Props<T extends FieldValues> = {
  label: ReactNode;
  validate?: Array<(value: boolean) => ValidationReturnType>;
  onChange?: (isChecked: boolean) => void;
  onClick?: () => void;
  control: UseControllerProps<T>['control'];
  size?: 'medium' | 'small';
} & ReadOnlyVariantProps &
  Omit<UseControllerProps<T>, 'control'> &
  Omit<CheckboxProps, 'value' | 'defaultValue' | 'children' | 'onChange'>;

export const RhfCheckbox = <T extends FieldValues>({
  label,
  validate = [],
  onChange,
  onClick,
  size = 'small',
  name,
  control,
  className,
  readOnly,
  readOnlyVariant = 'input',
  showLockIcon,
  hideLabel,
  ...rest
}: Props<T>) => {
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

  const error = getError(errors, name);

  if (readOnly && readOnlyVariant === 'text') {
    return (
      <ReadOnlyField label={label} value={field.value === true ? 'Ja' : 'Nei'} hideLabel={hideLabel} size={size} />
    );
  }

  return (
    <>
      <Checkbox
        size={size}
        checked={field.value === true}
        error={!!error}
        {...field}
        onChange={event => {
          field.onChange(event);
          if (onChange) {
            onChange(event.currentTarget.checked);
          }
        }}
        onClick={() => {
          if (onClick) {
            onClick();
          }
        }}
        className={getReadOnlyClassName(className, readOnly, showLockIcon)}
        hideLabel={hideLabel}
        readOnly={readOnly}
        {...rest}
      >
        {label}
      </Checkbox>
      {error && <ErrorMessage>{getError(errors, name)}</ErrorMessage>}
    </>
  );
};
