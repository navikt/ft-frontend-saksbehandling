import { type ReactElement } from 'react';
import {
  type FieldPath,
  type FieldPathValue,
  type FieldValues,
  useController,
  type UseControllerProps,
  useFormContext,
} from 'react-hook-form';

import { HStack, RadioGroup, type RadioGroupProps } from '@navikt/ds-react';

import { EditedIcon } from '@navikt/ft-ui-komponenter';

import { getError, getValidationRules, type ValidationReturnType } from '../formUtils';
import { ReadOnlyField } from '../ReadOnlyField/ReadOnlyField';
import { getReadOnlyChoiceValue, getReadOnlyClassName, type ReadOnlyVariantProps } from '../readOnlyVariant';

type Props<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>> = {
  isEdited?: boolean;
  validate?: Array<(value: FieldPathValue<TFieldValues, TName>) => ValidationReturnType>;
  onChange?: (value: FieldPathValue<TFieldValues, TName>) => void;
  children: ReactElement | ReactElement[];
  className?: string;
  control: UseControllerProps<TFieldValues, TName>['control'];
} & ReadOnlyVariantProps &
  Omit<UseControllerProps<TFieldValues, TName>, 'control'> &
  Omit<RadioGroupProps, 'defaultValue' | 'defaultChecked' | 'onChange'>;

export const RhfRadioGroup = <TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>({
  legend,
  validate = [],
  onChange,
  children,
  className,
  readOnly,
  readOnlyVariant = 'input',
  showLockIcon,
  hideLegend,
  size = 'small',
  isEdited,
  name,
  control,
  ...rest
}: Props<TFieldValues, TName>) => {
  const {
    formState: { errors },
  } = useFormContext();
  const { field } = useController({
    name,
    control,
    rules: {
      validate: getValidationRules(validate),
    },
  });

  if (readOnly && readOnlyVariant === 'text') {
    const value = getReadOnlyChoiceValue(children, option => option === field.value);
    return <ReadOnlyField label={legend} value={value} hideLabel={hideLegend} isEdited={isEdited} size={size} />;
  }

  return (
    <RadioGroup
      // RHF må få et fokusbart input, ikke gruppens fieldset.
      ref={fieldset => field.ref(fieldset?.querySelector('input[type="radio"]:not(:disabled)'))}
      name={name}
      value={field.value !== undefined ? field.value : null}
      legend={
        <HStack justify="center" gap="space-8">
          {legend}
          {readOnly && isEdited && <EditedIcon />}
        </HStack>
      }
      aria-readonly={readOnly}
      readOnly={readOnly}
      hideLegend={hideLegend}
      size={size}
      error={getError(errors, name)}
      onChange={value => {
        if (onChange) {
          onChange(value);
        }
        field.onChange(value);
      }}
      className={getReadOnlyClassName(className, readOnly, showLockIcon)}
      {...rest}
    >
      {children}
    </RadioGroup>
  );
};
