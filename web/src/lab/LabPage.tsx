// Vision test page. Drop in sidewalk photos, say what each one really shows,
// then run the on-device model and the cloud model and compare their scores.
// Photos stay in this browser tab; only "Run cloud" sends them anywhere.

import { useEffect, useRef, useState } from 'react'
import {
  BARRIERS,
  BARRIER_NAMES,
  CLOUD_MODEL,
  classify,
  type Barrier,
  type BarrierReading,
  type Side,
} from '../ai/barrier'
import { deviceStatus, downloadDeviceModel, type DeviceStatus } from '../ai/device'
import { prepareImage } from '../ai/image'
import { firebaseConfigured } from '../firebase'
import { BARRIER_INK, BarrierSymbol } from '../ui/legend'
import { TopBar } from '../ui/TopBar'
import './lab.css'

interface Run {
  status: 'idle' | 'running' | 'done' | 'error'
  reading?: BarrierReading
  ms?: number
  source?: string
  error?: string
}

interface Item {
  id: string
  name: string
  url: string
  base64: string
  truth: Barrier | ''
  truthPerson: boolean
  device: Run
  cloud: Run
}

interface SavedTruth {
  truth: Barrier | ''
  truthPerson: boolean
}

const IDLE: Run = { status: 'idle' }
const TRUTH_KEY = 'wys.lab.truth'
/** The bar from the plan: about 16 of 20 right keeps on-device naming. */
const PASS_RATE = 0.8

const STATUS_TEXT: Record<DeviceStatus, string> = {
  unsupported: 'This browser has no built-in model. Use desktop Chrome.',
  unavailable: 'Chrome has a built-in model API, but not for image input on this machine.',
  downloadable: 'Model not downloaded yet.',
  downloading: 'Model is downloading.',
  available: 'Model is ready.',
}

function loadTruth(): Record<string, SavedTruth> {
  try {
    return JSON.parse(localStorage.getItem(TRUTH_KEY) ?? '{}') as Record<string, SavedTruth>
  } catch {
    return {}
  }
}

function saveTruth(items: Item[]) {
  try {
    const all = loadTruth()
    for (const it of items) all[it.id] = { truth: it.truth, truthPerson: it.truthPerson }
    localStorage.setItem(TRUTH_KEY, JSON.stringify(all))
  } catch {
    // Storage can be blocked; the page still works without remembering answers.
  }
}

function median(values: number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2)
}

function scoreOf(items: Item[], side: Side) {
  const judged = items.filter((it) => it.truth && it[side].status === 'done')
  const correct = judged.filter((it) => it[side].reading!.barrier === it.truth).length
  const peoplePhotos = judged.filter((it) => it.truthPerson)
  const peopleCaught = peoplePhotos.filter((it) => it[side].reading!.person_visible).length
  return {
    judged: judged.length,
    correct,
    peoplePhotos: peoplePhotos.length,
    peopleCaught,
    medianMs: median(judged.map((it) => it[side].ms!)),
    errors: items.filter((it) => it[side].status === 'error').length,
  }
}

export default function LabPage() {
  const [items, setItems] = useState<Item[]>([])
  const [skipped, setSkipped] = useState<string[]>([])
  const [status, setStatus] = useState<DeviceStatus | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [busy, setBusy] = useState<Side | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    deviceStatus().then(setStatus)
  }, [])

  useEffect(() => {
    if (items.length) saveTruth(items)
  }, [items])

  function patch(id: string, change: Partial<Item>) {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...change } : it)))
  }

  async function addFiles(files: FileList | File[]) {
    const saved = loadTruth()
    const failed: string[] = []
    const added: Item[] = []
    for (const file of Array.from(files)) {
      const id = `${file.name}:${file.size}`
      try {
        const image = await prepareImage(file)
        added.push({
          id,
          name: file.name,
          ...image,
          truth: saved[id]?.truth ?? '',
          truthPerson: saved[id]?.truthPerson ?? false,
          device: IDLE,
          cloud: IDLE,
        })
      } catch {
        failed.push(file.name)
      }
    }
    setItems((list) => [...list, ...added.filter((a) => !list.some((it) => it.id === a.id))])
    setSkipped(failed)
  }

  async function runAll(side: Side) {
    setBusy(side)
    for (const it of items) {
      patch(it.id, { [side]: { status: 'running' } })
      try {
        const { reading, ms, source } = await classify(it.base64, side)
        patch(it.id, { [side]: { status: 'done', reading, ms, source } })
      } catch (err) {
        patch(it.id, { [side]: { status: 'error', error: err instanceof Error ? err.message : String(err) } })
      }
    }
    setBusy(null)
    if (side === 'device') deviceStatus().then(setStatus)
  }

  async function download() {
    setProgress(0)
    try {
      await downloadDeviceModel(setProgress)
    } catch (err) {
      alert(`Download failed: ${err instanceof Error ? err.message : String(err)}`)
    }
    setProgress(null)
    setStatus(await deviceStatus())
  }

  function exportResults() {
    const report = {
      exportedAt: new Date().toISOString(),
      cloudModel: CLOUD_MODEL,
      browser: navigator.userAgent,
      scores: { device: scoreOf(items, 'device'), cloud: scoreOf(items, 'cloud') },
      photos: items.map((it) => ({
        name: it.name,
        truth: it.truth,
        truthPerson: it.truthPerson,
        device: it.device,
        cloud: it.cloud,
      })),
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }))
    link.download = 'vision-test-results.json'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const labelled = items.filter((it) => it.truth).length
  const deviceReady = status === 'available'
  const device = scoreOf(items, 'device')
  const cloud = scoreOf(items, 'cloud')

  return (
    <>
      <TopBar page="lab" />
      <main className="lab">
        <header className="lab-head">
          <h1>Vision test</h1>
          <p className="lede">
            Can the model on this computer name a broken sidewalk? Add photos, mark what each one really shows, then
            run both models. On-device runs stay on this computer. Only “Run cloud” sends photos out.
          </p>
        </header>

        <section aria-labelledby="models-title">
          <h2 id="models-title">Models</h2>
          <table className="models">
            <tbody>
              <tr>
                <th scope="row">
                  On-device
                  <span>Gemini Nano inside this Chrome</span>
                </th>
                <td className={deviceReady ? 'state ready' : 'state'}>
                  {status ? STATUS_TEXT[status] : 'Checking…'}
                  {(status === 'unavailable' || status === 'unsupported') && (
                    <small>
                      In <code>chrome://flags</code> enable <em>Prompt API for Gemini Nano with Multimodal Input</em>{' '}
                      and <em>Gemma 4 for Built-in AI</em>, then restart Chrome.
                    </small>
                  )}
                </td>
                <td className="act">
                  {(status === 'downloadable' || status === 'downloading') && progress === null && (
                    <button className="btn" onClick={download}>
                      Download model
                    </button>
                  )}
                  {progress !== null && (
                    <label className="download">
                      Downloading {Math.round(progress * 100)}%
                      <progress value={progress} max={1} />
                    </label>
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row">
                  Cloud
                  <span>{CLOUD_MODEL} through Firebase AI Logic</span>
                </th>
                <td className={firebaseConfigured ? 'state ready' : 'state'}>
                  {firebaseConfigured
                    ? 'Firebase project connected.'
                    : 'No Firebase project connected yet, so cloud runs are switched off.'}
                </td>
                <td className="act" />
              </tr>
            </tbody>
          </table>
        </section>

        <section aria-labelledby="legend-title">
          <h2 id="legend-title">Legend</h2>
          <ul className="legend">
            {BARRIERS.map((b) => (
              <li key={b}>
                <BarrierSymbol barrier={b} />
                <span>
                  <strong>{BARRIER_NAMES[b]}</strong>
                  {BARRIER_INK[b].meaning}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section
          className={`drop ${dragging ? 'over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            void addFiles(e.dataTransfer.files)
          }}
        >
          <p>
            Drop sidewalk photos here, or{' '}
            <button className="textlink" onClick={() => fileInput.current?.click()}>
              choose files
            </button>
            . JPEG or PNG.
          </p>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) void addFiles(e.target.files)
              e.target.value = ''
            }}
          />
          {skipped.length > 0 && (
            <p className="problem" role="alert">
              Could not open: {skipped.join(', ')}. iPhone HEIC photos need converting to JPEG first.
            </p>
          )}
        </section>

        {items.length > 0 && (
          <>
            <div className="toolbar">
              <button className="btn primary" disabled={!deviceReady || busy !== null} onClick={() => runAll('device')}>
                {busy === 'device' ? 'Running on-device…' : 'Run on-device'}
              </button>
              <button className="btn" disabled={!firebaseConfigured || busy !== null} onClick={() => runAll('cloud')}>
                {busy === 'cloud' ? 'Running cloud…' : 'Run cloud'}
              </button>
              <button
                className="btn"
                disabled={!items.some((it) => it.device.status === 'done' || it.cloud.status === 'done')}
                onClick={exportResults}
              >
                Export results
              </button>
              <button
                className="btn quiet"
                disabled={busy !== null}
                onClick={() => {
                  setItems([])
                  setSkipped([])
                }}
              >
                Clear photos
              </button>
              <span className="count">
                {items.length} photos, {labelled} marked
              </span>
            </div>

            <section aria-labelledby="score-title">
              <h2 id="score-title">Score</h2>
              <table className="score">
                <thead>
                  <tr>
                    <td />
                    <th scope="col">On-device</th>
                    <th scope="col">Cloud</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Right answers</th>
                    <td className={device.judged ? 'figure' : ''}>{device.judged ? `${device.correct} / ${device.judged}` : '–'}</td>
                    <td className={cloud.judged ? 'figure' : ''}>{cloud.judged ? `${cloud.correct} / ${cloud.judged}` : '–'}</td>
                  </tr>
                  <tr>
                    <th scope="row">Against the {PASS_RATE * 100}% bar</th>
                    <td>{verdict(device)}</td>
                    <td>{verdict(cloud)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Typical time per photo</th>
                    <td>{device.medianMs !== null ? `${(device.medianMs / 1000).toFixed(1)} s` : '–'}</td>
                    <td>{cloud.medianMs !== null ? `${(cloud.medianMs / 1000).toFixed(1)} s` : '–'}</td>
                  </tr>
                  <tr>
                    <th scope="row">People spotted</th>
                    <td>{device.peoplePhotos ? `${device.peopleCaught} of ${device.peoplePhotos}` : '–'}</td>
                    <td>{cloud.peoplePhotos ? `${cloud.peopleCaught} of ${cloud.peoplePhotos}` : '–'}</td>
                  </tr>
                  <tr>
                    <th scope="row">Failed runs</th>
                    <td>{device.errors}</td>
                    <td>{cloud.errors}</td>
                  </tr>
                </tbody>
              </table>
              {device.judged === 0 && cloud.judged === 0 && (
                <p className="hint">Mark what each photo really shows, then run a model, to get a score.</p>
              )}
            </section>

            <section aria-labelledby="photos-title">
              <h2 id="photos-title">Photos</h2>
              <table className="photos">
                <thead>
                  <tr>
                    <th scope="col">Photo</th>
                    <th scope="col">What it really shows</th>
                    <th scope="col">On-device says</th>
                    <th scope="col">Cloud says</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td className="thumb">
                        <img src={it.url} alt="" />
                        <span title={it.name}>{it.name}</span>
                      </td>
                      <td className="truth">
                        <label>
                          <span className="sr-only">What {it.name} really shows</span>
                          <select value={it.truth} onChange={(e) => patch(it.id, { truth: e.target.value as Barrier | '' })}>
                            <option value="">Not marked</option>
                            {BARRIERS.map((b) => (
                              <option key={b} value={b}>
                                {BARRIER_NAMES[b]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={it.truthPerson}
                            onChange={(e) => patch(it.id, { truthPerson: e.target.checked })}
                          />
                          A person is in the photo
                        </label>
                      </td>
                      <RunCell side="On-device says" run={it.device} item={it} />
                      <RunCell side="Cloud says" run={it.cloud} item={it} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </main>
    </>
  )
}

function verdict(score: ReturnType<typeof scoreOf>) {
  if (!score.judged) return '–'
  const rate = score.correct / score.judged
  const pass = rate >= PASS_RATE
  return (
    <span className={pass ? 'verdict pass' : 'verdict'}>
      <Tick ok={pass} />
      {Math.round(rate * 100)}%, {pass ? 'clears it' : 'below it'}
    </span>
  )
}

/** A punched control for right, a cross for wrong: shape as well as colour. */
function Tick({ ok }: { ok: boolean }) {
  return (
    <svg className="tick" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      {ok ? (
        <>
          <circle cx="11" cy="11" r="10" fill="var(--course)" />
          <path d="M6 11.5 L9.7 15 L16 7.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="11" cy="11" r="9.5" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
          <path d="M7 7 L15 15 M15 7 L7 15" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

function RunCell({ side, run, item }: { side: string; run: Run; item: Item }) {
  const judged = run.status === 'done' && item.truth !== ''
  const right = judged && run.reading!.barrier === item.truth
  return (
    <td className={`run ${judged ? (right ? 'right' : 'wrong') : ''}`} data-side={side}>
      {run.status === 'idle' && <span className="quiet-text">Not run</span>}
      {run.status === 'running' && <span className="quiet-text">Running…</span>}
      {run.status === 'error' && <span className="problem">{run.error}</span>}
      {run.status === 'done' && (
        <>
          <span className="answer">
            <BarrierSymbol barrier={run.reading!.barrier} size={24} />
            <strong>{BARRIER_NAMES[run.reading!.barrier]}</strong>
          </span>
          <span>
            {run.reading!.severity} severity, {run.reading!.person_visible ? 'person seen' : 'no person'}
          </span>
          <span className={run.source === 'on_device' ? 'where' : 'where cloud'}>
            {(run.ms! / 1000).toFixed(1)} s, {run.source === 'on_device' ? 'ran on this device' : 'ran in the cloud'}
          </span>
          {judged && (
            <span className="mark">
              <Tick ok={right} />
              {right ? 'Right' : 'Wrong'}
            </span>
          )}
        </>
      )}
    </td>
  )
}
