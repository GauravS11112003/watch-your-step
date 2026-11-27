---
version: 1
slug: "web-src-ride-ridepage-tsx"
primary_target: "web/src/ride/RidePage.tsx"
related_targets: ["web/src/lab/LabPage.tsx"]
---

# Ride mode and vision test

Scope: the phone ride screens (`web/src/ride`) and the desktop vision test (`web/src/lab`). Visitor mode: Operate.

Audience and job: a rider outdoors with the phone clipped to something on wheels, reading in glances; later the same person at a desk, checking whether the on-device model names barriers correctly. Constraints: daylight legibility, 56px tap targets, reduce-motion honoured, no third-party logos, works with no signal.

Memorable moment: your own purple line appearing on the map as you roll, with a numbered circle landing at each spot the phone felt.

Unresolved: whether ground colour on the shared map comes from crowd data (not built yet).

## Direction contract

THESIS: The ride is an orienteering course drawn over ground whose colour says how passable it is on wheels. It refuses the white-card civic app with blue pins.

OWN-WORLD: White map paper with a faint brown contour texture. Course purple owns everything about the rider's journey: the route, numbered control circles, primary actions, focus. Green tints mean surface difficulty, brown means slope, black means a built barrier, blue means the cloud. Tall condensed Big Shoulders for figures and headings, Atkinson Hyperlegible for reading. Legends are ranked symbol tables. Rules are hairlines.

STORY: The rider sees their line grow, understands each numbered circle is a spot the phone felt, trusts the numbers, ends the ride, and reads the course.

FIRST VIEWPORT: Phone, mid-ride. A head line names the stretch in view. A map window fills the upper half, turned to the rider's heading and tilted, the purple course running up it with numbered circles and a triangle at the rider; the camera sits as a small inset. Below: a three-column figure row (bumps, covered, slope), then sideways tilt with its limit and an over-limit state. End ride sits alone at the bottom.

FORM: Orienteering map and legend, a dealt catalog challenger the user chose over the assigned direction. Signature interaction: the course draws itself and controls punch in as they are found; the map follows the compass bearing. seed:79829bc5915bb8a2

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
