import { ValidationError } from 'payload';
import type { CollectionBeforeValidateHook } from 'payload';

import type { Source } from '../payload-types';

/**
 * A source with a stored file takes its SHA-256 from that file, so the hash is
 * never typed by hand. A hash typed in that does not match the file is refused.
 * A source with no stored file keeps whatever hash was entered.
 */
export const hashFromFile: CollectionBeforeValidateHook<Source> = async ({
  data,
  originalDoc,
  req,
}) => {
  if (!data) return data;
  const file = data.file === undefined ? originalDoc?.file : data.file;
  if (file == null) return data;

  const media = await req.payload.findByID({
    collection: 'media',
    depth: 0,
    disableErrors: true,
    id: typeof file === 'object' ? file.id : file,
    req,
    select: { sha256: true },
    trash: true,
  });
  // A missing file is left for the relationship check to refuse.
  if (!media?.sha256) return data;

  // On an update the old hash comes back with the data, so only a changed one counts as typed in.
  const typed = data.sha256 && data.sha256 !== originalDoc?.sha256 ? data.sha256 : undefined;
  if (typed && typed !== media.sha256) {
    throw new ValidationError({
      collection: 'sources',
      errors: [{ message: 'Does not match the SHA-256 of the stored file.', path: 'sha256' }],
      req,
    });
  }
  return { ...data, sha256: media.sha256 };
};
