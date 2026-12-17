import type { CollectionBeforeDeleteHook } from 'payload';

/**
 * Before a case is deleted for good, move what only that case uses to the trash,
 * unless the case says to keep everything. Nothing is deleted for good here.
 *
 * Runs before the delete so the records still point at a case that exists.
 */
export const trashWhatOnlyThisCaseUses: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { payload } = req;
  const found = await payload.findByID({ collection: 'cases', depth: 0, id, req, trash: true });
  if (found.whenDeleted === 'keep') return;

  const trashing = { deletedAt: new Date().toISOString() };

  // Matters, sources and deadlines each belong to exactly one case.
  for (const collection of ['deadlines', 'sources', 'matters'] as const) {
    await payload.update({ collection, data: trashing, req, where: { case: { equals: id } } });
  }

  // A file shared with other cases stays, and only loses its link to this one.
  const files = await payload.find({
    collection: 'media',
    depth: 0,
    pagination: false,
    req,
    where: { case: { in: [id] } },
  });
  for (const file of files.docs) {
    const others = (file.case ?? [])
      .map((value) => (typeof value === 'object' ? value.id : value))
      .filter((caseId) => caseId !== id);
    await payload.update({
      collection: 'media',
      data: others.length > 0 ? { case: others } : trashing,
      id: file.id,
      req,
    });
  }
};
