'use client'

import type { DefaultCellComponentProps } from 'payload'

import { PeekLink } from './PeekLink'
import { usePeek } from './usePeek'
import { isPeekType } from './shape'
import type { PeekRef } from './shape'

/** As many related records as a list cell shows, like Payload's own cell. */
const shown = 3

type Stored = number | string | { relationTo?: string; value?: unknown; id?: unknown }

/** The records a relationship column holds, however the list stores them. */
const refsIn = (cellData: unknown, relationTo: unknown): Omit<PeekRef, 'label'>[] =>
  (Array.isArray(cellData) ? cellData : cellData == null ? [] : [cellData])
    .map((item: Stored) => {
      if (typeof item === 'object' && item !== null) {
        if ('relationTo' in item) {
          const value =
            typeof item.value === 'object' && item.value !== null && 'id' in item.value
              ? item.value.id
              : item.value
          return { id: Number(value), type: item.relationTo }
        }
        return { id: Number(item.id), type: relationTo }
      }
      return { id: Number(item), type: relationTo }
    })
    .filter((ref): ref is Omit<PeekRef, 'label'> => isPeekType(ref.type) && ref.id > 0)

/** One related record, named once its peek has come. */
const Related = ({ to }: { to: Omit<PeekRef, 'label'> }) => {
  const peek = usePeek(to)
  if (peek === null) return null
  return <PeekLink to={{ ...to, label: peek?.ref.label ?? '…' }} />
}

/** A list column that names related records as peek links. */
export const PeekCell = ({ cellData, field }: DefaultCellComponentProps) => {
  const refs = refsIn(cellData, 'relationTo' in field ? field.relationTo : undefined)
  return (
    <span>
      {refs.slice(0, shown).map((ref, index) => (
        <span key={`${ref.type}-${ref.id}`}>
          {index > 0 ? ', ' : null}
          <Related to={ref} />
        </span>
      ))}
      {refs.length > shown ? ` and ${refs.length - shown} more` : null}
    </span>
  )
}
