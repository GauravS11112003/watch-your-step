// What the phone is riding on, and the limits each ride is checked against.
// The thresholds are starting values, not yet tuned on real rides. They will
// be served from Firebase Remote Config so they can change without a release.

export type ProfileId = 'wheels' | 'bike' | 'car'

export interface Profile {
  id: ProfileId
  name: string
  hint: string
  /** A shake this strong, with gravity removed, counts as a bump. In g. */
  joltG: number
  /** Sidewalk slope checks only make sense at walking speed. */
  checkSlopes: boolean
}

export const PROFILES: Record<ProfileId, Profile> = {
  wheels: {
    id: 'wheels',
    name: 'Wheels',
    hint: 'Wheelchair, stroller, walker or cart on the sidewalk',
    joltG: 0.45,
    checkSlopes: true,
  },
  bike: {
    id: 'bike',
    name: 'Bike',
    hint: 'Bike or scooter on a path or bike lane',
    joltG: 0.9,
    checkSlopes: false,
  },
  car: {
    id: 'car',
    name: 'Car',
    hint: 'City streets. Mount it, start it, then leave it alone',
    joltG: 0.6,
    checkSlopes: false,
  },
}

// Accessibility limits for a walking surface. Source: 2010 ADA Standards
// §403.3 and §405.2; PROWAG R302 gives the same numbers for public sidewalks.
// A phone is a screening tool, not a survey instrument: these readings point
// at places worth measuring properly. They certify nothing.

/** Maximum cross slope: 1:48. */
export const CROSS_SLOPE_LIMIT_PCT = 100 / 48
/** Maximum running slope of a walking surface: 1:20. Steeper counts as a ramp. */
export const WALK_SLOPE_LIMIT_PCT = 5
/** Maximum ramp and curb ramp slope: 1:12. */
export const RAMP_SLOPE_LIMIT_PCT = 100 / 12

// A phone's tilt reading wobbles by roughly one percent of slope, so a pin is
// only dropped when the reading is clearly past the limit, and stays there.
export const CROSS_SLOPE_FLAG_PCT = 4
export const SLOPE_FLAG_PCT = RAMP_SLOPE_LIMIT_PCT
