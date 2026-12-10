import type { FieldErrors } from 'react-hook-form';

//TODO (TOR) Trur ein bør fjerna undefined her
export type ValidationReturnType = string | null | undefined;

type Validator = (value: never) => ValidationReturnType;
type ValidationRule = (value: unknown) => string | true;

// react-hook-form koplar ikkje typen til feltverdien mot validatorane, så verdien kan ikkje typesjekkast her.
export const getValidationRules = (validate: Validator[]): Record<string, ValidationRule> =>
  validate.reduce<Record<string, ValidationRule>>(
    (acc, fn, index) => ({
      ...acc,
      [index]: (value: unknown) => fn(value as never) || true,
    }),
    {},
  );

export const getError = (errors: FieldErrors, name: string): string | undefined => {
  const error = name.split('.').reduce<unknown>((current, key) => {
    if (typeof current !== 'object' || current === null || !(key in current)) {
      return undefined;
    }
    return (current as Record<string, unknown>)[key];
  }, errors);
  if (typeof error !== 'object' || error === null || !('message' in error)) {
    return undefined;
  }
  return typeof error.message === 'string' ? error.message : undefined;
};
