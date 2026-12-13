'use client'
import type { ReactNode } from 'react'

import './brand.scss'

/** What a provider wraps: the rest of the admin, never a promise. */
type Children = Exclude<ReactNode, PromiseLike<unknown>>

/** Loads the admin's typeface, as ListStyles does the list styles. */
export const BrandStyles = ({ children }: { children: Children }) => children
