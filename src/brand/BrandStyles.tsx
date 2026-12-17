'use client';
import type { ReactNode } from 'react';

import './brand.scss';

/** What a provider wraps: the rest of the admin, never a promise. */
type Children = Exclude<ReactNode, PromiseLike<unknown>>;

/** Loads the admin's typeface and the styles for the site's icon, as ListStyles does for lists. */
export const BrandStyles = ({ children }: { children: Children }) => children;
