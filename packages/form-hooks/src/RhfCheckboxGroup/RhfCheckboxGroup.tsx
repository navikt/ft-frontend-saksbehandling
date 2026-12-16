import { type ReactElement, type ReactNode, useMemo } from 'react';
import {
  type FieldPath,
  type FieldPathValue,
  type FieldValues,
  useController,
  type UseControllerProps,
  useFormContext,
} from 'react-hook-form';

import { Checkbox, CheckboxGroup, type CheckboxGroupProps, HStack } from '@navikt/ds-react';

import { EditedIcon } from '@navikt/ft-ui-komponenter';

import { getError, getValidationRules, type ValidationReturnType } from '../formUtils';
import { ReadOnlyField } from '../ReadOnlyField/ReadOnlyField';
import { getReadOnlyChoiceValue, getReadOnlyClassName, type ReadOnlyVariantProps } from '../readOnlyVariant';

export interface CheckboxProps {
  value: string;
  label: string | ReactNode;
  disabled?: boolean;
  element?: ReactElement;
}

type Props<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>> = {
  validate?: Array<(value: FieldPathValue<TFieldValues, TName>) => ValidationReturnType>;
  onChange?: (value: FieldPathValue<TFieldValues, TName>) => void;
  hideLegend?: boolean;
  isEdited?: boolean;
  size?: 'medium' | 'small';
  children?: ReactElement<typeof Checkbox>[];
  control: UseControllerProps<TFieldValues, TName>['control'];
} & ReadOnlyVariantProps &
  Omit<UseControllerProps<TFieldValues, TName>, 'control'> &
  Omit<CheckboxGroupProps, 'value' | 'defaultValue' | 'onChange'>;

export const RhfCheckboxGroup = <TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>({
  legend,
  validate = [],
  onChange,
  readOnly,
  readOnlyVariant = 'input',
  showLockIcon,
  hideLegend,
  isEdited,
  size = 'small',
  children,
  name,
  control,
  className,
  ...rest
}: Props<TFieldValues, TName>) => {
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

  if (readOnly && readOnlyVariant === 'text') {
    const selected: unknown[] = Array.isArray(field.value) ? field.value : [];
    const value = getReadOnlyChoiceValue(children, option => selected.includes(option));
    return <ReadOnlyField label={legend} value={value} hideLabel={hideLegend} isEdited={isEdited} size={size} />;
  }

  return (
    <CheckboxGroup
      // RHF må få et fokusbart input, ikke gruppens fieldset.
      ref={fieldset => field.ref(fieldset?.querySelector('input[type="checkbox"]:not(:disabled)'))}
      name={name}
      value={field.value !== undefined ? field.value : []}
      onChange={value => {
        if (onChange) {
          onChange(value as FieldPathValue<TFieldValues, TName>);
        }
        field.onChange(value);
      }}
      size={size}
      legend={
        <HStack justify="center" gap="space-8">
          {legend}
          {readOnly && isEdited && <EditedIcon />}
        </HStack>
      }
      readOnly={readOnly}
      hideLegend={hideLegend}
      error={getError(errors, name)}
      className={getReadOnlyClassName(className, readOnly, showLockIcon)}
      {...rest}
    >
      {children}
    </CheckboxGroup>
  );
};
