// The basemap, drawn in orienteering-map inks over free OpenStreetMap vector
// tiles (OpenFreeMap, OpenMapTiles schema; no key, no account).
//
// Colour rules, bottom to top: white paper, yellow open land, green
// vegetation, blue water, pale grey paving with a grey edge, dashed footpaths,
// pale grey buildings raised in 3D, then street names. Purple never appears
// here: it is reserved for the rider's course. Strong green and brown are
// kept back too: on this map they mean what the phone felt, and are drawn
// under the course by CourseMap.

import type { StyleSpecification } from 'maplibre-gl'

const SOURCE = 'basemap'

/** Road width grows with zoom so streets keep their true scale as you close in. */
const width = (at14: number, at20: number) =>
  ['interpolate', ['exponential', 1.6], ['zoom'], 12, at14 * 0.5, 14, at14, 20, at20] as unknown as number

const MAJOR = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']
const MINOR = ['minor', 'service', 'track']

export const STREET_LABEL_LAYER = 'street-names'

export const mapStyle: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    // A TileJSON address, so zoom range and attribution come from the server.
    [SOURCE]: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
  },
  layers: [
    { id: 'paper', type: 'background', paint: { 'background-color': '#ffffff' } },
    {
      id: 'open-land',
      type: 'fill',
      source: SOURCE,
      'source-layer': 'landcover',
      filter: ['in', ['get', 'class'], ['literal', ['grass', 'farmland', 'sand']]],
      paint: { 'fill-color': '#ffe490' },
    },
    { id: 'parks', type: 'fill', source: SOURCE, 'source-layer': 'park', paint: { 'fill-color': '#ffe490' } },
    {
      id: 'thicket',
      type: 'fill',
      source: SOURCE,
      'source-layer': 'landcover',
      filter: ['in', ['get', 'class'], ['literal', ['wood', 'wetland']]],
      paint: { 'fill-color': '#c5d197' },
    },
    { id: 'water', type: 'fill', source: SOURCE, 'source-layer': 'water', paint: { 'fill-color': '#bcdcf1', 'fill-outline-color': '#5fa7d6' } },
    {
      id: 'waterway',
      type: 'line',
      source: SOURCE,
      'source-layer': 'waterway',
      paint: { 'line-color': '#5fa7d6', 'line-width': 1.2 },
    },
    {
      id: 'road-edge-minor',
      type: 'line',
      source: SOURCE,
      'source-layer': 'transportation',
      minzoom: 13,
      filter: ['in', ['get', 'class'], ['literal', MINOR]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#9a95a0', 'line-width': width(2.2, 21) },
    },
    {
      id: 'road-edge-major',
      type: 'line',
      source: SOURCE,
      'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', MAJOR]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#9a95a0', 'line-width': width(4, 34) },
    },
    {
      id: 'road-minor',
      type: 'line',
      source: SOURCE,
      'source-layer': 'transportation',
      minzoom: 13,
      filter: ['in', ['get', 'class'], ['literal', MINOR]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#f4f2f5', 'line-width': width(1.2, 18.5) },
    },
    {
      id: 'road-major',
      type: 'line',
      source: SOURCE,
      'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', MAJOR]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#eae7ec', 'line-width': width(2.8, 31) },
    },
    {
      id: 'rail',
      type: 'line',
      source: SOURCE,
      'source-layer': 'transportation',
      filter: ['==', ['get', 'class'], 'rail'],
      paint: { 'line-color': '#1b1a1f', 'line-width': 1.4 },
    },
    {
      id: 'footpath',
      type: 'line',
      source: SOURCE,
      'source-layer': 'transportation',
      minzoom: 14,
      filter: ['==', ['get', 'class'], 'path'],
      paint: { 'line-color': '#4d4954', 'line-width': 0.9, 'line-dasharray': [4, 2.5] },
    },
    {
      id: 'buildings',
      type: 'fill-extrusion',
      source: SOURCE,
      'source-layer': 'building',
      minzoom: 14,
      paint: {
        'fill-extrusion-color': '#c9c5ce',
        'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        // Far out, buildings fade so they do not bury the course; close in, they stand up.
        'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 15, 0.3, 17, 0.82],
        'fill-extrusion-vertical-gradient': true,
      },
    },
    {
      id: STREET_LABEL_LAYER,
      type: 'symbol',
      source: SOURCE,
      'source-layer': 'transportation_name',
      minzoom: 14,
      // Streets only: a bike lane or trail that shares the street's name would print it twice.
      filter: ['!=', ['get', 'class'], 'path'],
      layout: {
        'symbol-placement': 'line',
        'symbol-spacing': 600,
        'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']],
        'text-font': ['Noto Sans Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 14, 11, 19, 15],
        'text-letter-spacing': 0.04,
      },
      // Dark text with a light, slightly see-through halo: the rule for a pale vector basemap.
      paint: { 'text-color': '#33303a', 'text-halo-color': 'rgba(255,255,255,0.85)', 'text-halo-width': 1.4 },
    },
  ],
}

export const COURSE_PURPLE = '#7b2cbf'
/** What the phone felt, painted on the ground under the course. */
export const GROUND_INK = { surface: '#8fa24f', slope: '#8c5a2b' } as const
