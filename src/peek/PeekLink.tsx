'use client'

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

import { isPeek, type Peek, type PeekRef } from './shape'
import './peek.css'

/**
 * Where peeks come from and where a record opens. The admin screen uses the defaults; a public
 * page would wrap its content in a `PeekSettings` provider with its own addresses.
 */
export type PeekSettingsValue = {
  /** The address peeks are fetched from: `<endpoint>/<type>/<id>`. */
  endpoint: string
  /** Where a record opens: `<recordBase>/<type>/<id>`. */
  recordBase: string
  /** How many peeks can be open inside one another. A link deeper than this just opens. */
  maxDepth: number
}

const defaults: PeekSettingsValue = {
  endpoint: '/api/peek',
  maxDepth: 4,
  recordBase: '/admin/collections',
}

const Settings = createContext<PeekSettingsValue>(defaults)
/** How many peeks this link sits inside. */
const Depth = createContext(0)

export const PeekSettings = ({
  children,
  ...value
}: Partial<PeekSettingsValue> & { children: ReactNode }) => (
  <Settings.Provider value={{ ...defaults, ...value }}>{children}</Settings.Provider>
)

export const recordHref = (settings: PeekSettingsValue, ref: Pick<PeekRef, 'id' | 'type'>) =>
  `${settings.recordBase}/${ref.type}/${ref.id}`

/** Peeks already fetched on this page, so going back up a chain costs nothing. */
const fetched = new Map<string, Promise<Peek | null>>()

export const loadPeek = (
  endpoint: string,
  ref: Pick<PeekRef, 'id' | 'type'>,
): Promise<Peek | null> => {
  const key = `${endpoint}/${ref.type}/${ref.id}`
  let found = fetched.get(key)
  if (!found) {
    found = fetch(key, { credentials: 'same-origin' })
      .then(async (response) => {
        const body: unknown = response.ok ? await response.json() : null
        return isPeek(body) ? body : null
      })
      .catch(() => null)
    fetched.set(key, found)
    // A failed fetch is not kept, so the next look tries again.
    void found.then((peek) => peek ?? fetched.delete(key))
  }
  return found
}

/** The peek at a record, once it has been fetched; `null` if there is none to show. */
export const usePeek = (ref: Pick<PeekRef, 'id' | 'type'>, wanted = true) => {
  const { endpoint } = useContext(Settings)
  const { id, type } = ref
  const [peek, setPeek] = useState<Peek | null | undefined>(undefined)
  useEffect(() => {
    if (!wanted) return undefined
    let current = true
    void loadPeek(endpoint, { id, type }).then((found) => {
      if (current) setPeek(found)
    })
    return () => {
      current = false
    }
  }, [endpoint, id, type, wanted])
  return peek
}

type Place = { left: number } & ({ top: number } | { bottom: number })

/** Below the link if there is room, else above it, and always inside the window. */
const placeNear = (anchor: HTMLElement): Place => {
  const rect = anchor.getBoundingClientRect()
  const width = Math.min(352, window.innerWidth - 16)
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
  return window.innerHeight - rect.bottom > 280 || rect.top < 280
    ? { left, top: rect.bottom + 4 }
    : { bottom: window.innerHeight - rect.top + 4, left }
}

/**
 * The open peeks, innermost last. Escape closes the innermost, wherever the keyboard focus is,
 * since a peek opened by pointing does not take the focus.
 */
const openPeeks: (() => void)[] = []
const onEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && openPeeks.length > 0) openPeeks.at(-1)?.()
}

const openDelay = 250
const closeDelay = 300

/**
 * A link to a record that shows its peek when pointed at, focused or tapped. On a touch screen
 * the first tap shows the peek and the second follows the link. Escape closes the innermost peek.
 */
export const PeekLink = ({
  children,
  href: linkTo,
  to,
}: {
  children?: ReactNode
  /** Where the link itself goes, if not to the record, such as a filtered list. */
  href?: string
  to: PeekRef
}) => {
  const settings = useContext(Settings)
  const depth = useContext(Depth)
  const href = recordHref(settings, to)
  const target = linkTo ?? href
  const label = children ?? to.label
  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState<Place>()
  const anchor = useRef<HTMLAnchorElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const cardId = useId()
  const peek = usePeek(to, open)

  const show = useCallback(() => {
    clearTimeout(timer.current)
    if (anchor.current) setPlace(placeNear(anchor.current))
    setOpen(true)
  }, [])
  const later = (action: () => void, delay: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(action, delay)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return undefined
    const close = () => {
      setOpen(false)
      if (anchor.current?.parentElement?.contains(document.activeElement)) anchor.current.focus()
    }
    openPeeks.push(close)
    if (openPeeks.length === 1) document.addEventListener('keydown', onEscape)
    return () => {
      openPeeks.splice(openPeeks.indexOf(close), 1)
      if (openPeeks.length === 0) document.removeEventListener('keydown', onEscape)
    }
  }, [open])

  if (depth >= settings.maxDepth) return <a href={target}>{label}</a>

  return (
    <span
      className="peek"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') later(show, open ? 0 : openDelay)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') later(() => setOpen(false), closeDelay)
      }}
    >
      <a
        aria-controls={open ? cardId : undefined}
        aria-expanded={open}
        className="peek__link"
        href={target}
        onClick={(event) => {
          // A first tap on a touch screen shows the peek; the next one follows the link.
          if (
            !open &&
            event.nativeEvent instanceof PointerEvent &&
            event.nativeEvent.pointerType === 'touch'
          ) {
            event.preventDefault()
            show()
          }
        }}
        onFocus={show}
        ref={anchor}
      >
        {label}
      </a>
      {/* On the page itself, so no table or panel around the link can clip or cover it. */}
      {open && place
        ? createPortal(
            <span
              aria-label={`${peek?.kind ?? 'Record'}: ${to.label}`}
              className="peek__card"
              id={cardId}
              role="dialog"
              style={{ ...place, zIndex: 1000 + depth }}
            >
              <button
                aria-label="Close"
                className="peek__close"
                onClick={() => setOpen(false)}
                type="button"
              >
                ×
              </button>
              <Depth.Provider value={depth + 1}>
                <PeekBody href={href} peek={peek} to={to} />
              </Depth.Provider>
            </span>,
            document.body,
          )
        : null}
    </span>
  )
}

/** What a peek shows: its kind, its heading as a link, a few facts and a short passage. */
const PeekBody = ({ href, peek, to }: { href: string; peek?: Peek | null; to: PeekRef }) => {
  if (peek === undefined) return <span className="peek__muted">Loading…</span>
  if (peek === null) return <span className="peek__muted">Nothing to show for this record.</span>
  return (
    <>
      <span className="peek__kind">{peek.kind}</span>
      <a className="peek__title" href={href}>
        {/* A section keeps its pinpoint: "Act, s 12(3)" rather than just the Act. */}
        {to.label.startsWith(peek.ref.label) ? to.label : peek.ref.label}
      </a>
      {peek.gist ? <span className="peek__gist">{peek.gist}</span> : null}
      {peek.facts.length > 0 ? (
        <span className="peek__facts">
          {peek.facts.map((fact) => (
            <span className="peek__fact" key={fact.label}>
              <span className="peek__label">{fact.label}</span>
              <span>
                {'refs' in fact
                  ? fact.refs.map((ref, index) => (
                      <span key={`${ref.type}-${ref.id}`}>
                        {index > 0 ? ', ' : null}
                        <PeekLink to={ref} />
                      </span>
                    ))
                  : fact.text}
              </span>
            </span>
          ))}
        </span>
      ) : null}
      {peek.excerpt ? (
        <span className="peek__excerpt">
          {(peek.excerptParts ?? [peek.excerpt]).map((part, index) =>
            typeof part === 'string' ? (
              part
            ) : (
              <PeekLink key={index} to={part.ref}>
                {part.text}
              </PeekLink>
            ),
          )}
        </span>
      ) : null}
    </>
  )
}
