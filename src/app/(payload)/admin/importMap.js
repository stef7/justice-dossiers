import { WatchTenantCollection as WatchTenantCollection_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { TenantField as TenantField_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { PeekCell as PeekCell_59d3dd471a856ffff6c6d6ffc523854d } from '../../../peek/PeekCell'
import { HideCaseColumn as HideCaseColumn_0a7829763372fe9a7b9ba3837fe72950 } from '../../../lists/HideCaseColumn'
import { AssignTenantFieldTrigger as AssignTenantFieldTrigger_1d0591e3cf4f332c83a86da13a0de59a } from '@payloadcms/plugin-multi-tenant/client'
import { SourceText as SourceText_cf7a011c59a83eb2dd521d675497bc79 } from '../../../peek/SourceText'
import { FolderTableCell as FolderTableCell_f9c02e79a4aed9a3924487c0cd4cafb1 } from '@payloadcms/next/rsc'
import { FolderField as FolderField_f9c02e79a4aed9a3924487c0cd4cafb1 } from '@payloadcms/next/rsc'
import { FolderTypeField as FolderTypeField_2b8867833a34864a02ddf429b0728a40 } from '@payloadcms/next/client'
import { QueryPresetsAccessCell as QueryPresetsAccessCell_2b8867833a34864a02ddf429b0728a40 } from '@payloadcms/next/client'
import { QueryPresetsWhereCell as QueryPresetsWhereCell_2b8867833a34864a02ddf429b0728a40 } from '@payloadcms/next/client'
import { QueryPresetsWhereField as QueryPresetsWhereField_2b8867833a34864a02ddf429b0728a40 } from '@payloadcms/next/client'
import { QueryPresetsColumnsCell as QueryPresetsColumnsCell_2b8867833a34864a02ddf429b0728a40 } from '@payloadcms/next/client'
import { QueryPresetsColumnField as QueryPresetsColumnField_2b8867833a34864a02ddf429b0728a40 } from '@payloadcms/next/client'
import { QueryPresetsGroupByCell as QueryPresetsGroupByCell_2b8867833a34864a02ddf429b0728a40 } from '@payloadcms/next/client'
import { QueryPresetsGroupByField as QueryPresetsGroupByField_2b8867833a34864a02ddf429b0728a40 } from '@payloadcms/next/client'
import { AccessLogout as AccessLogout_1e06d9e4b84c36241b44dd06ef2a0b42 } from '../../../auth/AccessLogout'
import { Icon as Icon_cb461780b1aeffaed191518352c7b455 } from '../../../brand/Graphics'
import { Logo as Logo_cb461780b1aeffaed191518352c7b455 } from '../../../brand/Graphics'
import { CaseSelector as CaseSelector_d1dbf58ea05c5ab197792cf19d817e8a } from '../../../nav/CaseSelector'
import { NavLinks as NavLinks_6ca9430ae7c6df35b1230cf5fa2c7186 } from '../../../views/NavLinks'
import { ListStyles as ListStyles_3472cfca6475e1854199751509725bf1 } from '../../../lists/ListStyles'
import { BrandStyles as BrandStyles_bf1e8c89024d3d42617a9e23c04e99d4 } from '../../../brand/BrandStyles'
import { TenantSelectionProvider as TenantSelectionProvider_d6d5f193a167989e2ee7d14202901e62 } from '@payloadcms/plugin-multi-tenant/rsc'
import { DeadlinesView as DeadlinesView_152ac05b249e6a602f6992eb96507448 } from '../../../views/DeadlinesView'
import { FindView as FindView_4e6e6be57f2aaf1a7c7d1d9a4ab4d713 } from '../../../views/FindView'
import { TimelineView as TimelineView_7d3ca059daeec0aedc6af6b6008f1569 } from '../../../views/TimelineView'
import { MissingOriginalsView as MissingOriginalsView_ac345249c44b81fb320871f1aa8a7879 } from '../../../views/MissingOriginalsView'
import { UnplacedMentionsView as UnplacedMentionsView_e773e022c472c3eaaa7fda0aebb512ef } from '../../../views/UnplacedMentionsView'
import { OldMissingLinksPath as OldMissingLinksPath_b054139f4d8d9d6545a766c2e3dd425d } from '../../../views/OldMissingLinksPath'
import { CollectionCards as CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1 } from '@payloadcms/next/rsc'
import { R2ClientUploadHandler as R2ClientUploadHandler_85cc02ed84006fcc91d3aff39dda669d } from '@payloadcms/storage-r2/client'

/** @type import('payload').ImportMap */
export const importMap = {
  "@payloadcms/plugin-multi-tenant/client#WatchTenantCollection": WatchTenantCollection_1d0591e3cf4f332c83a86da13a0de59a,
  "@payloadcms/plugin-multi-tenant/client#TenantField": TenantField_1d0591e3cf4f332c83a86da13a0de59a,
  "/peek/PeekCell#PeekCell": PeekCell_59d3dd471a856ffff6c6d6ffc523854d,
  "/lists/HideCaseColumn#HideCaseColumn": HideCaseColumn_0a7829763372fe9a7b9ba3837fe72950,
  "@payloadcms/plugin-multi-tenant/client#AssignTenantFieldTrigger": AssignTenantFieldTrigger_1d0591e3cf4f332c83a86da13a0de59a,
  "/peek/SourceText#SourceText": SourceText_cf7a011c59a83eb2dd521d675497bc79,
  "@payloadcms/next/rsc#FolderTableCell": FolderTableCell_f9c02e79a4aed9a3924487c0cd4cafb1,
  "@payloadcms/next/rsc#FolderField": FolderField_f9c02e79a4aed9a3924487c0cd4cafb1,
  "@payloadcms/next/client#FolderTypeField": FolderTypeField_2b8867833a34864a02ddf429b0728a40,
  "@payloadcms/next/client#QueryPresetsAccessCell": QueryPresetsAccessCell_2b8867833a34864a02ddf429b0728a40,
  "@payloadcms/next/client#QueryPresetsWhereCell": QueryPresetsWhereCell_2b8867833a34864a02ddf429b0728a40,
  "@payloadcms/next/client#QueryPresetsWhereField": QueryPresetsWhereField_2b8867833a34864a02ddf429b0728a40,
  "@payloadcms/next/client#QueryPresetsColumnsCell": QueryPresetsColumnsCell_2b8867833a34864a02ddf429b0728a40,
  "@payloadcms/next/client#QueryPresetsColumnField": QueryPresetsColumnField_2b8867833a34864a02ddf429b0728a40,
  "@payloadcms/next/client#QueryPresetsGroupByCell": QueryPresetsGroupByCell_2b8867833a34864a02ddf429b0728a40,
  "@payloadcms/next/client#QueryPresetsGroupByField": QueryPresetsGroupByField_2b8867833a34864a02ddf429b0728a40,
  "/auth/AccessLogout#AccessLogout": AccessLogout_1e06d9e4b84c36241b44dd06ef2a0b42,
  "/brand/Graphics#Icon": Icon_cb461780b1aeffaed191518352c7b455,
  "/brand/Graphics#Logo": Logo_cb461780b1aeffaed191518352c7b455,
  "/nav/CaseSelector#CaseSelector": CaseSelector_d1dbf58ea05c5ab197792cf19d817e8a,
  "/views/NavLinks#NavLinks": NavLinks_6ca9430ae7c6df35b1230cf5fa2c7186,
  "/lists/ListStyles#ListStyles": ListStyles_3472cfca6475e1854199751509725bf1,
  "/brand/BrandStyles#BrandStyles": BrandStyles_bf1e8c89024d3d42617a9e23c04e99d4,
  "@payloadcms/plugin-multi-tenant/rsc#TenantSelectionProvider": TenantSelectionProvider_d6d5f193a167989e2ee7d14202901e62,
  "/views/DeadlinesView#DeadlinesView": DeadlinesView_152ac05b249e6a602f6992eb96507448,
  "/views/FindView#FindView": FindView_4e6e6be57f2aaf1a7c7d1d9a4ab4d713,
  "/views/TimelineView#TimelineView": TimelineView_7d3ca059daeec0aedc6af6b6008f1569,
  "/views/MissingOriginalsView#MissingOriginalsView": MissingOriginalsView_ac345249c44b81fb320871f1aa8a7879,
  "/views/UnplacedMentionsView#UnplacedMentionsView": UnplacedMentionsView_e773e022c472c3eaaa7fda0aebb512ef,
  "/views/OldMissingLinksPath#OldMissingLinksPath": OldMissingLinksPath_b054139f4d8d9d6545a766c2e3dd425d,
  "@payloadcms/next/rsc#CollectionCards": CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1,
  "@payloadcms/storage-r2/client#R2ClientUploadHandler": R2ClientUploadHandler_85cc02ed84006fcc91d3aff39dda669d
}
