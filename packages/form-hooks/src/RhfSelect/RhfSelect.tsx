import { type ChangeEvent, isValidElement, type OptionHTMLAttributes, type ReactElement, useMemo } from 'react';
import { type FieldValues, useController, type UseControllerProps, useFormContext } from 'react-hook-form';

import { Select, type SelectProps } from '@navikt/ds-react';

import { getError, getValidationRules, type ValidationReturnType } from '../formUtils';
import { ReadOnlyField } from '../ReadOnlyField/ReadOnlyField';
import { getReadOnlyClassName, getReadOnlyLabel, type ReadOnlyVariantProps } from '../readOnlyVariant';

import styles from './rhfSelect.module.css';

const getOptionProps = (element: ReactElement): OptionHTMLAttributes<HTMLOptionElement> =>
  isValidElement<OptionHTMLAttributes<HTMLOptionElement>>(element) ? element.props : {};

type Props<T extends FieldValues> = {
  isEdited?: boolean;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  validate?: ((value: string) => ValidationReturnType)[];
  selectValues: ReactElement[];
  hideValueOnDisable?: boolean;
  control: UseControllerProps<T>['control'];
  align?: 'left' | 'right';
} & ReadOnlyVariantProps &
  Omit<UseControllerProps<T>, 'control'> &
  Omit<SelectProps, 'children' | 'value' | 'defaultValue' | 'onChange'>;

export const RhfSelect = <T extends FieldValues>({
  label,
  selectValues,
  validate = [],
  readOnly = false,
  readOnlyVariant = 'legacy',
  hideValueOnDisable = false,
  onChange,
  hideLabel,
  isEdited,
  size = 'small',
  name,
  control,
  disabled,
  align,
  className = align === 'right' ? styles.alignRight : undefined,
  ...rest
}: Props<T>) => {
  const {
    formState: { errors },
  } = useFormContext();

  const {
    field: { ref, ...field },
  } = useController({
    name,
    control,
    rules: {
      validate: useMemo(() => getValidationRules(validate), [validate]),
    },
  });

  if (readOnly && readOnlyVariant === 'legacy') {
    const option = selectValues.map(getOptionProps).find(o => o.value === field.value);
    const value = option ? option.children : undefined;
    return (
      <ReadOnlyField value={value} label={label} hideLabel={hideLabel} isEdited={isEdited} size={size} align={align} />
    );
  }

  const n = field.value || '';
  const noCorrespondingOptionFound = !selectValues.map(option => getOptionProps(option).value).includes(n) && n !== '';
  if (noCorrespondingOptionFound) {
    // eslint-disable-next-line no-console
    console.warn(`No corresponding option found for value '${n}'`); // NOSONAR Viser ikke sensitiv info
  }

  return (
    <Select
      ref={ref}
      size={size}
      error={getError(errors, name)}
      label={getReadOnlyLabel(label, readOnly && isEdited)}
      className={getReadOnlyClassName(className, readOnly ? readOnlyVariant : undefined)}
      readOnly={readOnly}
      aria-readonly={readOnly && !disabled ? true : undefined}
      value={(hideValueOnDisable && disabled) || noCorrespondingOptionFound ? '' : field.value}
      onChange={evt => {
        if (readOnly) {
          return;
        }
        if (onChange) {
          onChange(evt);
        }
        field.onChange(evt);
      }}
      hideLabel={hideLabel}
      disabled={disabled}
      {...rest}
    >
      <option style={{ display: 'none' }} />
      {selectValues}
    </Select>
  );
};
