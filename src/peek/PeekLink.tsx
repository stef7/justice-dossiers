'use client';

import { useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import type { MouseEvent, PointerEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';

import type { Peek, PeekRef } from './shape';
import { Depth, recordHref, Settings, usePeek } from './usePeek';
import './peek.css';

type Place = { left: number } & ({ top: number } | { bottom: number });

/** Below the link if there is room, else above it, and always inside the window. */
const placeNear = (anchor: HTMLElement) => {
  const rect = anchor.getBoundingClientRect();
  const width = Math.min(352, window.innerWidth - 16);
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
  return window.innerHeight - rect.bottom > 280 || rect.top < 280
    ? { left, top: rect.bottom + 4 }
    : { bottom: window.innerHeight - rect.top + 4, left };
};

/**
 * The open peeks, innermost last. Escape closes the innermost, wherever the keyboard focus is,
 * since a peek opened by pointing does not take the focus.
 */
const openPeeks: (() => void)[] = [];
const onEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && openPeeks.length > 0) openPeeks.at(-1)?.();
};

const openDelay = 250;
const closeDelay = 300;

/** While a peek is open, Escape closes it and puts the focus back on its link if it was inside. */
const useEscapeCloses = (
  open: boolean,
  setOpen: (open: boolean) => void,
  anchor: RefObject<HTMLAnchorElement | null>,
) => {
  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      if (anchor.current?.parentElement?.contains(document.activeElement)) anchor.current.focus();
    };
    openPeeks.push(close);
    if (openPeeks.length === 1) document.addEventListener('keydown', onEscape);
    return () => {
      openPeeks.splice(openPeeks.indexOf(close), 1);
      if (openPeeks.length === 0) document.removeEventListener('keydown', onEscape);
    };
  }, [open, setOpen, anchor]);
};

/**
 * Whether a peek is open and where, with a way to show it now and handlers that open it on
 * hover or a first tap.
 */
const useOpening = () => {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Place>();
  const anchor = useRef<HTMLAnchorElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback(() => {
    clearTimeout(timer.current);
    if (anchor.current) setPlace(placeNear(anchor.current));
    setOpen(true);
  }, []);
  const later = (action: () => void, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(action, delay);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEscapeCloses(open, setOpen, anchor);
  /** Pointing with a mouse opens the peek after a pause, and leaving closes it after one. */
  const hover = {
    onPointerEnter: (event: PointerEvent<HTMLSpanElement>) => {
      if (event.pointerType === 'mouse') later(show, open ? 0 : openDelay);
    },
    onPointerLeave: (event: PointerEvent<HTMLSpanElement>) => {
      if (event.pointerType === 'mouse') later(() => setOpen(false), closeDelay);
    },
  };
  /**
   * A first tap on a touch screen shows the peek; the next one follows the link. A tap also
   * focuses the link before its click arrives, so what the pointer was, and whether the peek was
   * already open, is noted when it goes down rather than read at the click.
   */
  const press = useRef<{ touch: boolean; wasOpen: boolean }>(undefined);
  const onPointerDown = (event: PointerEvent<HTMLAnchorElement>) => {
    press.current = { touch: event.pointerType !== 'mouse', wasOpen: open };
  };
  const onFocus = () => {
    // Focus from a tap waits for the click, which decides; focus from the keyboard shows the peek.
    if (!press.current?.touch) show();
  };
  const onTap = (event: MouseEvent<HTMLAnchorElement>) => {
    const pressed = press.current;
    press.current = undefined;
    if (pressed?.touch && !pressed.wasOpen) {
      event.preventDefault();
      show();
    }
  };
  return { anchor, hover, onFocus, onPointerDown, onTap, open, place, setOpen };
};

/**
 * The card a peek shows in, placed by its link, with a button that closes it. It sits on the
 * page itself, so no table or panel around the link can clip or cover it.
 */
const PeekCard = ({
  depth,
  href,
  id,
  onClose,
  peek,
  place,
  to,
}: {
  depth: number;
  href: string;
  id: string;
  onClose: () => void;
  peek: Peek | null | undefined;
  place: Place;
  to: PeekRef;
}) =>
  createPortal(
    <span
      aria-label={`${peek?.kind ?? 'Record'}: ${to.label}`}
      className="peek__card"
      id={id}
      role="dialog"
      style={{ ...place, zIndex: 1000 + depth }}
    >
      <button aria-label="Close" className="peek__close" onClick={onClose} type="button">
        ×
      </button>
      <Depth.Provider value={depth + 1}>
        <PeekBody href={href} peek={peek} to={to} />
      </Depth.Provider>
    </span>,
    document.body,
  );

/**
 * A link to a record that shows its peek when pointed at, focused or tapped. On a touch screen
 * the first tap shows the peek and the second follows the link. Escape closes the innermost peek.
 */
export const PeekLink = ({
  children,
  href: linkTo,
  to,
}: {
  children?: ReactNode;
  /** Where the link itself goes, if not to the record, such as a filtered list. */
  href?: string;
  to: PeekRef;
}) => {
  const settings = useContext(Settings);
  const depth = useContext(Depth);
  const href = recordHref(settings, to);
  const target = linkTo ?? href;
  const label = children ?? to.label;
  const { anchor, hover, onFocus, onPointerDown, onTap, open, place, setOpen } = useOpening();
  const cardId = useId();
  const peek = usePeek(to, open);

  if (depth >= settings.maxDepth) return <a href={target}>{label}</a>;

  return (
    <span className="peek" {...hover}>
      <a
        aria-controls={open ? cardId : undefined}
        aria-expanded={open}
        className="peek__link"
        href={target}
        onClick={onTap}
        onFocus={onFocus}
        onPointerDown={onPointerDown}
        ref={anchor}
      >
        {label}
      </a>
      {open && place ? (
        <PeekCard
          depth={depth}
          href={href}
          id={cardId}
          onClose={() => setOpen(false)}
          peek={peek}
          place={place}
          to={to}
        />
      ) : null}
    </span>
  );
};

type PeekBodyProps = { href: string; peek: Peek | null | undefined; to: PeekRef };

/** What a peek shows: its kind, its heading as a link, a few facts and a short passage. */
const PeekBody = ({ href, peek, to }: PeekBodyProps) => {
  if (peek === undefined) return <span className="peek__muted">Loading…</span>;
  if (peek === null) return <span className="peek__muted">Nothing to show for this record.</span>;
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
  );
};
