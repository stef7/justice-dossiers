'use client';
import { useTenantSelection } from '@payloadcms/plugin-multi-tenant/client';

/**
 * Hides the case column while a case is picked in the sidebar: every row is then in that case.
 * Payload builds a list's columns from the config and saved preferences only, so the column is
 * hidden here, by its heading id and cell class, rather than left out.
 */
export const HideCaseColumn = () => {
  const { selectedTenantID } = useTenantSelection();
  return selectedTenantID === undefined ? undefined : (
    <style>{'#heading-case, td.cell-case { display: none; }'}</style>
  );
};
