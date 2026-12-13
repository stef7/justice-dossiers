'use client'
import type { ReactNode } from 'react'

import './lists.scss'

/**
 * Loads the column widths for Payload's list screens. Payload's docs offer a provider as a
 * way to load a stylesheet; the usual place, app/(payload)/custom.scss, is left alone here
 * because that folder is generated.
 */
/** What a provider wraps: the rest of the admin, never a promise. */
type Children = Exclude<ReactNode, PromiseLike<unknown>>

export const ListStyles = ({ children }: { children: Children }): Children => children
