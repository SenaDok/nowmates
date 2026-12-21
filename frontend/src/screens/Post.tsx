import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { FilterChips } from '../components/FilterChips'
import { PlaceMap } from '../components/PlaceMap'
import { Spinner } from '../components/Spinner'
import { TextArea } from '../components/TextArea'
import { TextField } from '../components/TextField'
import { categoryIcons } from '../config/categoryIcons'
import { copy } from '../config/copy'
import { limits } from '../config/limits'
import { errorMessage } from '../lib/errorMessage'
import { hasErrors, type FieldErrors } from '../lib/validation'
import { createHangout } from '../services/hangouts'
import { listInterests } from '../services/interests'
import { searchPlaces, type Place } from '../services/places'
import type { Interest } from '../services/types'
import './Post.css'

const { min, max } = limits.groupSize
const PLACES = searchPlaces('')
const SIZES = Array.from({ length: max - min + 1 }, (_, i) => String(min + i))

export function Post() {
  const t = copy.post
  const navigate = useNavigate()

  const [interests, setInterests] = useState<Interest[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const [title, setTitle] = useState('')
  const [interestId, setInterestId] = useState('')
  const [query, setQuery] = useState('')
  const [place, setPlace] = useState<Place | null>(null)
  const [hours, setHours] = useState(String(limits.hangoutDurationsHours[0]))
  const [size, setSize] = useState(String(limits.groupSize.default))
  const [description, setDescription] = useState('')

  const [errors, setErrors] = useState<FieldErrors<'title' | 'category' | 'place'>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [posting, setPosting] = useState(false)

  useEffect(() => {
    let cancelled = false
    listInterests()
      .then((list) => !cancelled && setInterests(list))
      .catch(() => !cancelled && setLoadFailed(true))
    return () => {
      cancelled = true
    }
  }, [attempt])

  const suggestions = place ? [place] : searchPlaces(query).slice(0, limits.placeSuggestions)

  const choosePlace = (p: Place) => {
    setPlace(p)
    setQuery(p.name)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const found: typeof errors = {
      title: title.trim() ? undefined : t.errors.titleRequired,
      category: interestId ? undefined : t.errors.categoryRequired,
      place: place ? undefined : t.errors.placeRequired,
    }
    setErrors(found)
    setSubmitError(null)
    if (hasErrors(found) || !place) return

    setPosting(true)
    try {
      await createHangout({
        interestId,
        title: title.trim(),
        meetingPoint: place.name,
        durationMinutes: Number(hours) * 60,
        maxParticipants: Number(size),
        description: description.trim() || undefined,
      })
      navigate('/home')
    } catch (err) {
      setSubmitError(errorMessage(err))
      setPosting(false)
    }
  }

  return (
    <form className="post stack" onSubmit={submit} noValidate>
      <h1>{t.title}</h1>

      <TextField
        label={t.what}
        value={title}
        maxLength={limits.hangoutTitleMax}
        onChange={(e) => setTitle(e.target.value)}
        error={errors.title}
        required
      />

      <div className="field">
        <span className="field__label" aria-hidden="true">
          {t.category}
        </span>
        {interests ? (
          <div className="post__categories">
            <FilterChips
              label={t.category}
              options={interests.map((i) => ({
                id: i.id,
                label: [categoryIcons[i.slug], i.name].filter(Boolean).join(' '),
              }))}
              value={interestId}
              onChange={setInterestId}
            />
          </div>
        ) : loadFailed ? (
          <div className="inline-error">
            <p className="field__error">{copy.signup.fields.interestsLoadError}</p>
            <Button
              variant="secondary"
              size="small"
              onClick={() => {
                setLoadFailed(false)
                setAttempt((n) => n + 1)
              }}
            >
              {copy.common.retry}
            </Button>
          </div>
        ) : (
          <Spinner label={copy.common.loading} />
        )}
        {errors.category && <p className="field__error">{errors.category}</p>}
      </div>

      <div className="post__place">
        <TextField
          label={`📍 ${t.place}`}
          type="search"
          placeholder={t.placeSearch}
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPlace(null)
          }}
          error={errors.place}
          required
        />
        {suggestions.length > 0 ? (
          <ul className="post__suggestions">
            {suggestions.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="post__suggestion"
                  aria-pressed={place?.id === p.id}
                  onClick={() => choosePlace(p)}
                >
                  📍 {p.name}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="field__hint">{t.noPlace}</p>
        )}
        <PlaceMap places={PLACES} selectedId={place?.id ?? null} onChoose={choosePlace} />
        <p className="field__hint">{t.placeNote}</p>
      </div>

      <div className="field">
        <span className="field__label" aria-hidden="true">
          {t.duration}
        </span>
        <div className="post__row">
          <FilterChips
            label={t.duration}
            options={limits.hangoutDurationsHours.map((h) => ({ id: String(h), label: t.hours(h) }))}
            value={hours}
            onChange={setHours}
          />
        </div>
      </div>

      <div className="field">
        <span className="field__label" aria-hidden="true">
          {t.groupSize}
        </span>
        <div className="post__row">
          <FilterChips
            label={t.groupSize}
            options={SIZES.map((n) => ({ id: n, label: n }))}
            value={size}
            onChange={setSize}
          />
        </div>
      </div>

      <TextArea
        label={t.description}
        optional
        value={description}
        maxLength={limits.hangoutDescriptionMax}
        onChange={(e) => setDescription(e.target.value)}
      />

      {submitError && (
        <p className="alert alert--error" role="alert">
          {submitError}
        </p>
      )}
      <Button type="submit" fullWidth loading={posting}>
        {t.submit}
      </Button>
    </form>
  )
}
