import fs from 'node:fs'
import path from 'node:path'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import type { CollectionConfig, PayloadLogger } from 'payload'
import { fileURLToPath } from 'node:url'
import { CloudflareContext, getCloudflareContext } from '@opennextjs/cloudflare'
import type { GetPlatformProxyOptions } from 'wrangler'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { multiTenantPlugin } from '@payloadcms/plugin-multi-tenant'
import { r2Storage } from '@payloadcms/storage-r2'

import { isOwner } from './access/owner'
import { signedIn } from './access/signedIn'
import { Authorities } from './collections/Authorities'
import { Bodies } from './collections/Bodies'
import { Compilations } from './collections/Compilations'
import { Cases } from './collections/Cases'
import { Deadlines } from './collections/Deadlines'
import { Matters } from './collections/Matters'
import { Media } from './collections/Media'
import { People } from './collections/People'
import { Provisions } from './collections/Provisions'
import { Sources } from './collections/Sources'
import { Terms } from './collections/Terms'
import { Users } from './collections/Users'
import { accessAuth } from './connector/accessAuth'
import { attachFileTool } from './connector/attachFile'
import { historyTool } from './connector/history'
import { viewTools } from './connector/views'
import { recordTypes } from './connector/recordTypes'
import { requestUploadTool } from './connector/requestUpload'
import { serveSkills } from './connector/skills'
import type { Config } from './payload-types'
import { peekEndpoint } from './peek/endpoint'
import { uploadEndpoint } from './uploads/endpoint'
import { clearableCaseSelector } from './nav/clearableCaseSelector'
import { dateAndTimeFormat } from './collections/dateDisplay'
import { ADMIN_META } from './brand/meta'
import { ADMIN_VIEWS } from './views/adminViews'
import { caseListColumn, withCaseColumn } from './lists/caseColumn'

/**
 * Every list can be grouped by any of its columns (Payload's beta Group by control) and saved as a
 * named view (a query preset), unless the collection's own config turns either off.
 */
const listDefaults = (collection: CollectionConfig) => ({
  enableQueryPresets: true,
  ...collection,
  admin: { groupBy: true, ...withCaseColumn(collection.admin) },
})

/** Only an owner may set this field, or use the folders. */
const ownerField = ({ req }: { req: { user: Parameters<typeof isOwner>[0] } }) => isOwner(req.user)

// Next bundles this file for Workers too. import.meta.url is known to survive that bundling;
// import.meta.dirname and import.meta.filename have not been checked, so this keeps the long form.
// oxlint-disable-next-line unicorn/prefer-import-meta-properties
const filename = fileURLToPath(import.meta.url)
// oxlint-disable-next-line unicorn/prefer-import-meta-properties
const dirname = path.dirname(filename)
const realpath = (value: string) => {
  let real: string | undefined
  try {
    if (fs.existsSync(value)) real = fs.realpathSync(value)
  } catch {
    // A path that cannot be read counts as missing.
  }
  return real
}

const isCLI = process.argv.some((value) => {
  const resolved = realpath(value)
  if (!resolved) return false
  return (
    resolved.endsWith(path.join('payload', 'bin.js')) ||
    resolved.endsWith(path.join('next', 'dist', 'bin', 'next'))
  )
})
const isProduction = process.env.NODE_ENV === 'production'

// Payload signs logins and keys with this secret. An empty one would make them forgeable.
const secret = process.env['PAYLOAD_SECRET']
if (!secret) throw new Error('PAYLOAD_SECRET is not set. See .env.example.')

const createLog =
  (level: string, fn: typeof console.log) => (objOrMsg: object | string, msg?: string) => {
    if (typeof objOrMsg === 'string') {
      fn(JSON.stringify({ level, msg: objOrMsg }))
    } else {
      fn(JSON.stringify({ level, ...objOrMsg, msg: msg ?? (objOrMsg as { msg?: string }).msg }))
    }
  }

// Payload wants a whole pino Logger; on Workers this console-backed subset stands in for it,
// as in Payload's Cloudflare template.
// Workers send what reaches the console to their logs, so this logger writes there on purpose.
/* oxlint-disable no-console */
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const cloudflareLogger = {
  level: process.env['PAYLOAD_LOG_LEVEL'] || 'info',
  trace: createLog('trace', console.debug),
  debug: createLog('debug', console.debug),
  info: createLog('info', console.log),
  warn: createLog('warn', console.warn),
  error: createLog('error', console.error),
  fatal: createLog('fatal', console.error),
  silent: () => undefined,
} as unknown as PayloadLogger
/* oxlint-enable no-console */

const cloudflare =
  isCLI || !isProduction
    ? await getCloudflareContextFromWrangler()
    : await getCloudflareContext({ async: true })

export default buildConfig({
  // Workers hash passwords with at most 100,000 PBKDF2 rounds. Payload's default
  // of 600,000 makes creating any account fail there.
  auth: { passwordHashIterations: 100000 },
  admin: {
    // Short dates, so a date column stays on one line.
    dateFormat: dateAndTimeFormat,
    // The app's own name and icon, in place of Payload's.
    meta: ADMIN_META,
    components: {
      graphics: { Icon: '/brand/Graphics#Icon', Logo: '/brand/Graphics#Logo' },
      // The screens made for reading a case, beside the record types.
      beforeNavLinks: ['/views/NavLinks#NavLinks'],
      // Log out ends the Cloudflare Access session (see the component).
      logout: { Button: '/auth/AccessLogout#AccessLogout' },
      // Column widths for the list screens, then the typeface and icon styles.
      providers: ['/lists/ListStyles#ListStyles', '/brand/BrandStyles#BrandStyles'],
      views: ADMIN_VIEWS,
    },
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  // In side menu order: each heading (src/nav/groups) takes the place of its first collection.
  collections: [
    Cases,
    Matters,
    Sources,
    Deadlines,
    Media,
    People,
    Bodies,
    Authorities,
    Compilations,
    Provisions,
    Terms,
    Users,
  ].map((collection) => listDefaults(collection)),
  editor: lexicalEditor(),
  // An empty cell in a list shows a dash, not Payload's "<No Reference>" and the like.
  i18n: { translations: { en: { general: { noLabel: '–' } } } },
  // Folders for files. Folders are not tied to cases yet, so their names could say something about
  // a case another person can't see: only an owner sees or makes them, until folders follow cases.
  folders: {
    // Only Media has folders, and its list has its own folder view, so the menu needs no
    // separate "Browse by Folder" screen.
    browseByFolder: false,
    collectionOverrides: [
      ({ collection }) => ({
        ...collection,
        access: { create: ownerField, delete: ownerField, read: ownerField, update: ownerField },
      }),
    ],
  },
  // Saved views. Each one says who can see and change it (only me, everyone or chosen people);
  // a view only stores filters, columns and grouping, so the records it lists stay behind their own access.
  queryPresets: {
    access: { create: signedIn, delete: signedIn, read: signedIn, update: signedIn },
    // No extra sharing choices beyond Payload's own.
    constraints: {},
  },
  endpoints: [
    // The short card shown when someone points at a reference to a record.
    peekEndpoint,
    // Lets an assistant upload a file with a link from the connector's requestUpload tool.
    uploadEndpoint,
  ],
  secret,
  // A private dossier sends no usage data to anyone.
  telemetry: false,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteD1Adapter({ binding: cloudflare.env.D1 }),
  ...(isProduction ? { logger: cloudflareLogger } : {}),
  plugins: [
    // Matters, sources and deadlines each belong to one case. Bodies,
    // authorities and their provisions are shared, so each is recorded once for every case.
    multiTenantPlugin<Config>({
      // Deleting a case for good must not silently delete everything in it.
      cleanupAfterTenantDelete: false,
      // The plugin's own wording says "tenant"; here a tenant is a case.
      i18n: {
        translations: {
          en: {
            'assign-tenant-button-label': 'Move to another case',
            'assign-tenant-modal-title': 'Move "{{title}}" to another case',
            'field-assignedTenant-label': 'Case',
            'nav-tenantSelector-label': 'Filter by case',
          },
        },
      },
      collections: {
        deadlines: { tenantFieldOverrides: { admin: caseListColumn } },
        matters: { tenantFieldOverrides: { admin: caseListColumn } },
        // A file can be used by several cases, such as an Act as it stood on a
        // given date, so it is uploaded once and belongs to one or more cases.
        media: { tenantFieldOverrides: { admin: caseListColumn, hasMany: true, label: 'Cases' } },
        // One person can turn up in several cases, but is shown only in those listed.
        people: { tenantFieldOverrides: { admin: caseListColumn, hasMany: true, label: 'Cases' } },
        sources: { tenantFieldOverrides: { admin: caseListColumn } },
      },
      tenantField: { name: 'case', label: 'Case' },
      tenantsArrayField: {
        arrayFieldName: 'cases',
        arrayTenantFieldName: 'case',
        rowFields: [
          {
            name: 'core',
            type: 'checkbox',
            // Only an owner decides who is in a case's core group.
            access: { create: ownerField, update: ownerField },
            admin: { description: 'Can see records marked core in this case.' },
            defaultValue: false,
            label: 'Core group',
          },
        ],
      },
      tenantsSlug: 'cases',
      userHasAccessToAllTenants: isOwner,
    }),
    clearableCaseSelector,
    // The connector: an AI assistant reads and writes records through the same
    // validation and access rules as the admin screen. It can never delete.
    mcpPlugin({
      collections: {
        ...Object.fromEntries(
          recordTypes.map((type) => [
            type,
            { enabled: { create: true, delete: false, find: true, update: true } },
          ]),
        ),
        // Files are found and updated here (for example, to add a case), but a new file needs its
        // bytes, which the plugin's create tool cannot carry: attachFile stores small ones.
        media: { enabled: { create: false, delete: false, find: true, update: true } },
      },
      mcp: {
        // Skills the connector serves alongside its tools, such as how to load a case.
        setupServer: serveSkills,
        tools: [historyTool, attachFileTool, requestUploadTool, ...viewTools],
      },
      overrideAuth: accessAuth(),
      // Keys are named for what they do here, and listed under Admin (src/views/NavLinks).
      overrideApiKeyCollection: (collection) => ({
        ...collection,
        admin: {
          ...collection.admin,
          description:
            'Keys that let an assistant, such as Claude through the connector, read and write records as you. The ticks on each key decide what it may do.',
          group: false,
        },
        labels: { plural: 'API keys', singular: 'API key' },
      }),
    }),
    r2Storage({
      bucket: cloudflare.env.R2,
      collections: { media: true },
    }),
  ],
})

// Adapted from https://github.com/opennextjs/opennextjs-cloudflare/blob/d00b3a13e42e65aad76fba41774815726422cc39/packages/cloudflare/src/api/cloudflare-context.ts#L328C36-L328C46
async function getCloudflareContextFromWrangler() {
  return import(/* webpackIgnore: true */ '__wrangler'.replaceAll('_', '')).then<CloudflareContext>(
    ({ getPlatformProxy }) =>
      // Typed, this call fails the type check: wrangler's ExecutionContext lacks the
      // `tracing` that CloudflareContext needs. So it stays untyped, as in OpenNext's code.
      // oxlint-disable-next-line typescript/no-unsafe-call, typescript/no-unsafe-return
      getPlatformProxy({
        ...(process.env['CLOUDFLARE_ENV'] === undefined
          ? {}
          : { environment: process.env['CLOUDFLARE_ENV'] }),
        // Tests get their own throwaway local database, separate from `pnpm dev` data.
        ...(process.env['VITEST'] ? { persist: { path: '.wrangler/test-state' } } : {}),
        remoteBindings: isProduction,
      } satisfies GetPlatformProxyOptions),
  )
}
