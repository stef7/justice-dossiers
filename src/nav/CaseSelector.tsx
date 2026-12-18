import { TenantSelector } from '@payloadcms/plugin-multi-tenant/rsc';

/**
 * The multi-tenant plugin's case selector, clearable on every screen but a record's own.
 *
 * The plugin only lets it be cleared on the dashboard and list screens. Elsewhere, such as the
 * overview screens and folders, Payload passes no view type or another one, so a picked case
 * could not be cleared there. This passes such screens on as a list, where clearing works. On a
 * record or one of its versions the case is fixed, so the selector still only shows it there.
 */
export const CaseSelector = (props: Parameters<typeof TenantSelector>[0]) =>
  TenantSelector({
    ...props,
    viewType:
      props.viewType === 'document' || props.viewType === 'version' ? props.viewType : 'list',
  });
