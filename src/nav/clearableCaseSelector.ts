import type { Config } from 'payload'

/**
 * Puts our case selector (src/nav/CaseSelector) where the multi-tenant plugin put its own, so a
 * picked case can be cleared on every screen. Runs after that plugin, which adds its selector.
 */
export const clearableCaseSelector = (config: Config): Config => ({
  ...config,
  admin: {
    ...config.admin,
    components: {
      ...config.admin?.components,
      beforeNav: (config.admin?.components?.beforeNav ?? []).map((component) =>
        typeof component === 'object' &&
        component.path === '@payloadcms/plugin-multi-tenant/rsc#TenantSelector'
          ? { ...component, path: '/nav/CaseSelector#CaseSelector' }
          : component,
      ),
    },
  },
})
