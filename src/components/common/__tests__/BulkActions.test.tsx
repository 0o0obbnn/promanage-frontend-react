import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BulkActions } from '../BulkActions'

describe('BulkActions', () => {
  it('renders nothing when selectedCount is 0', () => {
    const { container } = render(
      <BulkActions selectedCount={0} actions={[]} onClearSelection={vi.fn()} />
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders the selected count and action buttons', () => {
    render(
      <BulkActions
        selectedCount={3}
        actions={[
          { label: '批量认领', onClick: vi.fn() },
          { label: '批量归档', onClick: vi.fn() },
        ]}
        onClearSelection={vi.fn()}
      />
    )
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('批量认领')).toBeInTheDocument()
    expect(screen.getByText('批量归档')).toBeInTheDocument()
  })

  it('invokes the action onClick handler', () => {
    const onClaim = vi.fn()
    render(
      <BulkActions
        selectedCount={2}
        actions={[{ label: '批量认领', onClick: onClaim }]}
        onClearSelection={vi.fn()}
      />
    )
    fireEvent.click(screen.getByText('批量认领'))
    expect(onClaim).toHaveBeenCalledTimes(1)
  })

  it('invokes onClearSelection when the clear (X) button is clicked', () => {
    const onClear = vi.fn()
    render(
      <BulkActions
        selectedCount={1}
        actions={[]}
        onClearSelection={onClear}
      />
    )
    fireEvent.click(screen.getByLabelText('清除选择'))
    expect(onClear).toHaveBeenCalledTimes(1)
  })

  it('hides actions marked hidden', () => {
    render(
      <BulkActions
        selectedCount={1}
        actions={[
          { label: '批量认领', onClick: vi.fn(), hidden: true },
          { label: '批量归档', onClick: vi.fn() },
        ]}
        onClearSelection={vi.fn()}
      />
    )
    expect(screen.queryByText('批量认领')).not.toBeInTheDocument()
    expect(screen.getByText('批量归档')).toBeInTheDocument()
  })
})
