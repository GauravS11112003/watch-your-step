// The map legend: one symbol per barrier type, in the ink that says what kind
// of trouble it is. Green is the surface, brown is slope, black is something
// built in the way, white is passable. Shape differs as well as colour, so the
// legend still reads without colour vision.

import type { Barrier } from '../ai/barrier'

export type InkFamily = 'surface' | 'slope' | 'built' | 'clear'

export const BARRIER_INK: Record<Barrier, { family: InkFamily; meaning: string }> = {
  nothing_wrong: { family: 'clear', meaning: 'Passable' },
  rough_surface: { family: 'surface', meaning: 'Surface: slow going' },
  broken_or_raised_slab: { family: 'surface', meaning: 'Surface: a lip or a hole' },
  steep_slope: { family: 'slope', meaning: 'Slope' },
  missing_curb_ramp: { family: 'built', meaning: 'Built: no way down' },
  steps: { family: 'built', meaning: 'Built: stairs' },
  blocked_path: { family: 'built', meaning: 'Built: something in the way' },
}

export function BarrierSymbol({ barrier, size = 28 }: { barrier: Barrier; size?: number }) {
  return (
    <svg className="symbol" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      {SHAPES[barrier]}
    </svg>
  )
}

const frame = <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="none" stroke="var(--ink)" strokeWidth="1.5" />

const SHAPES: Record<Barrier, React.ReactNode> = {
  nothing_wrong: (
    <>
      <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
    </>
  ),
  rough_surface: (
    <>
      <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="var(--thicket-1)" />
      {[7, 14, 21].flatMap((x) =>
        [7, 14, 21].map((y) => <circle key={`${x}-${y}`} cx={x + (y === 14 ? 3 : 0)} cy={y} r="1.7" fill="var(--thicket-3)" />),
      )}
      {frame}
    </>
  ),
  broken_or_raised_slab: (
    <>
      <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="var(--thicket-2)" />
      <path d="M2 17 L10 13 L14 18 L20 9 L26 12" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" />
      {frame}
    </>
  ),
  steep_slope: (
    <>
      <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="var(--contour-wash)" />
      <path d="M4 9 Q14 3 24 9 M4 15 Q14 9 24 15 M4 21 Q14 15 24 21" fill="none" stroke="var(--contour)" strokeWidth="2" strokeLinecap="round" />
      <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="none" stroke="var(--contour)" strokeWidth="1.5" />
    </>
  ),
  missing_curb_ramp: (
    <>
      <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="var(--paper)" />
      <rect x="4" y="11.5" width="20" height="5" fill="var(--built)" />
      {frame}
    </>
  ),
  steps: (
    <>
      <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="var(--paper)" />
      <path d="M5 22 H11 V16 H17 V10 H23" fill="none" stroke="var(--built)" strokeWidth="3" />
      {frame}
    </>
  ),
  blocked_path: (
    <>
      <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="var(--paper)" />
      <path d="M7 7 L21 21 M21 7 L7 21" stroke="var(--built)" strokeWidth="3.4" strokeLinecap="round" />
      {frame}
    </>
  ),
}

/** Symbols for what the sensors felt, before any model has named it. */
export function FeltSymbol({ kind, size = 24 }: { kind: 'jolt' | 'slope' | 'cross_slope'; size?: number }) {
  return (
    <svg className="symbol" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      {kind === 'jolt' && (
        <>
          <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="var(--thicket-2)" />
          <path d="M3 16 H9 L12 9 L16 20 L19 14 H25" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
          {frame}
        </>
      )}
      {kind === 'slope' && SHAPES.steep_slope}
      {kind === 'cross_slope' && (
        <>
          <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="var(--contour-wash)" />
          <path d="M5 19 L23 10" stroke="var(--contour)" strokeWidth="3" strokeLinecap="round" />
          <path d="M5 23 H23" stroke="var(--contour)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 3" />
          <rect x="1.5" y="1.5" width="25" height="25" rx="3" fill="none" stroke="var(--contour)" strokeWidth="1.5" />
        </>
      )}
    </svg>
  )
}
