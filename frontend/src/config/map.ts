/** Settings for the place map (Leaflet with OpenStreetMap tiles). */
export const mapConfig = {
  /** Pfarrkirchen */
  center: [48.43, 12.94] as [number, number],
  zoom: 15,
  tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  /** Pin diameters in px */
  pinSize: { place: 24, partner: 36 },
}
