import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { copy } from '../config/copy'
import { mapConfig } from '../config/map'
import type { Place } from '../services/places'
import { Button } from './Button'
import './PlaceMap.css'

interface PlaceMapProps {
  places: readonly Place[]
  selectedId: string | null
  onChoose: (place: Place) => void
}

function pinIcon(place: Place, selected: boolean) {
  const size = mapConfig.pinSize[place.isPartner ? 'partner' : 'place']
  const classes = ['place-pin', place.isPartner && 'place-pin--partner', selected && 'place-pin--selected']
  return L.divIcon({
    className: classes.filter(Boolean).join(' '),
    html: place.isPartner ? '<span aria-hidden="true">★</span>' : '',
    iconSize: [size, size],
  })
}

/** Map with one pin per listed place. There is no free pin: only listed places can be chosen. */
export function PlaceMap({ places, selectedId, onChoose }: PlaceMapProps) {
  const t = copy.post
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const markers = useRef(new Map<string, L.Marker>())
  const [openId, setOpenId] = useState<string | null>(null)

  // A new selection closes the card.
  const [lastSelected, setLastSelected] = useState(selectedId)
  if (lastSelected !== selectedId) {
    setLastSelected(selectedId)
    setOpenId(null)
  }
  const open = places.find((p) => p.id === openId)

  useEffect(() => {
    const instance = L.map(container.current!).setView(mapConfig.center, mapConfig.zoom)
    L.tileLayer(mapConfig.tileUrl, {
      attribution: mapConfig.attribution,
      maxZoom: mapConfig.maxZoom,
    }).addTo(instance)
    instance.on('click', () => setOpenId(null))
    map.current = instance

    const added = markers.current
    for (const place of places) {
      const marker = L.marker([place.lat, place.lng], { title: place.name, icon: pinIcon(place, false) })
        .on('click', () => setOpenId(place.id))
        .on('keypress', (e) => {
          if ((e as L.LeafletKeyboardEvent).originalEvent.key === 'Enter') setOpenId(place.id)
        })
        .addTo(instance)
      added.set(place.id, marker)
    }

    return () => {
      instance.remove()
      added.clear()
      map.current = null
    }
  }, [places])

  useEffect(() => {
    for (const place of places) {
      const selected = place.id === selectedId
      const marker = markers.current.get(place.id)
      marker?.setIcon(pinIcon(place, selected))
      marker?.setZIndexOffset(selected ? 1000 : 0)
      if (selected) map.current?.panTo([place.lat, place.lng])
    }
  }, [places, selectedId])

  return (
    <div className="place-map">
      <div ref={container} className="place-map__canvas" role="region" aria-label={t.mapLabel} />
      {open && (
        <div className="place-map__card">
          <div className="place-map__info">
            <strong>{open.name}</strong>
            <span className="place-map__type">{t.placeTypes[open.type]}</span>
            {open.isPartner && <span className="place-map__badge">{t.partner}</span>}
          </div>
          <Button
            size="small"
            onClick={() => {
              onChoose(open)
              setOpenId(null)
            }}
          >
            {t.choosePlace}
          </Button>
        </div>
      )}
    </div>
  )
}
