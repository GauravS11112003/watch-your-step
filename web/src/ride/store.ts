// Rides are saved on the phone first (IndexedDB), so a ride works with no signal
// and photos stay on the device until the rider decides otherwise.

import type { ProfileId } from './profiles'

export interface Ride {
  id: string
  profile: ProfileId
  startedAt: number
  endedAt: number | null
  distanceM: number
  /** The GPS path as [longitude, latitude] pairs. */
  track: [number, number][]
}

export type EventKind = 'jolt' | 'slope' | 'cross_slope'

export interface RideEvent {
  id: string
  rideId: string
  /** Its number on the course: 1 for the first spot noted, and so on. */
  n: number
  kind: EventKind
  /** Wall-clock time, ms since 1970. */
  at: number
  /** Peak shake in g, for bumps. */
  peakG: number | null
  slopePct: number | null
  crossSlopePct: number | null
  lat: number | null
  lng: number | null
  accuracyM: number | null
  speedMps: number | null
  /** The camera frame from about a second before the event. */
  photo: Blob | null
  /** How long before the event the photo was taken, ms. */
  photoLeadMs: number | null
}

const DB_NAME = 'watch-your-step'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      db.createObjectStore('rides', { keyPath: 'id' })
      db.createObjectStore('events', { keyPath: 'id' }).createIndex('rideId', 'rideId')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function saveRide(ride: Ride): Promise<void> {
  const db = await open()
  await done(db.transaction('rides', 'readwrite').objectStore('rides').put(ride))
  db.close()
}

export async function saveEvent(event: RideEvent): Promise<void> {
  const db = await open()
  await done(db.transaction('events', 'readwrite').objectStore('events').put(event))
  db.close()
}

export async function eventsOf(rideId: string): Promise<RideEvent[]> {
  const db = await open()
  const events = await done(
    db.transaction('events').objectStore('events').index('rideId').getAll(rideId) as IDBRequest<RideEvent[]>,
  )
  db.close()
  return events.sort((a, b) => a.at - b.at)
}

export async function allRides(): Promise<Ride[]> {
  const db = await open()
  const rides = await done(db.transaction('rides').objectStore('rides').getAll() as IDBRequest<Ride[]>)
  db.close()
  return rides.sort((a, b) => b.startedAt - a.startedAt)
}
