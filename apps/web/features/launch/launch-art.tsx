/**
 * D-240: the launch hero's drawing, in the page itself (about 3 KB; no image to fetch). Gujarat's: the white Rann under a
 * winter evening, bhunga huts, and January's kites. Any other state: the same evening without them. Decoration only.
 * kite() and hut() are called, not drawn as components: the share picture (app/share/states) takes plain elements in an <svg>.
 */
const NIGHT = '#1d1a38';
const DUSK = '#5a2a4d';
const GLOW = '#d98a4b';
const SALT = '#efe4d3';
const SHADE = '#cdb9a6';
const HUT = '#8a4a2f';
const THATCH = '#5b3320';
const LIME = '#f6ecdc';

/** A patang: two triangles of colour, its bow, its tail and the line that runs off to a rooftop. */
function kite({
  x,
  y,
  s,
  a,
  b,
  turn,
}: {
  x: number;
  y: number;
  s: number;
  a: string;
  b: string;
  turn: number;
}): React.JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <path
        d="M0 52Q-30 210-120 330"
        fill="none"
        stroke="#fff"
        strokeOpacity=".35"
        strokeWidth="1.2"
      />
      <path d="M0-50 44 0 0 52-44 0Z" fill={a} />
      <path d="M0-50 44 0H-44Z" fill={b} />
      <path
        d="M-44 0Q0-34 44 0M0-50V52"
        fill="none"
        stroke="#3a1c14"
        strokeOpacity=".55"
        strokeWidth="1.6"
      />
      <path d="M0 52-12 72H12Z" fill={b} />
    </g>
  );
}

function hut({ x, y, s }: { x: number; y: number; s: number }): React.JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-46 0V-44Q0-54 46-44V0Q0 8-46 0Z" fill={HUT} />
      <path
        d="M-46-14Q0-6 46-14M-46-34Q0-42 46-34"
        fill="none"
        stroke={LIME}
        strokeWidth="2.4"
        strokeDasharray="2 5"
      />
      <path d="M-11 4V-28Q0-36 11-28V4Z" fill="#2a130d" />
      <path d="M-62-38Q-22-62 0-98 22-62 62-38 0-58-62-38Z" fill={THATCH} />
      <circle cx="-28" cy="-24" r="3.4" fill={LIME} />
      <circle cx="28" cy="-24" r="3.4" fill={LIME} />
    </g>
  );
}

export function LaunchArt({
  art,
  className,
  size,
}: {
  art: 'kites' | 'plain';
  className?: string;
  size?: { width: number; height: number };
}): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMaxYMax slice"
      className={className}
      {...size}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="launch-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={NIGHT} />
          <stop offset=".55" stopColor={DUSK} />
          <stop offset="1" stopColor={GLOW} />
        </linearGradient>
        <linearGradient id="launch-salt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SHADE} />
          <stop offset=".3" stopColor={SALT} />
        </linearGradient>
      </defs>
      <path d="M0 0H1600V800H0Z" fill="url(#launch-sky)" />
      <g data-sky="">
        <circle cx="1235" cy="520" r="92" fill="#fbeed3" />
        <circle cx="1235" cy="520" r="150" fill="#fbeed3" fillOpacity=".12" />
      </g>
      <path d="M0 772Q420 752 800 764T1600 752V1000H0Z" fill="url(#launch-salt)" />
      <path
        d="M690 812 780 800 850 822 960 806 1040 830 1170 810 1290 836 1430 812 1600 834M780 800 760 870 850 822M960 806 1000 900 1040 830M1170 810 1200 890 1290 836M1000 900 900 1000M1200 890 1330 1000M1430 812 1460 900 1600 940"
        fill="none"
        stroke={SHADE}
        strokeWidth="2.5"
      />
      {art === 'kites' ? (
        <g>
          {hut({ x: 1330, y: 806, s: 1.35 })}
          {hut({ x: 1482, y: 818, s: 1.05 })}
          <g data-sky="">
            {kite({ x: 1080, y: 330, s: 1.25, a: '#c8372d', b: '#f0b23c', turn: 18 })}
            {kite({ x: 1390, y: 235, s: 0.95, a: '#1f7a6d', b: '#f3e3c4', turn: -14 })}
            {kite({ x: 905, y: 485, s: 0.62, a: '#f0b23c', b: '#c8372d', turn: 8 })}
            {kite({ x: 1510, y: 440, s: 0.6, a: '#d8568a', b: '#f3e3c4', turn: 24 })}
          </g>
        </g>
      ) : null}
    </svg>
  );
}

/** A phone's hero has no room for the sky beside the words: one kite by the headline instead (launch-hero.module.css). */
export function LoneKite({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg viewBox="-60 -60 120 200" className={className} aria-hidden="true">
      {kite({ x: 0, y: 0, s: 1, a: '#c8372d', b: '#f0b23c', turn: 18 })}
    </svg>
  );
}
