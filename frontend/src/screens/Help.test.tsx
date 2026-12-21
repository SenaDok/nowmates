import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { copy } from '../config/copy'
import { Help } from './Help'

describe('Help', () => {
  it('shows the 5 questions', () => {
    render(
      <MemoryRouter>
        <Help />
      </MemoryRouter>,
    )
    expect(copy.help.items).toHaveLength(5)
    for (const item of copy.help.items) expect(screen.getByText(item.q)).toBeInTheDocument()
  })
})
