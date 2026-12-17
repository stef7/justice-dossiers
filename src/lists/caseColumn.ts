import type { CollectionConfig, SingleRelationshipField } from 'payload';

/**
 * Lets the case field be a list column. The case plugin turns that off; on a list that shows
 * every case, a record's case is what tells apart records with the same title.
 */
export const caseListColumn = {
  description: 'The case or cases it belongs to.',
  disableListColumn: false,
} as const satisfies SingleRelationshipField['admin'];

/** Above the table of a list that shows the case column: hides it while a case is picked. */
const hideWhenPicked = '/lists/HideCaseColumn#HideCaseColumn';

/**
 * Adds the case column's helper to a collection whose list shows the case column. That column
 * then shows only while no case is picked in the sidebar, as on the overview screens.
 */
export const withCaseColumn = (admin: CollectionConfig['admin']) =>
  admin?.defaultColumns?.includes('case')
    ? {
        ...admin,
        components: {
          ...admin.components,
          beforeListTable: [...(admin.components?.beforeListTable ?? []), hideWhenPicked],
        },
      }
    : admin;
