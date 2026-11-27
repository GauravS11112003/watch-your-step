---
name: Watch Your Step
description: "So the next person doesn't have to."
colors:
  course: "#7b2cbf"
  course-deep: "#5c1f92"
  course-wash: "#f2e8fb"
  course-rule: "#cdb4e6"
  thicket-1: "#dbe3bc"
  thicket-2: "#a5b36a"
  thicket-3: "#5f7030"
  ground-surface: "#8fa24f"
  contour: "#8c5a2b"
  contour-wash: "#f4e9dc"
  water: "#5fa7d6"
  water-ink: "#2c6a9c"
  paper: "#ffffff"
  margin: "#f7f3ea"
  ink: "#1b1a1f"
  ink-soft: "#57525e"
  built: "#1b1a1f"
  rule: "#e4ddd0"
  map-open-land: "#ffe490"
  map-thicket: "#c5d197"
  map-water: "#bcdcf1"
  map-road-minor: "#f4f2f5"
  map-road-major: "#eae7ec"
  map-road-edge: "#9a95a0"
  map-footpath: "#4d4954"
  map-building: "#c9c5ce"
  map-label: "#33303a"
typography:
  display:
    fontFamily: "'Big Shoulders Variable', 'Arial Narrow', sans-serif"
    fontSize: "3.5rem"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "0.005em"
  headline:
    fontFamily: "'Big Shoulders Variable', 'Arial Narrow', sans-serif"
    fontSize: "2.5rem"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "0.005em"
  title:
    fontFamily: "'Big Shoulders Variable', 'Arial Narrow', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    letterSpacing: "0.03em"
  figure:
    fontFamily: "'Big Shoulders Variable', 'Arial Narrow', sans-serif"
    fontSize: "3.25rem"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "0.01em"
    fontFeature: "'tnum' 1, 'lnum' 1"
  body:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  lede:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Big Shoulders Variable', 'Arial Narrow', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    letterSpacing: "0.08em"
  button:
    fontFamily: "'Big Shoulders Variable', 'Arial Narrow', sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    letterSpacing: "0.06em"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  full: "50%"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  section: "44px"
components:
  button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.course}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 1.4em"
    height: "48px"
  button-hover:
    backgroundColor: "{colors.course-wash}"
  button-primary:
    backgroundColor: "{colors.course}"
    textColor: "{colors.paper}"
  button-primary-hover:
    backgroundColor: "{colors.course-deep}"
  button-big:
    height: "64px"
    width: "100%"
  button-quiet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-soft}"
  button-disabled:
    backgroundColor: "{colors.margin}"
    textColor: "#8d8794"
  control:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.course}"
    rounded: "{rounded.full}"
    size: "34px"
  control-focus:
    backgroundColor: "{colors.course}"
    textColor: "{colors.paper}"
  topbar:
    backgroundColor: "{colors.margin}"
    textColor: "{colors.course}"
    height: "56px"
    padding: "0 20px"
  nav-link:
    textColor: "{colors.ink}"
    height: "44px"
    padding: "0 12px"
  nav-link-current:
    textColor: "{colors.course}"
  select:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 0.6em"
    height: "40px"
  tag:
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  figure-row:
    textColor: "{colors.ink}"
    typography: "{typography.figure}"
    padding: "0 12px"
  figure-row-over:
    textColor: "{colors.contour}"
  legend-row:
    textColor: "{colors.ink-soft}"
    typography: "{typography.small}"
    padding: "10px 0"
  tilt:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  tilt-out-of-bounds:
    backgroundColor: "{colors.course-wash}"
    textColor: "{colors.ink}"
  profile-row:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "8px 12px"
    height: "64px"
  profile-row-chosen:
    backgroundColor: "{colors.course-wash}"
    textColor: "{colors.course}"
  drop-zone:
    backgroundColor: "{colors.margin}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "32px 16px"
  drop-zone-over:
    backgroundColor: "{colors.course-wash}"
---

# Design System: Watch Your Step

## Overview

**Creative North Star: "The Passability Map"**

The interface is an orienteering map and its legend. The ground is white map paper. Your ride is a purple course drawn over it, with a numbered circle at each spot the phone felt. Colour is ink with a meaning, the way a map key works. You learn it once and read it everywhere.

It is light only, by decision. The screen is read outdoors in daylight, at arm's length, on a shaking mount. So figures are tall and condensed, actions are big, and structure is drawn with thin rules, not boxes and shadows.

There are two tempers. Ride mode is calm: no decorative motion, buildings laid flat, one action at the bottom. The after-ride overview is where the map performs: the course draws itself in, the circles land in order, and the camera flies to the spot you pick. The vision test is a desk screen made of tables in the same inks.

**Key Characteristics:**
- White paper, flat, light only.
- One purple, for the rider's course and for actions.
- Green, brown, black and blue each carry one meaning.
- Every colour meaning also has a shape.
- Tall condensed capitals for names and figures. A high-legibility face for sentences.
- Hairline rules and ranked tables before boxes.
- Motion only where it explains something. None for show in ride mode.

## Colors

Printed-map inks on white paper. Each ink means one thing.

### Primary
- **Course Purple** (`course`, #7b2cbf): the rider's own journey. The route line, the numbered circles, the start triangle, the finish double circle, primary buttons, links, the focus ring, the text selection, and the 2px edges of a sheet. Headings and the wordmark are set in it too.
- **Deep Course Purple** (`course-deep`, #5c1f92): the hover fill of a primary button, and bold purple text on a purple wash.
- **Course Wash** (`course-wash`, #f2e8fb): the chosen row, the hover fill of an outline button, the ground under the out-of-bounds hatch.
- **Course Hairline** (`course-rule`, #cdb4e6): the 1.5px rules between rows and columns, and the edge of a select or a tile.

### Secondary
- **Felt Surface Green** (`ground-surface`, #8fa24f): painted on the map under the course where a bump was felt.
- **Thicket Greens** (`thicket-1` #dbe3bc, `thicket-2` #a5b36a, `thicket-3` #5f7030): surface trouble in legend symbols, light to dark. Pale for slow going, mid for a lip or a hole, dark for the dots.
- **Contour Brown** (`contour`, #8c5a2b): slope. Painted on the map where a slope or sideways tilt was felt. Drawn as contour lines in the slope symbols. As text, it marks a slope reading that is over its limit.
- **Contour Wash** (`contour-wash`, #f4e9dc): the fill behind the brown slope symbols.

### Tertiary
- **Water Blue Ink** (`water-ink`, #2c6a9c): the cloud. It colours the line that says a result ran in the cloud.
- **Water Blue** (`water`, #5fa7d6) and **Pale Water** (`map-water`, #bcdcf1): real water on the basemap, edge and fill.

### Neutral
- **Map Paper** (`paper`, #ffffff): passable ground. The page, the map background, the inside of every circle and symbol.
- **Sheet Margin** (`margin`, #f7f3ea): the unprinted edge of the sheet. Top bar, the ride head line, the End ride bar, the drop zone, disabled buttons.
- **Ink** (`ink`, #1b1a1f): text, symbol frames, the compass needle, railways.
- **Soft Ink** (`ink-soft`, #57525e): labels, hints, secondary text, the map credit.
- **Built Black** (`built`, #1b1a1f): a built barrier in a legend symbol. A bar for no curb ramp, a stair for steps, a cross for a blocked path. Same value as Ink, kept as its own name.
- **Warm Hairline** (`rule`, #e4ddd0): quieter rules. Body rows of desk tables, the top of the End ride bar, disabled button edges.
- **Basemap inks** (`map-open-land` #ffe490, `map-thicket` #c5d197, `map-road-minor` #f4f2f5, `map-road-major` #eae7ec, `map-road-edge` #9a95a0, `map-footpath` #4d4954, `map-building` #c9c5ce, `map-label` #33303a): pale yellow open land and parks, pale green woods, pale grey paving with a grey edge, dashed dark footpaths, pale grey buildings, dark street names with a white halo. All of them stay quiet so the course and the felt ground stand out.

### Named Rules
**The Course Purple Rule.** Purple is the rider's own journey: the route, the numbered circles, the start and finish symbols, primary actions and focus. Purple never appears on the basemap.

**The Felt Ground Rule.** Strong green and strong brown on the map mean what the phone felt: green for the surface, brown for slope. The basemap keeps its own green pale so the two never mix.

**The Out Of Bounds Rule.** The purple hatch means one thing: a sideways tilt over its limit. It is not a general highlight.

**The Shape And Ink Rule.** No meaning rests on colour alone. Each barrier symbol has its own shape. Right is a filled circle with a tick, wrong is an open circle with a cross.

Two places in the build break these rules today. The set-level notice box and the vision-test error text use brown for problems that are not slope. The vision test uses purple for a right answer, a ready model and the score figures. Treat both as open drift, not as precedent.

## Typography

**Display Font:** Big Shoulders Variable (with Arial Narrow, sans-serif)
**Body Font:** Atkinson Hyperlegible Next Variable (with system-ui, sans-serif)
**Label/Mono Font:** Labels use Big Shoulders. Code uses the system monospace.

**Character:** Big Shoulders is tall, condensed and loud, like the figures printed beside a control circle. It was made for the City of Chicago, the app's first target city. Atkinson Hyperlegible was designed for low-vision legibility, so sentences stay easy to read in sunlight. Both are self-hosted from the npm packages `@fontsource-variable/big-shoulders` and `@fontsource-variable/atkinson-hyperlegible-next`, under the SIL Open Font License. Street names on the map use Noto Sans Bold from the tile provider's glyph set.

### Hierarchy
- **Display** (800, 3.5rem, line-height 0.98, uppercase): the page heading, in Course Purple. 4.5rem on the start screen from 900px wide. 3rem on the ride summary and on phones 350px or narrower. 2.75rem on the vision test under 820px.
- **Headline** (800, 2.5rem, line-height 0.98, uppercase): a step heading such as Set level. On the vision test, section headings are 1.5rem with 0.04em spacing and a 2px purple rule under them.
- **Title** (800, 1.5rem, 0.03em, uppercase): the name of a row. A ride profile, a noted spot, a model.
- **Figure** (800, 3.25rem, line-height 0.9, tabular lining numerals): live readings. 2.75rem for scores, 2.25rem for sideways tilt, 1.75rem for a spot's reading. The unit sits beside it at 1.25rem, weight 700.
- **Body** (400, 1rem, line-height 1.5): sentences. The lede is 1.125rem and no wider than 34rem, or 68ch on the desk. Small text is 0.9375rem in Soft Ink. A value in a fact list is weight 650.
- **Label** (700, 0.875rem, 0.08em, uppercase, Soft Ink): the name above a figure, a form legend, a table column head.
- **Button** (800, 1.125rem, 0.06em, uppercase): 1.5rem on a big button.

### Named Rules
**The Two Voices Rule.** Big Shoulders names and counts. Atkinson explains. Paragraphs are never set in Big Shoulders.

**The Steady Figure Rule.** Numbers that change are tabular and lining, so they do not shift sideways as they tick.

## Layout

The page is a sheet of map paper with a margin strip at the top and, in ride mode, at the bottom.

- **Phone sheets** (start, set level): one column, at most 600px wide, 20px side gutters, 20px between blocks. The main action sits at the bottom. Safe-area insets are added to the bottom padding.
- **Riding:** exactly one screen tall. A 54px head line names the street. The map window takes all the spare height. Below it, a figure row, the sideways-tilt tile, the last noted spot, then End ride alone in its own margin bar so it is never hit by accident. Gutters are 16px.
- **Ride summary:** on a phone, heading, then a map band (`clamp(300px, 46dvh, 440px)`), then the list of spots. From 900px wide, two columns: the map holds the left and stays put, the list scrolls on the right (`1.25fr` and at least 360px).
- **Vision test:** one column up to 1180px, 24px gutters. Sections sit 44px apart, each under a purple-ruled heading. Content is tables. Under 820px each table row becomes a stacked block.

The code has no spacing variables. The steps that repeat are 8, 12, 16, 20, 24 and 44px.

Breakpoints: 350px (smaller figures), 640px (top-bar links hide, overview circles shrink to 28px, the overview map tilts less), 820px (desk tables stack), 900px (summary goes to two columns).

Tap targets: 64px for main ride actions and profile rows, 60px for a spot row, 56px for a text link under an action, 48px for other buttons, 44px for small controls. A 34px map circle carries a 44px touch area. The desk select is 40px.

## Elevation & Depth

Paper is flat. Nothing printed on the sheet has a shadow. Depth belongs to the map: it is tilted, and buildings stand up in 3D on the overview. Only things that float above the map get a small, soft, dark shadow, so they lift off the tiles.

### Shadow Vocabulary
- **Map circle** (`box-shadow: 0 2px 6px rgb(27 26 31 / 0.28)`): a numbered circle placed on the map.
- **Camera inset** (`box-shadow: 0 2px 8px rgb(27 26 31 / 0.35)`): the small camera picture over the map while riding.
- **Map symbol** (`filter: drop-shadow(0 2px 4px rgb(27 26 31 / 0.35))`): the rider triangle. The start and finish symbols use 0.3.

### Named Rules
**The Flat Paper Rule.** A shadow means "this floats over the map". Off the map, there are none.

## Shapes

Gently squared corners and true circles. Buttons, selects, tiles and photos use 6px. Small tags, code and the focus ring use 4px. The drop zone uses 8px. Numbered circles and the compass are full circles. Legend symbols are 28px squares with a 3px corner and a 1.5px frame.

Lines do the structure. A 2px purple line is the edge of a sheet: under the top bar, around the map window, under a desk section heading. A 1.5px hairline separates rows and columns. Outline buttons and numbered circles carry a 2px and 3px purple stroke.

The course symbols are the form language. A triangle is the start and the rider. A circle is a spot the phone felt. A double circle is the finish. The brand mark joins a triangle to a circle with one leg.

### Named Rules
**The Hairline Rule.** Group with rules and tables first. Use a bordered tile only for a single live state, such as the sideways-tilt reading.

## Components

Plain, sturdy, large. Every control looks like something printed on the sheet.

### Buttons
- **Shape:** gently squared (6px), 2px purple edge, at least 48px tall. Uppercase Big Shoulders.
- **Outline (default):** paper fill, purple text. Used for secondary actions and for End ride.
- **Primary:** purple fill, white text. One per screen.
- **Big:** 64px tall, full width, 1.5rem text. For ride actions.
- **Quiet:** no visible edge, Soft Ink text. For a low-stakes action such as Clear photos.
- **Hover / Focus / Press:** outline hovers to Course Wash, primary to Deep Course Purple (160ms). Press scales to 0.97 (140ms, `cubic-bezier(0.23, 1, 0.32, 1)`). Focus is a 3px purple outline, 3px away from the edge.
- **Disabled:** margin fill, warm hairline edge, grey text (#8d8794).
- **Text link:** purple, underlined, body type. In an action stack it is 56px tall.

### Navigation
- **Top bar:** 56px, margin fill, 2px purple bottom edge. The mark and the wordmark (900, 1.5rem, purple) lead back to the start.
- **Links:** uppercase Big Shoulders (700, 1.0625rem), ink. The current page is purple with a 3px purple underline. Under 640px the links hide and the wordmark stands alone.
- **While riding** the top bar gives way to a 54px head line: the mark, the street name in body type (weight 650), and a tag if the ride is simulated.

### Numbered Circle
The signature. A white circle with a 3px purple edge and a purple number in Big Shoulders. 34px by default, 30px inline, 28px on a small overview map. The same circle marks a spot on the map, in the list, and beside the last reading. On the map, the chosen circle fills purple with a white number. A new circle settles in over 220ms (fade and a small scale from 0.82).

### Course Map
- **Course:** a 4.5px purple line on a 9px white halo, drawn under the street names.
- **Felt ground:** a wide band (40 to 48px, 80% strong) under the course around each spot. Green for a bump, brown for slope or tilt.
- **Symbols:** white-filled purple triangle for the rider and the start, purple double circle for the finish. A compass in a 44px white circle always points north while the map turns with you.
- **Ride mode (follow):** turned to your heading, tilted, no gestures. Buildings are laid nearly flat and faint. The camera moves in a steady linear glide. The credit folds behind its (i) button.
- **Overview:** the whole course framed along the long side of the window. The line draws in over 2.6s and each circle appears as the line reaches it. Picking a spot flies the camera down to it over 1.5s. Buildings stand up.
- **Reduced motion:** the course appears whole and the camera jumps.
- **Credit:** tiles are OpenStreetMap data served by OpenFreeMap in the OpenMapTiles schema. The text credit is required and stays, set in body type at 11px in Soft Ink.
- **No signal:** the tiles are missing but the course still draws on white paper.

### Figure Row
Equal columns split by purple hairlines. Each has a label on top and a large figure under it. A slope figure over its limit turns Contour Brown and its label changes to say so.

### Sideways Tilt Tile
A bordered tile (6px corner, purple hairline) with label, figure and the limit on the right. Over the limit it takes the out-of-bounds hatch: 2px purple stripes at 45 degrees, 6px apart, over Course Wash, with a solid purple edge and bold text.

### Rows And Tables
- **Profile picker:** a short table of radio rows, 64px tall, hairlines above and below. The chosen row gets Course Wash and a purple name.
- **Fact lists:** soft label on the left, value at weight 650 on the right.
- **Spot list:** numbered circle, felt symbol, title, and the reading in purple figures. Facts sit indented under the title. The active row gets Course Wash.
- **Desk tables:** no fills, no zebra. Column heads are labels. Purple hairline under the head, warm hairline under body rows.

### Legend Symbols
A ranked symbol table, as on a map sheet: symbol, bold name, and its meaning in soft ink under it. Green fill means surface (dots for rough, a broken line for a slab). Brown contour lines mean slope. A black bar, stair or cross on white means something built. An empty white square means passable.

### Inputs
- **Select:** 40px tall, 6px corner, purple hairline edge that turns full purple on hover.
- **Radio and checkbox:** native controls tinted purple, 20 to 22px, in a row at least 44px tall.
- **Drop zone:** 2px dashed purple hairline, margin fill, 8px corner. While a file is over it, the edge turns purple and the fill turns Course Wash.

### Tag
A small outlined label (4px corner, 1.5px Soft Ink edge, label type). Used for Simulated.

### Contour Texture
Faint brown contour lines behind the start and set-level screens only, at 20% strength. The file `web/src/assets/contours.svg` was generated by a script from a periodic height field (sums of sines) with d3-contour's marching squares. It is not hand-drawn and not a stock asset. Every fifth line is a heavier index contour. It tiles seamlessly at 720px.

## Do's and Don'ts

### Do:
- **Do** keep the world light: white paper, dark ink, `color-scheme: light`.
- **Do** keep purple for the rider's course, primary actions and focus.
- **Do** paint what the phone felt in green (surface) or brown (slope), under the course.
- **Do** give every colour meaning a shape as well.
- **Do** set names and figures in uppercase Big Shoulders at weight 800, and sentences in Atkinson Hyperlegible.
- **Do** separate things with 1.5px hairlines, and edge a sheet with a 2px purple line.
- **Do** make main ride actions 64px tall and every other ride control 44px or more.
- **Do** honour the reduce-motion setting in CSS and in map code.
- **Do** keep the OpenFreeMap, OpenMapTiles and OpenStreetMap text credit on every map.
- **Do** record where any new texture or image came from.

### Don't:
- **Don't** add a dark theme. Light only is a decision.
- **Don't** put purple on the basemap.
- **Don't** use strong green or strong brown for basemap land. Those mean readings.
- **Don't** use brown as a general warning colour. Brown means slope.
- **Don't** use the purple hatch for anything but out of bounds.
- **Don't** add decorative motion to ride mode, or raise the buildings there.
- **Don't** put shadows on paper. Only things floating over the map have one.
- **Don't** set paragraphs in Big Shoulders.
- **Don't** show third-party logos or trademarks. The map credit is text.
