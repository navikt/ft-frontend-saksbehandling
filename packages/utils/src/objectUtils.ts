export const sortObjectBy =
  <K extends string>(key: K) =>
  <T extends Record<K, string>>(a: T, b: T) =>
    a[key].localeCompare(b[key]);

export const isObjectEmpty = (object: object): boolean => Object.keys(object).length === 0;

export const isEqual = (obj1: object, obj2: object): boolean => JSON.stringify(obj1) === JSON.stringify(obj2);

export const isObject = (variable: unknown): variable is Record<string, unknown> =>
  typeof variable === 'object' && variable !== null && variable.constructor === Object;

export const omit = <T extends object>(object: T, ...keysToOmit: string[]): Partial<T> => {
  const result: Partial<T> = {};
  Object.keys(object).forEach(key => {
    if (!keysToOmit.includes(key)) {
      Object.assign(result, { [key]: object[key as keyof T] });
    }
  });
  return result;
};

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

const isNullOrUndefined = (obj?: unknown): boolean => obj === null || obj === undefined;
const isNotNullAndObject = (obj?: unknown): obj is object =>
  obj !== null && typeof obj === 'object' && !!obj.constructor;

const redefineIfUndefined = (inputA?: unknown, inputB?: unknown): unknown => {
  if (isNullOrUndefined(inputA) && isNotNullAndObject(inputB)) {
    try {
      return new (inputB.constructor as new () => unknown)();
    } catch {
      return null;
    }
  }
  return inputA;
};

export const diff = (a?: unknown, b?: unknown): boolean | Record<string, boolean> => {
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

    const obj1 = thing1 as Record<string, unknown>;
    const obj2 = thing2 as Record<string, unknown>;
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
