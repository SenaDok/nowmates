import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { Button } from '../components/Button'
import { PersonAvatar } from '../components/PersonAvatar'
import { Spinner } from '../components/Spinner'
import { categoryIcons } from '../config/categoryIcons'
import { copy } from '../config/copy'
import { iceBreakerFor } from '../config/icebreakers'
import { limits } from '../config/limits'
import { firstName } from '../lib/cardStyle'
import { errorMessage } from '../lib/errorMessage'
import { minutesUntil } from '../lib/time'
import { ApiError } from '../services/apiClient'
import { listMessages, openChat } from '../services/chat'
import { getHangout } from '../services/hangouts'
import type { Hangout, Message } from '../services/types'
import { useAuth } from '../state/authContext'
import './Chat.css'

/** API answers that mean "you can't be here": back to the detail page. */
const SHUT = ['FORBIDDEN', 'CHAT_CLOSED', 'NOT_FOUND']

const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function merge(current: Message[], incoming: Message[]) {
  const byId = new Map([...current, ...incoming].map((m) => [m.id, m]))
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function Chat() {
  const { id = '' } = useParams()
  // A new chat starts from a clean state
  return <ChatRoom key={id} id={id} />
}

function ChatRoom({ id }: { id: string }) {
  const t = copy.chat
  const { user } = useAuth()

  const [hangout, setHangout] = useState<Hangout | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [shut, setShut] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const chat = useRef<ReturnType<typeof openChat> | null>(null)
  const list = useRef<HTMLDivElement>(null)

  const add = useCallback((incoming: Message[]) => setMessages((current) => merge(current, incoming)), [])

  useEffect(() => {
    let cancelled = false
    const refresh = async () => {
      const history = await listMessages(id)
      if (!cancelled) add(history)
    }
    const load = async () => {
      const found = await getHangout(id)
      if (cancelled) return
      if (!(found.joined || found.isHost) || found.status !== 'ACTIVE') return setShut(true)
      await refresh()
      if (cancelled) return
      setHangout(found)
      chat.current = openChat(id, {
        onMessage: (m) => add([m]),
        // Picks up anything sent while we were not connected
        onJoined: () => void refresh().catch(() => {}),
        onClosed: () => setShut(true),
      })
    }
    load().catch((err) => {
      if (cancelled) return
      if (err instanceof ApiError && SHUT.includes(err.code)) setShut(true)
      else setLoadFailed(true)
    })
    return () => {
      cancelled = true
      chat.current?.close()
      chat.current = null
    }
  }, [id, attempt, add])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [messages, hangout])

  const detail = `/hangouts/${encodeURIComponent(id)}`
  const expired = hangout !== null && new Date(hangout.expiresAt).getTime() <= now
  if (shut || expired) return <Navigate to={detail} replace />

  if (loadFailed) {
    return (
      <div className="center-state">
        <div className="stack">
          <p className="muted">{copy.common.offlineText}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setLoadFailed(false)
              setAttempt((n) => n + 1)
            }}
          >
            {copy.common.retry}
          </Button>
        </div>
      </div>
    )
  }
  if (!hangout) {
    return (
      <div className="center-state">
        <Spinner size="large" label={copy.common.loading} />
      </div>
    )
  }

  const question = iceBreakerFor(hangout.interest.name)

  /** True when the message went out */
  const send = async (body: string) => {
    if (!chat.current) return false
    setSending(true)
    setError(null)
    try {
      add([await chat.current.send(body)])
      return true
    } catch (err) {
      if (err instanceof ApiError && SHUT.includes(err.code)) setShut(true)
      else setError(errorMessage(err))
      return false
    } finally {
      setSending(false)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    if (await send(body)) setText('')
  }

  return (
    <div className="chat">
      <header className="chat__header">
        <Link to={detail} className="chat__back" aria-label={t.back}>
          ←
        </Link>
        <div>
          <h1 className="chat__title">{hangout.title}</h1>
          <p className="chat__sub">{t.subtitle(hangout.participantCount, minutesUntil(hangout.expiresAt, now))}</p>
        </div>
      </header>

      <p className="chat__note">{t.expiryNote}</p>

      <section className="chat__icebreaker">
        <h2 className="chat__icebreaker-label">
          <span aria-hidden="true">{categoryIcons[hangout.interest.slug]} </span>
          {t.iceBreaker(hangout.interest.name)}
        </h2>
        <p className="chat__question">{question}</p>
        <Button size="small" onClick={() => void send(question)} disabled={sending}>
          {t.sendQuestion}
        </Button>
      </section>

      <div className="chat__messages" ref={list} role="log" aria-label={t.messages}>
        {messages.map((m) => {
          const mine = m.sender.id === user?.id
          return (
            <div key={m.id} className={mine ? 'chat__row chat__row--mine' : 'chat__row'}>
              <PersonAvatar id={m.sender.id} name={m.sender.displayName} picture={m.sender.picture} size={32} />
              <div className="chat__content">
                {!mine && <p className="chat__name">{firstName(m.sender.displayName)}</p>}
                <p className="chat__bubble">{m.body}</p>
                <time className="chat__time" dateTime={m.createdAt}>
                  {clock(m.createdAt)}
                </time>
              </div>
            </div>
          )
        })}
      </div>

      {error && (
        <p className="field__error chat__error" role="alert">
          {error}
        </p>
      )}

      <form className="chat__input" onSubmit={submit}>
        <input
          className="chat__field"
          aria-label={t.message}
          placeholder={t.placeholder}
          maxLength={limits.chatMessageMax}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="chat__send" aria-label={t.send} disabled={!text.trim() || sending}>
          ➤
        </button>
      </form>
    </div>
  )
}
