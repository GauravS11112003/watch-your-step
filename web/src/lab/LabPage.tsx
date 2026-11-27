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

  return (
    <main className="lab">
      <header className="lab-head">
        <p className="eyebrow">Watch Your Step · vision test</p>
        <h1>Can the model on this machine name a broken sidewalk?</h1>
        <p className="lede">
          Drop in photos, mark what each one really shows, then run both models. On-device runs stay on this
          computer. Only “Run cloud” sends photos out.
        </p>
      </header>

      <section className="status-row">
        <div className={`status ${deviceReady ? 'ok' : 'warn'}`}>
          <h2>On-device · Gemini Nano in Chrome</h2>
          <p>{status ? STATUS_TEXT[status] : 'Checking…'}</p>
          {(status === 'downloadable' || status === 'downloading') && progress === null && (
            <button onClick={download}>Download model</button>
          )}
          {progress !== null && <progress value={progress} max={1} />}
          {(status === 'unavailable' || status === 'unsupported') && (
            <p className="hint">
              In <code>chrome://flags</code> enable <em>Prompt API for Gemini Nano with Multimodal Input</em> and{' '}
              <em>Gemma 4 for Built-in AI</em>, then restart Chrome.
            </p>
          )}
        </div>
        <div className={`status ${firebaseConfigured ? 'ok' : 'warn'}`}>
          <h2>Cloud · {CLOUD_MODEL}</h2>
          <p>
            {firebaseConfigured
              ? 'Firebase project connected.'
              : 'No Firebase project connected yet, so cloud runs are switched off.'}
          </p>
        </div>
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
          <button className="link" onClick={() => fileInput.current?.click()}>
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
          <p className="error">
            Could not open: {skipped.join(', ')}. iPhone HEIC photos need converting to JPEG first.
          </p>
        )}
      </section>

      {items.length > 0 && (
        <>
          <section className="actions">
            <button className="primary" disabled={!deviceReady || busy !== null} onClick={() => runAll('device')}>
              {busy === 'device' ? 'Running on-device…' : 'Run on-device'}
            </button>
            <button disabled={!firebaseConfigured || busy !== null} onClick={() => runAll('cloud')}>
              {busy === 'cloud' ? 'Running cloud…' : 'Run cloud'}
            </button>
            <button onClick={exportResults}>Export results</button>
            <button
              className="quiet"
              disabled={busy !== null}
              onClick={() => {
                setItems([])
                setSkipped([])
              }}
            >
              Clear photos
            </button>
            <span className="count">
              {items.length} photos · {labelled} marked
            </span>
          </section>

          <section className="scores">
            <ScoreCard title="On-device" score={scoreOf(items, 'device')} />
            <ScoreCard title="Cloud" score={scoreOf(items, 'cloud')} />
          </section>

          <ul className="rows">
            {items.map((it) => (
              <li key={it.id} className="row">
                <img src={it.url} alt="" />
                <div className="truth">
                  <span className="name">{it.name}</span>
                  <label>
                    What it really shows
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
                </div>
                <RunCell title="On-device" run={it.device} item={it} />
                <RunCell title="Cloud" run={it.cloud} item={it} />
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

function ScoreCard({ title, score }: { title: string; score: ReturnType<typeof scoreOf> }) {
  const rate = score.judged ? score.correct / score.judged : null
  const verdict = rate === null ? '' : rate >= PASS_RATE ? 'pass' : 'fail'
  return (
    <div className={`score ${verdict}`}>
      <h3>{title}</h3>
      <p className="big">{score.judged ? `${score.correct} / ${score.judged}` : '–'}</p>
      <p>
        {rate === null
          ? 'Mark the photos and run to get a score.'
          : `${Math.round(rate * 100)}% right · bar is ${PASS_RATE * 100}%`}
      </p>
      {score.medianMs !== null && <p>Typical time: {(score.medianMs / 1000).toFixed(1)} s per photo</p>}
      {score.peoplePhotos > 0 && (
        <p>
          People spotted: {score.peopleCaught} of {score.peoplePhotos}
        </p>
      )}
      {score.errors > 0 && <p className="error">{score.errors} failed</p>}
    </div>
  )
}

function RunCell({ title, run, item }: { title: string; run: Run; item: Item }) {
  let mark = ''
  if (run.status === 'done' && item.truth) mark = run.reading!.barrier === item.truth ? 'right' : 'wrong'
  return (
    <div className={`cell ${mark}`}>
      <span className="cell-title">{title}</span>
      {run.status === 'idle' && <span className="muted">Not run</span>}
      {run.status === 'running' && <span className="muted">Running…</span>}
      {run.status === 'error' && <span className="error">{run.error}</span>}
      {run.status === 'done' && (
        <>
          <strong>{BARRIER_NAMES[run.reading!.barrier]}</strong>
          <span>
            {run.reading!.severity} severity · {run.reading!.person_visible ? 'person seen' : 'no person'}
          </span>
          <span className="muted">
            {(run.ms! / 1000).toFixed(1)} s · ran {run.source === 'on_device' ? 'on this device' : 'in the cloud'}
          </span>
        </>
      )}
    </div>
  )
}
