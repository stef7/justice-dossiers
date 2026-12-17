type Id = number | string;

const isId = (value: unknown): value is Id =>
  typeof value === 'number' || typeof value === 'string';

/**
 * The id in a relationship value. Payload gives either the id itself or, when it has
 * loaded the linked record, the whole record. Anything else, such as null, gives undefined.
 */
export const relationId = (value: unknown) => {
  if (isId(value)) return value;
  return typeof value === 'object' && value !== null && 'id' in value && isId(value.id)
    ? value.id
    : undefined;
};
