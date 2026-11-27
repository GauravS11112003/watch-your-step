# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Riders.** People moving on wheels along a sidewalk: wheelchair users, parents with strollers, people with walkers or carts. The phone is clipped to the vehicle, outdoors, shaking, read in glances at arm's length. A second profile covers bikes and cars on city streets; in a car the phone is mounted and not touched.
- **Reviewers.** The same person later at a desktop computer, checking what the ride found before anything is shared.
- **Neighbors and city staff.** People reading the shared map and the prepared repair requests.

## Product Purpose

Watch Your Step turns an ordinary trip into a survey. The phone logs bumps, slope and cross slope, keeps the camera frame from about a second before each jolt, names the barrier, puts it on a shared map, and prepares a repair request for the city. Success is a broken spot getting reported without a laser rig or a trained crew.

Tagline: "So the next person doesn't have to."

## Positioning

The work happens on your own device first. The on-device model names the barrier from the photo; plain code checks that name against the sensor readings; only a pin, a barrier type and a measurement go to the cloud. Photos of streets and bystanders stay on the device, and a ride works with no signal.

## Operating Context

- Ride mode runs as a web page on a phone (Safari on iPhone, Chrome on Android), in daylight, on a moving and vibrating mount.
- The review desk and vision test run in desktop Chrome, which has the on-device model.
- Repair requests target a city's own channel. Chicago's Open311 "Sidewalk Inspection Request" is the first target. The user confirms before anything is sent.
- Built for the #BuildHybridAI 2026 hackathon; judges may score from a three-minute video and the repo alone.

## Capabilities and Constraints

- All model calls go through Firebase AI Logic hybrid inference. No other model APIs and no other ML libraries.
- Fixed barrier list: missing curb ramp, broken or raised slab, steps, blocked path, steep slope, rough surface, nothing wrong.
- Slope readings are compared with accessibility limits (cross slope 1:48, walkway slope 1:20, ramp slope 1:12) and shown as screening evidence, never as certification.
- Ride profiles: wheels, bike, car. Highways are out of scope.
- No third-party logos or trademarks may appear in the interface, because it is shown in the demo video.
- Undecided: whether the Android and iPhone native apps ship (depends on real-device tests); whether the on-device model names barriers or only filters them (depends on the vision test score).

## Brand Commitments

- Name: Watch Your Step. Tagline as above.
- Voice: simple words, short sentences, plain about what is untested.
- The user asked for the highest level of visual craft: rich animation, 3D maps, physical motion and graphics. Ride mode is the stated exception: it stays calm and legible.

## Evidence on Hand

- Real: the user's own sidewalk photos (not in the repo; photos with faces or number plates never will be), unit-tested slope and bump math, Chicago's live Open311 service list.
- Not yet real, and never to be invented: accuracy numbers, miles surveyed, requests prepared, user quotes, feedback from wheelchair users.

## Product Principles

1. Your device first, then another device you own, then the cloud.
2. Measurements are evidence. The model names; code checks; a person confirms.
3. Say plainly what is measured, what is guessed, and what was never tested.
4. The rider's attention belongs to the path, not the screen.

## Accessibility & Inclusion

The audience includes disabled people, so WCAG 2.2 AA is the floor: large tap targets, strong contrast in sunlight, full keyboard and screen-reader support on desktop surfaces, and every animation honours the reduce-motion setting.
