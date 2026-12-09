export const sortObjectBy =
  <K extends string>(key: K) =>
  <T extends Record<K, string>>(a: T, b: T) =>
    a[key].localeCompare(b[key]);

export const isObjectEmpty = (object: Record<string, any>): boolean => Object.keys(object).length === 0;

export const isEqual = (obj1: Record<string, any>, obj2: Record<string, any>): boolean =>
  JSON.stringify(obj1) === JSON.stringify(obj2);

export const isObject = (variable: any): boolean => variable?.constructor === Object;

export const omit = (object: Record<string, any>, ...keysToOmit: string[]) =>
  Object.keys(object)
    .filter(key => !keysToOmit.includes(key))
    .map(key => ({ [key]: object[key] }))
    .reduce((a, b) => Object.assign(a, b), {});

export const omitOne = <T, K extends keyof T>(object: T, keyToOmit: K): Omit<T, K> => {
  const o: Omit<T, K> & Partial<Pick<T, K>> = { ...object };
  delete o[keyToOmit];
  return o;
};

export const omitMany = <T, K extends keyof T>(object: T, keysToOmit: K[]): Omit<T, K> => {
  if (keysToOmit.length === 0) {
    return object;
  }
  const result: Omit<T, K> & Partial<Pick<T, K>> = { ...object };
  keysToOmit.forEach(key => {
    delete result[key];
  });
  return result;
};

type DiffInput = Array<any> | Record<string, any> | (() => any) | string | number | boolean;

const isNullOrUndefined = (obj?: DiffInput | null): boolean => obj === null || obj === undefined;
const isNotNullAndObject = (obj?: DiffInput | null): obj is Array<any> | Record<string, any> =>
  obj !== null && typeof obj === 'object' && !!obj.constructor;

const redefineIfUndefined = (inputA?: DiffInput | null, inputB?: DiffInput | null): DiffInput | null | undefined => {
  if (isNullOrUndefined(inputA) && isNotNullAndObject(inputB)) {
    try {
      return new (inputB.constructor as new () => DiffInput)();
    } catch {
      return null;
    }
  }
  return inputA;
};

export const diff = (a?: DiffInput | null, b?: DiffInput | null): boolean | Record<string, boolean> => {
  const thing1 = redefineIfUndefined(a, b);
  const thing2 = redefineIfUndefined(b, a);
  if (typeof thing1 !== typeof thing2) {
    return true;
  }
  if (thing1 === null && thing2 === null) {
    return false;
  }

  const diffObj = () => {
    if (Array.isArray(thing1)) {
      if (Array.isArray(thing2)) {
        const length = Math.max(thing1.length, thing2.length);
        return Array.from({ length }, (_, i) => diff(thing1[i], thing2[i]));
      }
      return true;
    }

    const obj1 = thing1 as Record<string, any>;
    const obj2 = thing2 as Record<string, any>;
    return [...new Set([...Object.keys(obj1), ...Object.keys(obj2)])].reduce(
      (diffs, key) => ({ ...diffs, [key]: diff(obj1[key], obj2[key]) }),
      {},
    );
  };

  switch (typeof thing1) {
    case 'object':
      return diffObj();
    case 'undefined':
    case 'function':
    case 'string':
    case 'number':
    case 'boolean':
    default:
      return thing1 !== thing2;
  }
};
