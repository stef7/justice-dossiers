import type { Validate } from 'payload';

/** A field left empty: Payload stores that as null, undefined or an empty string. */
export const isBlank = (value: unknown): value is '' | null | undefined =>
  value === null || value === undefined || value === '';

/**
 * One of Payload's field checks, such as `TextFieldSingleValidation`, told which record the
 * field sits in. Payload types the rest of the record (`siblingData`) as unknown; this types
 * it from the generated record type instead, so reading another field needs no cast and a
 * misspelt field name fails the type check.
 */
export type CheckIn<TRecord, TCheck> =
  TCheck extends Validate<infer TValue, infer TData, unknown, infer TField extends object>
    ? Validate<TValue, TData, Partial<TRecord>, TField>
    : never;
