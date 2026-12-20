import { Link } from 'react-router'
import { buttonClass } from '../components/buttonClass'
import { copy } from '../config/copy'

export function NotFound() {
  return (
    <div className="center-state">
      <div className="stack">
        <h1>{copy.notFound.title}</h1>
        <p className="muted">{copy.notFound.text}</p>
        <Link to="/" className={buttonClass({ variant: 'secondary' })}>
          {copy.notFound.back}
        </Link>
      </div>
    </div>
  )
}
