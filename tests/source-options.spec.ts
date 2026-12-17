import type { SelectField } from 'payload';
import { describe, expect, it } from 'vitest';

import { channels, directions } from '../src/collections/sourceOptions';
import { Sources } from '../src/collections/Sources';
import type { Source } from '../src/payload-types';

const optionValues = (name: string) =>
  (
    Sources.fields.find(
      (field): field is SelectField => field.type === 'select' && field.name === name,
    )?.options ?? []
  ).map((option) => (typeof option === 'string' ? option : option.value));

// Fails to type-check if a channel or direction is added to one place and not the other.
const everyChannel: Record<NonNullable<Source['channel']>, unknown> = channels;
const everyDirection: Record<Source['direction'], unknown> = directions;

describe('source options', () => {
  it('offers exactly the channels and directions that have labels', () => {
    expect(optionValues('channel')).toStrictEqual(Object.keys(everyChannel));
    expect(optionValues('direction')).toStrictEqual(Object.keys(everyDirection));
  });
});
