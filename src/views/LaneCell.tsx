'use client';

import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { PeekLink } from '../peek/PeekLink';
import type { PeekRef } from '../peek/shape';
import '../peek/peek.css';

/** One thing in a cell: when, what, and for a deadline, how it stands. */
export type LaneItem = { note?: string | undefined; to: PeekRef; when: string };

const openDelay = 150;
const closeDelay = 250;

/** Beside the cell if there is room, else on its left, and always inside the window. */
const placeBeside = (cell: HTMLElement) => {
  const rect = cell.getBoundingClientRect();
  const width = Math.min(352, window.innerWidth - 16);
  const right = rect.right + 4 + width < window.innerWidth;
  return {
    left: right ? rect.right + 4 : Math.max(8, rect.left - width - 4),
    top: Math.max(8, Math.min(rect.top, window.innerHeight - 200)),
  };
};

/** The card listing a cell's items, kept open while the pointer is on it. */
const LaneCard = ({
  items,
  onEnter,
  onLeave,
  place,
}: {
  items: LaneItem[];
  onEnter: () => void;
  onLeave: () => void;
  place: { left: number; top: number };
}) =>
  createPortal(
    <div
      className="peek__card dossier-lanes__card"
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      role="tooltip"
      style={place}
    >
      <ul>
        {items.map((item) => (
          <li key={`${item.to.type}-${item.to.id}`}>
            <span className="peek__muted">{item.when}</span>
            <br />
            <PeekLink to={item.to} />
            {item.note ? <span className="peek__muted"> ({item.note})</span> : null}
          </li>
        ))}
      </ul>
    </div>,
    document.body,
  );

/**
 * A cell of the lanes: its marks, and on pointing at it or focusing it, a card listing what is in
 * it, each with its own preview. Clicking the marks jumps to the first entry in the list below.
 */
export const LaneCell = ({
  children,
  className,
  href,
  items,
}: {
  children: ReactNode;
  className?: string | undefined;
  href: string;
  items: LaneItem[];
}) => {
  const cell = useRef<HTMLTableCellElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [place, setPlace] = useState<{ left: number; top: number }>();
  const later = (action: () => void, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(action, delay);
  };
  const open = () =>
    later(() => {
      if (cell.current) setPlace(placeBeside(cell.current));
    }, openDelay);
  const close = () => later(() => setPlace(undefined), closeDelay);
  return (
    <td
      className={className}
      onBlur={close}
      onFocus={open}
      onPointerEnter={open}
      onPointerLeave={close}
      ref={cell}
    >
      <a href={href}>{children}</a>
      {place ? (
        <LaneCard
          items={items}
          onEnter={() => clearTimeout(timer.current)}
          onLeave={close}
          place={place}
        />
      ) : null}
    </td>
  );
};
