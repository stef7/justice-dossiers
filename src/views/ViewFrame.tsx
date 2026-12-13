import type { AdminViewServerProps } from 'payload'
import type { ReactNode } from 'react'

import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import { redirect } from 'next/navigation'

import { PeekSettings } from '../peek/usePeek'
import { visibleCases } from './records'
import type { CaseRef, Viewer } from './records'
import './views.scss'

/** The admin screen's frame around one of these views, for signed-in people only. */
export const ViewFrame = ({
  children,
  props: { initPageResult, params, searchParams },
  title,
}: {
  children: ReactNode
  props: AdminViewServerProps
  title: string
}) => (
  <DefaultTemplate
    i18n={initPageResult.req.i18n}
    {...(initPageResult.locale ? { locale: initPageResult.locale } : {})}
    {...(params ? { params } : {})}
    payload={initPageResult.req.payload}
    permissions={initPageResult.permissions}
    {...(searchParams ? { searchParams } : {})}
    {...(initPageResult.req.user ? { user: initPageResult.req.user } : {})}
    visibleEntities={initPageResult.visibleEntities}
  >
    <PeekSettings
      endpoint={`${initPageResult.req.payload.config.routes.api}/peek`}
      recordBase={`${initPageResult.req.payload.config.routes.admin}/collections`}
    >
      <Gutter className="dossier-view">
        <h1>{title}</h1>
        {children}
      </Gutter>
    </PeekSettings>
  </DefaultTemplate>
)

/** The person looking, or off to sign in when nobody is. */
export const viewerOf = ({ initPageResult: { req } }: AdminViewServerProps): Viewer => {
  if (req.user?.collection !== 'users') redirect(req.payload.config.routes.admin)
  return { payload: req.payload, user: req.user }
}

/** A path inside the admin screen. */
export const adminPath = ({ payload }: Viewer, path: string) =>
  `${payload.config.routes.admin}${path}`

/**
 * The case picked in the side menu's "Filter by case", if the viewer can see it. The overview
 * screens show only that case, as the record lists do; with none picked, they show every case.
 */
export const pickedCase = async (
  props: AdminViewServerProps,
  viewer: Viewer,
): Promise<CaseRef | undefined> => {
  const id = Number(props.initPageResult.cookies.get('payload-tenant'))
  if (!Number.isInteger(id) || id <= 0) return undefined
  return (await visibleCases(viewer)).find((c) => c.id === id)
}

/** Says which cases a screen covers, and how to see the others. */
export const CaseScope = ({ picked }: { picked: CaseRef | undefined }) =>
  picked ? (
    <p className="dossier-view__muted">
      Only <strong>{picked.name}</strong>, the case picked in Filter by case. Clear that filter to
      see every case.
    </p>
  ) : (
    <p className="dossier-view__muted">
      Every case you can see. Pick a case in Filter by case to see only that one.
    </p>
  )
