import type {
  CollectionBeforeValidateHook,
  CollectionConfig,
  TextFieldSingleValidation,
} from 'payload';

import { audienceField } from '../access/audience';
import { signedInOnly } from '../access/signedIn';
import { sha256Hex } from '../files/sha256';
import type { Media as MediaDoc } from '../payload-types';
import { navGroups } from '../nav/groups';

/**
 * Work out the file's SHA-256 from the file itself whenever one is uploaded.
 * Without a new file, keep the hash it had: nobody can type one in.
 */
const hashUploadedFile: CollectionBeforeValidateHook<MediaDoc> = async ({
  data,
  originalDoc,
  req,
}) => {
  if (!data) return data;
  const file = req.file;
  if (file) {
    if (!file.data?.length) {
      throw new Error('The uploaded file is empty or could not be read, so it was not saved.');
    }
    return { ...data, sha256: await sha256Hex(file.data) };
  }
  return { ...data, sha256: originalDoc?.sha256 };
};

/** Refuse a second copy of a file already uploaded, in any case or in the trash. */
const notUploadedBefore: TextFieldSingleValidation = async (value, { id, req }) => {
  if (!value) return true;
  const { totalDocs } = await req.payload.count({
    collection: 'media',
    req,
    trash: true,
    where: { sha256: { equals: value }, ...(id == null ? {} : { id: { not_equals: id } }) },
  });
  return totalDocs === 0 || 'This file is already uploaded (it has the same SHA-256).';
};

export const Media: CollectionConfig = {
  slug: 'media',
  // "Media" reads like press coverage beside sources, and "Files" like case files: these are
  // the documents, emails and recordings uploaded here.
  labels: { plural: 'Uploads', singular: 'Upload' },
  // Private by default. Which cases a file belongs to is added by the case plugin.
  access: signedInOnly({ audience: true }),
  admin: {
    group: navGroups.caseWork,
    defaultColumns: ['filename', 'case', 'alt', 'sha256'],
    listSearchableFields: ['filename', 'alt', 'sha256'],
  },
  // Files can be sorted into folders (Payload's beta folders). Only an owner sees the folders.
  folders: true,
  fields: [
    audienceField,
    {
      name: 'alt',
      type: 'text',
      admin: { description: 'What the file is, in a few words.' },
      maxLength: 250,
      required: true,
    },
    {
      name: 'sha256',
      type: 'text',
      label: 'SHA-256',
      admin: {
        description: 'SHA-256 of the file, worked out by the app when the file is uploaded.',
        readOnly: true,
      },
      index: true,
      unique: true,
      validate: notUploadedBefore,
    },
  ],
  hooks: { beforeValidate: [hashUploadedFile] },
  trash: true,
  upload: {
    // These are not supported on Workers yet due to lack of sharp
    crop: false,
    focalPoint: false,
  },
};
