// Ride mode: the phone screen while it is clipped to something on wheels.
// Everything here stays on the phone. Nothing is uploaded from this page.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CourseMap, { type CourseControl, type LngLat } from '../map/CourseMap'
import { FeltSymbol } from '../ui/legend'
import { Mark, TopBar } from '../ui/TopBar'
import { openRearCamera } from './camera'
import { CROSS_SLOPE_LIMIT_PCT, PROFILES, RAMP_SLOPE_LIMIT_PCT, WALK_SLOPE_LIMIT_PCT, type ProfileId } from './profiles'
import { requestMotionAccess, RideSession, type LiveReading, type RideSource } from './session'
import { SimulatedRide } from './simulated'
import type { EventKind, RideEvent } from './store'
import './ride.css'

type Stage = 'intro' | 'level' | 'riding' | 'summary'

const pct = (value: number | null) => (value === null ? '–' : `${Math.abs(value).toFixed(1)}%`)

function distanceParts(metres: number): [string, string] {
  const miles = metres / 1609.344
  return miles < 0.1 ? [String(Math.round(metres * 3.28084)), 'ft'] : [miles.toFixed(2), 'mi']
}

const KIND_NAME: Record<EventKind, string> = { jolt: 'Bump', slope: 'Steep slope', cross_slope: 'Sideways tilt' }

function describe(event: RideEvent): string {
  if (event.kind === 'jolt') return `Bump, ${event.peakG!.toFixed(2)} g`
  if (event.kind === 'slope') return `Steep slope, ${pct(event.slopePct)}`
  return `Sideways tilt, ${pct(event.crossSlopePct)}`
}

/** Where each noted spot sits along the track, for the map. */
function toControls(events: RideEvent[], track: LngLat[]): CourseControl[] {
  return events
    .filter((e) => e.lat !== null && e.lng !== null)
    .map((e) => {
      let nearest = 0
      let best = Infinity
      track.forEach(([lng, lat], i) => {
        const d = (lng - e.lng!) ** 2 + (lat - e.lat!) ** 2
        if (d < best) {
          best = d
          nearest = i
        }
      })
      return { n: e.n, lng: e.lng!, lat: e.lat!, along: track.length > 1 ? nearest / (track.length - 1) : 0, label: describe(e), ground: e.kind === 'jolt' ? ('surface' as const) : ('slope' as const) }
    })
}

export default function RidePage() {
  const [stage, setStage] = useState<Stage>('intro')
  const [profile, setProfile] = useState<ProfileId>('wheels')
  const [problems, setProblems] = useState<string[]>([])
  const [levelError, setLevelError] = useState('')
  const [live, setLive] = useState<LiveReading | null>(null)
  const [events, setEvents] = useState<RideEvent[]>([])
  const [track, setTrack] = useState<LngLat[]>([])
  const [street, setStreet] = useState<string | null>(null)
  const [focus, setFocus] = useState<number | null>(null)
  const [simulated, setSimulated] = useState(false)
  const [hasCamera, setHasCamera] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const session = useRef<RideSource | null>(null)
  const stream = useRef<MediaStream | null>(null)

  // Refresh the on-screen numbers four times a second while a session is live.
  useEffect(() => {
    if (stage !== 'level' && stage !== 'riding') return
    const timer = setInterval(() => {
      const ride = session.current
      if (!ride) return
      setLive(ride.live())
      setTrack((old) => (old.length === ride.ride.track.length ? old : [...ride.ride.track]))
    }, 250)
    return () => clearInterval(timer)
  }, [stage])

  // Stop the camera and sensors if the page is closed mid-ride.
  useEffect(
    () => () => {
      void session.current?.end()
      stream.current?.getTracks().forEach((t) => t.stop())
    },
    [],
  )

  const attach = (ride: RideSource) => {
    ride.onEvent = (event) => setEvents((list) => [...list, event])
    ride.listen()
    session.current = ride
    setEvents([])
    setTrack([])
    setStreet(null)
    setFocus(null)
    setSimulated(ride.simulated)
  }

  async function start() {
    // Motion access first: iOS only allows the question directly inside a tap.
    const motionOk = await requestMotionAccess()
    const notes: string[] = []
    if (!motionOk) notes.push('Motion access was refused, so bumps and slope cannot be measured.')

    let cameraOk = false
    try {
      stream.current = await openRearCamera()
      video.current!.srcObject = stream.current
      await video.current!.play()
      cameraOk = true
    } catch {
      notes.push('No camera access, so spots will be saved without a photo.')
    }
    if (!('geolocation' in navigator)) notes.push('No location on this device, so spots cannot be placed on the map.')

    attach(new RideSession(profile, cameraOk ? video.current : null))
    setHasCamera(cameraOk)
    setProblems(notes)
    setStage('level')
  }

  async function startSimulated() {
    const ride = new SimulatedRide(profile)
    attach(ride)
    await ride.begin()
    setLive(ride.live())
    setStage('riding')
  }

  async function setLevelAndGo() {
    const ride = session.current!
    const ok = ride.setLevel()
    if (!ok && PROFILES[profile].checkSlopes) {
      setLevelError(
        ride.live().sensorAlive
          ? 'The camera is pointing straight down. Tilt the phone up so it sees the path ahead, then try again.'
          : 'No motion data yet. Check that motion access is allowed for this site, then try again.',
      )
      return
    }
    setLevelError('')
    await ride.begin()
    setStage('riding')
  }

  async function finish() {
    const ride = session.current!
    await ride.end()
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    setHasCamera(false)
    setLive(ride.live())
    setTrack([...ride.ride.track])
    setEvents([...ride.events])
    session.current = null
    setStage('summary')
  }

  const controls = useMemo(() => toControls(events, track), [events, track])
  const rider = useMemo(
    () => (live?.position ? { ...live.position, bearing: live.bearing ?? 0 } : null),
    [live?.position, live?.bearing],
  )
  const onStreet = useCallback((name: string | null) => setStreet(name), [])
  const pick = useCallback((n: number) => {
    setFocus(n)
    document.getElementById(`spot-${n}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])

  const checkSlopes = PROFILES[profile].checkSlopes
  const crossOver = live?.crossSlopePct != null && Math.abs(live.crossSlopePct) > CROSS_SLOPE_LIMIT_PCT
  const slopeOver = live?.slopePct != null && Math.abs(live.slopePct) > WALK_SLOPE_LIMIT_PCT
  const [distance, unit] = distanceParts(live?.distanceM ?? 0)
  const last = events[events.length - 1]
  const steady = live ? live.shakeG < 0.04 : false

  return (
    <div className={`ride stage-${stage} ${hasCamera ? 'has-camera' : ''}`}>
      {stage !== 'riding' && <TopBar page="ride" nav={stage === 'intro' || stage === 'summary'} />}

      {/* The video element lives for the whole page so the stream can attach before it is shown. */}
      <video ref={video} className="camera" playsInline muted aria-label="Camera view of the path ahead" />

      {stage === 'intro' && (
        <main className="sheet intro">
          <h1>So the next person doesn’t have to.</h1>
          <p className="lede">
            Clip this phone to anything on wheels, camera facing the path ahead, and roll. It draws your line and
            circles every bump and slope it feels.
          </p>

          <fieldset className="profiles">
            <legend className="label">What are you riding?</legend>
            {Object.values(PROFILES).map((p) => (
              <label key={p.id} className={profile === p.id ? 'chosen' : ''}>
                <input type="radio" name="profile" checked={profile === p.id} onChange={() => setProfile(p.id)} />
                <span className="profile-name">{p.name}</span>
                <span className="profile-hint">{p.hint}</span>
              </label>
            ))}
          </fieldset>

          <ul className="key" aria-label="What the phone draws">
            <li>
              <svg viewBox="0 0 30 30" aria-hidden="true">
                <path d="M15 5 L26 25 H4 Z" />
              </svg>
              You
            </li>
            <li>
              <svg viewBox="0 0 30 30" aria-hidden="true">
                <path d="M3 22 Q10 6 16 16 T27 8" />
              </svg>
              Your line
            </li>
            <li>
              <svg viewBox="0 0 30 30" aria-hidden="true">
                <circle cx="15" cy="15" r="10" />
              </svg>
              A spot it felt
            </li>
          </ul>

          <div className="actions">
            <button className="btn primary big" onClick={start}>
              Get ready
            </button>
            <button className="textlink" onClick={startSimulated}>
              No wheels handy? Watch a simulated ride
            </button>
            <p className="fine">
              You will be asked for motion, camera and location. Photos and readings are saved on this phone only.
            </p>
          </div>
        </main>
      )}

      {stage === 'level' && (
        <main className="sheet level">
          <h2>Set level</h2>
          <p>
            Check the picture shows the path ahead. Then stop on flat ground, hold still, and tap the button. Slopes
            are measured against this moment.
          </p>
          {problems.map((problem) => (
            <p key={problem} className="notice">
              {problem}
            </p>
          ))}
          {levelError && (
            <p className="notice" role="alert">
              {levelError}
            </p>
          )}
          <dl className="checks">
            <div>
              <dt>Motion sensor</dt>
              <dd>{live?.sensorAlive ? (steady ? 'Steady' : 'Moving. Hold still') : 'Waiting…'}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{live?.gpsAccuracyM != null ? `Within ${Math.round(live.gpsAccuracyM)} m` : 'Waiting…'}</dd>
            </div>
          </dl>
          <div className="actions">
            <button className="btn primary big" onClick={setLevelAndGo}>
              This is level. Start
            </button>
          </div>
        </main>
      )}

      {stage === 'riding' && live && (
        <main className="riding">
          <header className="stretch">
            <Mark size={26} />
            <p>{street ? `On ${street}` : 'Ride in progress'}</p>
            {simulated && <span className="tag">Simulated</span>}
          </header>

          <div className="map-window">
            <CourseMap mode="follow" track={track} controls={controls} rider={rider} onStreet={onStreet} />
            {!rider && <p className="map-wait">Waiting for a location fix. Bumps are still being counted.</p>}
          </div>

          <section className="readout" aria-label="Live readings">
            <dl className="figures">
              <div>
                <dt className="label">Bumps</dt>
                <dd className="figure">{live.bumps}</dd>
              </div>
              <div>
                <dt className="label">Covered</dt>
                <dd className="figure">
                  {distance}
                  <small>{unit}</small>
                </dd>
              </div>
              {checkSlopes && (
                <div className={slopeOver ? 'over' : ''}>
                  <dt className="label">
                    {slopeOver ? 'Steep ' : 'Slope '}
                    {live.slopePct != null && Math.abs(live.slopePct) >= 0.5 && (live.slopePct > 0 ? 'up' : 'down')}
                  </dt>
                  <dd className="figure">{pct(live.slopePct)}</dd>
                </div>
              )}
            </dl>

            {checkSlopes && (
              <div className={`tilt ${crossOver ? 'out-of-bounds' : ''}`} role="status">
                <span className="label">Sideways tilt</span>
                <span className="figure">{pct(live.crossSlopePct)}</span>
                <span className="tilt-note">
                  {crossOver ? 'Over the ' : 'Limit '}
                  {CROSS_SLOPE_LIMIT_PCT.toFixed(1)}%{crossOver ? ' limit' : ''}
                </span>
              </div>
            )}

            <p className="last" aria-live="polite">
              {last ? (
                <>
                  <span className="control" style={{ '--size': '30px' } as React.CSSProperties}>
                    {last.n}
                  </span>
                  {describe(last)}
                </>
              ) : (
                'Nothing noted yet. Roll on.'
              )}
            </p>
          </section>

          <div className="end">
            <button className="btn big" onClick={finish}>
              End ride
            </button>
          </div>
        </main>
      )}

      {stage === 'summary' && (
        <main className="summary">
          <div className="summary-head">
            <h1>
              {events.length} {events.length === 1 ? 'spot' : 'spots'} over {distance} {unit}
            </h1>
            <p className="lede">
              {simulated
                ? 'This was a simulated ride. Nothing was measured and nothing was saved.'
                : events.length === 0
                  ? 'A smooth ride. Nothing crossed the bump or slope limits.'
                  : 'Saved on this phone. Tap a circle to fly to it.'}
            </p>
          </div>

          {track.length > 1 && (
            <div className="map-window overview">
              <CourseMap mode="overview" track={track} controls={controls} focus={focus} onPick={pick} />
            </div>
          )}

          {events.length > 0 && (
            <ol className="spots">
              {events.map((event) => (
                <SpotRow key={event.id} event={event} active={focus === event.n} simulated={simulated} onPick={pick} />
              ))}
            </ol>
          )}

          <div className="summary-foot">
            <p className="fine">
              Limits used: sideways tilt {CROSS_SLOPE_LIMIT_PCT.toFixed(1)}%, walkway slope {WALK_SLOPE_LIMIT_PCT}%, ramp
              slope {RAMP_SLOPE_LIMIT_PCT.toFixed(1)}%. Readings are screening evidence from a phone sensor. They show
              where to measure properly. They do not certify anything.
            </p>
            <button className="btn primary big" onClick={() => setStage('intro')}>
              New ride
            </button>
          </div>
        </main>
      )}
    </div>
  )
}

function SpotRow({
  event,
  active,
  simulated,
  onPick,
}: {
  event: RideEvent
  active: boolean
  simulated: boolean
  onPick: (n: number) => void
}) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!event.photo) return
    const objectUrl = URL.createObjectURL(event.photo)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [event.photo])

  const slopeOver = event.slopePct !== null && Math.abs(event.slopePct) > WALK_SLOPE_LIMIT_PCT
  const crossOver = event.crossSlopePct !== null && Math.abs(event.crossSlopePct) > CROSS_SLOPE_LIMIT_PCT
  const placed = event.lat !== null

  return (
    <li id={`spot-${event.n}`} className={`spot ${active ? 'active' : ''}`}>
      <button className="spot-main" onClick={() => onPick(event.n)} disabled={!placed} aria-pressed={active}>
        <span className="control">{event.n}</span>
        <FeltSymbol kind={event.kind} />
        <span className="spot-title">{KIND_NAME[event.kind]}</span>
        {event.peakG !== null && <span className="spot-figure figure">{event.peakG.toFixed(2)} g</span>}
        {event.kind === 'slope' && <span className="spot-figure figure">{pct(event.slopePct)}</span>}
        {event.kind === 'cross_slope' && <span className="spot-figure figure">{pct(event.crossSlopePct)}</span>}
      </button>
      <dl className="spot-facts">
        {event.slopePct !== null && (
          <div className={slopeOver ? 'over' : ''}>
            <dt>Slope</dt>
            <dd>
              {pct(event.slopePct)}
              {slopeOver && <small>over the {WALK_SLOPE_LIMIT_PCT}% walkway limit</small>}
            </dd>
          </div>
        )}
        {event.crossSlopePct !== null && (
          <div className={crossOver ? 'over' : ''}>
            <dt>Sideways tilt</dt>
            <dd>
              {pct(event.crossSlopePct)}
              {crossOver && <small>over the {CROSS_SLOPE_LIMIT_PCT.toFixed(1)}% limit</small>}
            </dd>
          </div>
        )}
        <div className="place">
          <dt>Place</dt>
          <dd>
            <span>{placed ? `${event.lat!.toFixed(5)}, ${event.lng!.toFixed(5)}` : 'No location'}</span>
            {placed && <small>within {Math.round(event.accuracyM!)} m</small>}
          </dd>
        </div>
      </dl>
      {url ? (
        <img src={url} alt={`The path ${((event.photoLeadMs ?? 1000) / 1000).toFixed(1)} seconds before spot ${event.n}`} />
      ) : (
        // A simulated ride never has photos; the page says so once, at the top.
        !simulated && <p className="no-photo">No photo</p>
      )}
    </li>
  )
}
