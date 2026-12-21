import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { copy } from '../config/copy'
import { Privacy } from './Privacy'

describe('Privacy', () => {
  it('shows the placeholder text', () => {
    render(
      <MemoryRouter>
        <Privacy />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: copy.privacy.title })).toBeInTheDocument()
    expect(screen.getByText(copy.privacy.text)).toBeInTheDocument()
  })
})
