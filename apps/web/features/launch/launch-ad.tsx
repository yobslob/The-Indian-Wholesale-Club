'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { dressOf, LAUNCH, openingDay } from './words';

const RISE_MS = 280;
const SWIPE_PX = 8;

/**
 * D-240: the state's opening among the navbar's ads (features/shell/first-order-ad.tsx): a January kite caught on the bar. A
 * tap opens the state's page, a swipe sends it back up, as the others.
 */
export function LaunchAd({
  slug,
  name,
  opensAt,
  open,
}: {
  slug: string;
  name: string;
  opensAt: string;
  open: boolean;
}): React.JSX.Element | null {
  const [phase, setPhase] = useState<'down' | 'up' | 'gone'>('down');
  const pressed = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  useEffect(() => {
    if (phase !== 'up') return;
    const timer = window.setTimeout(() => setPhase('gone'), RISE_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);
  if (phase === 'gone') return null;
  const [one, two] = dressOf(slug).ad;
  const when = open ? LAUNCH.open : openingDay(opensAt);
  return (
    <div className="foa font-ui">
      <Link
        href={`/states/${slug}`}
        prefetch={false}
        draggable={false}
        aria-label={`${one} ${two}. ${name}: ${open ? LAUNCH.open : LAUNCH.opens(when)}.`}
        className="foa-ad foa-sway"
        data-up={phase === 'up' ? '' : undefined}
        style={{ '--ax': '62px' } as React.CSSProperties}
        onPointerDown={(e) => {
          swiped.current = false;
          pressed.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const from = pressed.current;
          if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) >= SWIPE_PX) {
            pressed.current = null;
            swiped.current = true;
            setPhase('up');
          }
        }}
        onPointerUp={() => {
          pressed.current = null;
        }}
        onClick={(e) => {
          if (swiped.current) e.preventDefault();
        }}
      >
        <svg width="124" height="142" viewBox="0 0 124 142" aria-hidden="true">
          <path d="M62-120V8" stroke="#1e1b16" strokeWidth="1.2" />
          <path d="M62 6 122 66 62 126 2 66Z" fill="#c8372d" />
          <path d="M62 6 122 66H2Z" fill="#a62a22" />
          <path
            d="M2 66Q62 20 122 66M62 6V126"
            fill="none"
            stroke="#3a1c14"
            strokeOpacity=".35"
            strokeWidth="1.4"
          />
          <path d="M62 126 48 142H76Z" fill="#f0b23c" />
          <text x="62" y="57" textAnchor="middle" fontSize="14" fontWeight={700} fill="#fbf8f3">
            {one}
          </text>
          <text x="62" y="75" textAnchor="middle" fontSize="16" fontWeight={700} fill="#fbf8f3">
            {two}
          </text>
          <text x="62" y="93" textAnchor="middle" fontSize="11.5" fontWeight={700} fill="#ffd98f">
            {when}
          </text>
        </svg>
      </Link>
    </div>
  );
}
