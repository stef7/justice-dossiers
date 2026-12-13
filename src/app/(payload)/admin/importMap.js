import { TenantField as TenantField_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { AssignTenantFieldTrigger as AssignTenantFieldTrigger_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { WatchTenantCollection as WatchTenantCollection_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { PeekCell as PeekCell_59d3dd471a856ffff6c6d6ffc523854d } from '../../../peek/PeekCell'
import { SourceText as SourceText_cf7a011c59a83eb2dd521d675497bc79 } from '../../../peek/SourceText'
import { TenantSelector as TenantSelector_d6d5f193a167989e2ee7d14202901e62 } from '@payloadcms/plugin-multi-tenant/rsc'
import { NavLinks as NavLinks_6ca9430ae7c6df35b1230cf5fa2c7186 } from '../../../views/NavLinks'
import { ListStyles as ListStyles_3472cfca6475e1854199751509725bf1 } from '../../../lists/ListStyles'
import { TenantSelectionProvider as TenantSelectionProvider_d6d5f193a167989e2ee7d14202901e62 } from '@payloadcms/plugin-multi-tenant/rsc'
import { DeadlinesView as DeadlinesView_152ac05b249e6a602f6992eb96507448 } from '../../../views/DeadlinesView'
import { FindView as FindView_4e6e6be57f2aaf1a7c7d1d9a4ab4d713 } from '../../../views/FindView'
import { TimelineView as TimelineView_7d3ca059daeec0aedc6af6b6008f1569 } from '../../../views/TimelineView'
import { MissingOriginalsView as MissingOriginalsView_ac345249c44b81fb320871f1aa8a7879 } from '../../../views/MissingOriginalsView'
import { UnplacedMentionsView as UnplacedMentionsView_e773e022c472c3eaaa7fda0aebb512ef } from '../../../views/UnplacedMentionsView'
import { CollectionCards as CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1 } from '@payloadcms/next/rsc'
import { R2ClientUploadHandler as R2ClientUploadHandler_85cc02ed84006fcc91d3aff39dda669d } from '@payloadcms/storage-r2/client'

/** @type import('payload').ImportMap */
export const importMap = {
  "@payloadcms/plugin-multi-tenant/client#TenantField": TenantField_1d0591e3cf4f332c83a86da13a0de59a,
  "@payloadcms/plugin-multi-tenant/client#AssignTenantFieldTrigger": AssignTenantFieldTrigger_1d0591e3cf4f332c83a86da13a0de59a,
  "@payloadcms/plugin-multi-tenant/client#WatchTenantCollection": WatchTenantCollection_1d0591e3cf4f332c83a86da13a0de59a,
  "/peek/PeekCell#PeekCell": PeekCell_59d3dd471a856ffff6c6d6ffc523854d,
  "/peek/SourceText#SourceText": SourceText_cf7a011c59a83eb2dd521d675497bc79,
  "@payloadcms/plugin-multi-tenant/rsc#TenantSelector": TenantSelector_d6d5f193a167989e2ee7d14202901e62,
  "/views/NavLinks#NavLinks": NavLinks_6ca9430ae7c6df35b1230cf5fa2c7186,
  "/lists/ListStyles#ListStyles": ListStyles_3472cfca6475e1854199751509725bf1,
  "@payloadcms/plugin-multi-tenant/rsc#TenantSelectionProvider": TenantSelectionProvider_d6d5f193a167989e2ee7d14202901e62,
  "/views/DeadlinesView#DeadlinesView": DeadlinesView_152ac05b249e6a602f6992eb96507448,
  "/views/FindView#FindView": FindView_4e6e6be57f2aaf1a7c7d1d9a4ab4d713,
  "/views/TimelineView#TimelineView": TimelineView_7d3ca059daeec0aedc6af6b6008f1569,
  "/views/MissingOriginalsView#MissingOriginalsView": MissingOriginalsView_ac345249c44b81fb320871f1aa8a7879,
  "/views/UnplacedMentionsView#UnplacedMentionsView": UnplacedMentionsView_e773e022c472c3eaaa7fda0aebb512ef,
  "@payloadcms/next/rsc#CollectionCards": CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1,
  "@payloadcms/storage-r2/client#R2ClientUploadHandler": R2ClientUploadHandler_85cc02ed84006fcc91d3aff39dda669d
}
