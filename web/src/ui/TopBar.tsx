// The shared top bar. The mark is the two symbols every course is made of:
// the start triangle and a control circle, joined by a leg.

export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
      <path d="M3 25 L8.5 13.5 L14 25 Z" strokeLinejoin="round" />
      <path d="M11.5 16.5 L18 10.5" strokeLinecap="round" />
      <circle cx="22" cy="7.5" r="4.6" />
    </svg>
  )
}

export function TopBar({ page, nav = true }: { page: 'ride' | 'lab'; nav?: boolean }) {
  return (
    <header className="topbar">
      <a className="wordmark" href="#/">
        <Mark />
        Watch Your Step
      </a>
      {nav && (
        <nav aria-label="Pages">
          <a href="#/ride" aria-current={page === 'ride' ? 'page' : undefined}>
            Ride
          </a>
          <a href="#/lab" aria-current={page === 'lab' ? 'page' : undefined}>
            Vision test
          </a>
        </nav>
      )}
    </header>
  )
}
