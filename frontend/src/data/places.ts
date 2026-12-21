/** Placeholder places around Pfarrkirchen. Names are made up and coordinates approximate. */
export type PlaceType =
  | 'cafe'
  | 'bistro'
  | 'bakery'
  | 'iceCream'
  | 'restaurant'
  | 'snackBar'
  | 'boardGameCafe'
  | 'library'
  | 'cinema'
  | 'park'
  | 'path'
  | 'sportsGround'
  | 'pool'
  | 'meadow'

export interface Place {
  id: string
  name: string
  type: PlaceType
  lat: number
  lng: number
  isPartner: boolean
}

export const places: readonly Place[] = [
  { id: 'cafe-linde', name: 'Café Linde', type: 'cafe', lat: 48.4331, lng: 12.9385, isPartner: true },
  { id: 'stadtplatz-bistro', name: 'Stadtplatz Bistro', type: 'bistro', lat: 48.4326, lng: 12.9392, isPartner: false },
  { id: 'baeckerei-sonnenkorn', name: 'Bäckerei Sonnenkorn', type: 'bakery', lat: 48.4319, lng: 12.9378, isPartner: false },
  { id: 'eiscafe-bellaluna', name: 'Eiscafé Bellaluna', type: 'iceCream', lat: 48.4329, lng: 12.9401, isPartner: true },
  { id: 'pizzeria-olivo', name: 'Pizzeria Olivo', type: 'restaurant', lat: 48.4342, lng: 12.9367, isPartner: false },
  { id: 'kebab-ecke', name: 'Kebab Ecke', type: 'snackBar', lat: 48.4314, lng: 12.9412, isPartner: false },
  { id: 'gasthaus-hirsch', name: 'Gasthaus Zum Hirschen', type: 'restaurant', lat: 48.4337, lng: 12.9419, isPartner: false },
  { id: 'spielecafe-wuerfel', name: 'Spielecafé Würfel', type: 'boardGameCafe', lat: 48.4308, lng: 12.9371, isPartner: true },
  { id: 'stadtbuecherei', name: 'Stadtbücherei', type: 'library', lat: 48.4322, lng: 12.9408, isPartner: false },
  { id: 'kino-lichtspiel', name: 'Kino Lichtspiel', type: 'cinema', lat: 48.4347, lng: 12.9398, isPartner: true },
  { id: 'stadtpark', name: 'Stadtpark', type: 'park', lat: 48.4298, lng: 12.9405, isPartner: false },
  { id: 'rottauen-weg', name: 'Rottauen Weg', type: 'path', lat: 48.4276, lng: 12.9352, isPartner: false },
  { id: 'sportplatz-sued', name: 'Sportplatz Süd', type: 'sportsGround', lat: 48.4261, lng: 12.9431, isPartner: false },
  { id: 'freibad', name: 'Freibad Pfarrkirchen', type: 'pool', lat: 48.4283, lng: 12.9447, isPartner: false },
  { id: 'trabrennbahn-wiese', name: 'Wiese an der Trabrennbahn', type: 'meadow', lat: 48.4358, lng: 12.9334, isPartner: false },
]
