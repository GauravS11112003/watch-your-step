// Ride mode: the phone screen while it is clipped to something on wheels.
// Everything here stays on the phone. Nothing is uploaded from this page.

import { useEffect, useRef, useState } from 'react'
import { openRearCamera } from './camera'
import {
  CROSS_SLOPE_LIMIT_PCT,
  PROFILES,
  RAMP_SLOPE_LIMIT_PCT,
  WALK_SLOPE_LIMIT_PCT,
  type ProfileId,
} from './profiles'
import { requestMotionAccess, RideSession, type LiveReading } from './session'
import { eventsOf, type RideEvent } from './store'
import './ride.css'

type Stage = 'intro' | 'level' | 'riding' | 'summary'

const pct = (value: number | null) => (value === null ? '–' : `${Math.abs(value).toFixed(1)}%`)

function distanceText(metres: number): string {
  const miles = metres / 1609.344
  return miles < 0.1 ? `${Math.round(metres * 3.28084)} ft` : `${miles.toFixed(2)} mi`
}

export default function RidePage() {
  const [stage, setStage] = useState<Stage>('intro')
  const [profile, setProfile] = useState<ProfileId>('wheels')
  const [problems, setProblems] = useState<string[]>([])
  const [levelError, setLevelError] = useState('')
  const [live, setLive] = useState<LiveReading | null>(null)
  const [lastEvent, setLastEvent] = useState<RideEvent | null>(null)
  const [events, setEvents] = useState<RideEvent[]>([])
  const video = useRef<HTMLVideoElement>(null)
  const session = useRef<RideSession | null>(null)
  const stream = useRef<MediaStream | null>(null)

  // Refresh the on-screen numbers four times a second while a session is live.
  useEffect(() => {
    if (stage !== 'level' && stage !== 'riding') return
    const timer = setInterval(() => setLive(session.current?.live() ?? null), 250)
    return () => clearInterval(timer)
  }, [stage])

  // Stop the camera and sensors if the page is closed mid-ride.
  useEffect(
    () => () => {
      void session.current?.end()
      stream.current?.getTracks().forEach((track) => track.stop())
    },
    [],
  )

  async function start() {
    // Motion access first: iOS only allows the question directly inside a tap.
    const motionOk = await requestMotionAccess()
    const notes: string[] = []
    if (!motionOk) notes.push('Motion access was refused, so bumps and slope cannot be measured.')

    let hasCamera = false
    try {
      stream.current = await openRearCamera()
      video.current!.srcObject = stream.current
      await video.current!.play()
      hasCamera = true
    } catch {
      notes.push('No camera access, so bumps will be saved without a photo.')
    }
    if (!('geolocation' in navigator)) notes.push('No location on this device, so bumps cannot be placed on the map.')

    const ride = new RideSession(profile, hasCamera ? video.current : null)
    ride.onEvent = setLastEvent
    ride.listen()
    session.current = ride
    setProblems(notes)
    setStage('level')
  }

  async function setLevelAndGo() {
    const ride = session.current!
    const ok = ride.setLevel()
    if (!ok && PROFILES[profile].checkSlopes) {
      setLevelError(
        ride.live().sensorAlive
          ? 'The camera is pointing straight down. Tilt the phone up so it sees the path ahead, then try again.'
          : 'No motion data yet. Check that motion access is allowed for this site.',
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
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
    setEvents(await eventsOf(ride.ride.id))
    setLive(ride.live())
    session.current = null
    setStage('summary')
  }

  const crossOver = live?.crossSlopePct != null && Math.abs(live.crossSlopePct) > CROSS_SLOPE_LIMIT_PCT
  const slopeOver = live?.slopePct != null && Math.abs(live.slopePct) > WALK_SLOPE_LIMIT_PCT

  return (
    <main className="ride">
      {/* The video element lives for the whole page so the stream can attach before the preview shows. */}
      <video
        ref={video}
        className={stage === 'level' || stage === 'riding' ? `preview ${stage}` : 'preview hidden'}
        playsInline
        muted
      />

      {stage === 'intro' && (
        <section className="panel">
          <p className="eyebrow">Watch Your Step</p>
          <h1>So the next person doesn’t have to.</h1>
          <p className="lede">
            Clip this phone to anything on wheels, with the camera facing the path ahead. It notes every bump and
            slope as you roll.
          </p>
          <fieldset className="profiles">
            <legend>What are you riding?</legend>
            {Object.values(PROFILES).map((p) => (
              <label key={p.id} className={profile === p.id ? 'chosen' : ''}>
                <input type="radio" name="profile" checked={profile === p.id} onChange={() => setProfile(p.id)} />
                <strong>{p.name}</strong>
                <span>{p.hint}</span>
              </label>
            ))}
          </fieldset>
          <button className="primary big" onClick={start}>
            Get ready
          </button>
          <p className="fine">
            You will be asked for motion, camera and location. Photos and readings are saved on this phone only.
          </p>
        </section>
      )}

      {stage === 'level' && (
        <section className="panel over-video">
          <h2>Set level</h2>
          <p>
            Check the picture shows the path ahead. Then stop on flat ground, hold still, and tap the button. Slopes
            are measured against this moment.
          </p>
          {problems.map((problem) => (
            <p key={problem} className="warn">
              {problem}
            </p>
          ))}
          {levelError && <p className="warn">{levelError}</p>}
          <p className="fine">
            Motion sensor: {live?.sensorAlive ? 'working' : 'waiting…'} · GPS:{' '}
            {live?.gpsAccuracyM != null ? `within ${Math.round(live.gpsAccuracyM)} m` : 'waiting…'}
          </p>
          <button className="primary big" onClick={setLevelAndGo}>
            This is level. Start ride
          </button>
        </section>
      )}

      {stage === 'riding' && live && (
        <section className="panel over-video riding">
          <div className="gauges">
            <div className="gauge">
              <span className="num">{live.bumps}</span>
              <span className="label">bumps</span>
            </div>
            <div className="gauge">
              <span className="num">{distanceText(live.distanceM)}</span>
              <span className="label">covered</span>
            </div>
            {PROFILES[profile].checkSlopes && (
              <>
                <div className={`gauge ${slopeOver ? 'over' : ''}`}>
                  <span className="num">{pct(live.slopePct)}</span>
                  <span className="label">
                    slope {live.slopePct != null && Math.abs(live.slopePct) >= 0.5 && (live.slopePct > 0 ? '↑' : '↓')}
                  </span>
                </div>
                <div className={`gauge ${crossOver ? 'over' : ''}`}>
                  <span className="num">{pct(live.crossSlopePct)}</span>
                  <span className="label">sideways tilt</span>
                </div>
              </>
            )}
          </div>
          {lastEvent && <p className="last">Last noted: {describe(lastEvent)}</p>}
          <button className="big stop" onClick={finish}>
            End ride
          </button>
        </section>
      )}

      {stage === 'summary' && (
        <section className="panel">
          <p className="eyebrow">Ride saved on this phone</p>
          <h1>
            {events.length} {events.length === 1 ? 'spot' : 'spots'} noted
            {live ? ` over ${distanceText(live.distanceM)}` : ''}
          </h1>
          {events.length === 0 && <p className="lede">A smooth ride. Nothing crossed the bump or slope limits.</p>}
          <ul className="events">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </ul>
          <p className="fine">
            Slope readings are screening evidence from a phone sensor. They show where to measure properly; they do
            not certify anything.
          </p>
          <button
            className="primary big"
            onClick={() => {
              setEvents([])
              setLastEvent(null)
              setLive(null)
              setStage('intro')
            }}
          >
            New ride
          </button>
        </section>
      )}
    </main>
  )
}

function describe(event: RideEvent): string {
  if (event.kind === 'jolt') return `bump, ${event.peakG!.toFixed(2)} g`
  if (event.kind === 'slope') return `steep slope, ${pct(event.slopePct)}`
  return `sideways tilt, ${pct(event.crossSlopePct)}`
}

function EventCard({ event }: { event: RideEvent }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!event.photo) return
    const objectUrl = URL.createObjectURL(event.photo)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [event.photo])

  const title = event.kind === 'jolt' ? 'Bump' : event.kind === 'slope' ? 'Steep slope' : 'Sideways tilt'
  return (
    <li className="event">
      {url ? <img src={url} alt="The path just before this spot" /> : <div className="no-photo">No photo</div>}
      <div>
        <strong>{title}</strong>
        {event.peakG !== null && <span>Shake {event.peakG.toFixed(2)} g</span>}
        {event.slopePct !== null && (
          <span className={Math.abs(event.slopePct) > WALK_SLOPE_LIMIT_PCT ? 'over' : ''}>
            Slope {pct(event.slopePct)} · walkway limit {WALK_SLOPE_LIMIT_PCT}%, ramp limit{' '}
            {RAMP_SLOPE_LIMIT_PCT.toFixed(1)}%
          </span>
        )}
        {event.crossSlopePct !== null && (
          <span className={Math.abs(event.crossSlopePct) > CROSS_SLOPE_LIMIT_PCT ? 'over' : ''}>
            Sideways tilt {pct(event.crossSlopePct)} · limit {CROSS_SLOPE_LIMIT_PCT.toFixed(1)}%
          </span>
        )}
        <span className="fine">
          {event.lat !== null
            ? `${event.lat.toFixed(5)}, ${event.lng!.toFixed(5)} (within ${Math.round(event.accuracyM!)} m)`
            : 'No location'}
          {event.photoLeadMs !== null && ` · photo from ${(event.photoLeadMs / 1000).toFixed(1)} s before`}
        </span>
      </div>
    </li>
  )
}
