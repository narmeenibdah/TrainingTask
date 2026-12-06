// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it } from 'vitest'
import App from '../src/App.tsx'

beforeEach(() => {
  localStorage.clear()
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
})

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

it('combines case-insensitive search and status, reacts to mutations, and resets empty filters', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole('button', { name: 'Orders' }))
  await screen.findByRole('table', { name: 'Orders' })

  const search = screen.getByRole('searchbox', { name: 'Search orders' })
  const status = screen.getByRole('combobox', { name: 'Filter by status' })
  await user.type(search, 'ord-1003')
  expect(screen.getByRole('button', { name: 'ORD-1003' })).toBeTruthy()
  await user.clear(search)
  await user.type(search, 'oLiViA')
  await user.selectOptions(status, 'Pending')
  expect(screen.getByText('0 of 3 orders match')).toBeTruthy()

  await user.click(screen.getByRole('button', { name: 'Create order' }))
  const form = within(screen.getByRole('dialog', { name: 'Create order' }))
  await user.selectOptions(form.getByLabelText('Customer'), '1')
  await user.selectOptions(form.getByLabelText('Product'), 'notebook-set')

  await user.type(form.getByLabelText('Discount % (optional)'), '10')
  await user.click(form.getByRole('button', { name: 'Create order' }))

  const order = await screen.findByRole('button', { name: 'ORD-1004' })
  expect(screen.getByText('1 of 4 orders match')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'ORD-1003' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'ORD-1002' })).toBeNull()

  await user.click(order)
  const details = within(screen.getByRole('dialog', { name: 'Order ORD-1004' }))
  expect(details.getByText('Olivia Rhye')).toBeTruthy()
  expect(details.getByText('Pending')).toBeTruthy()
  expect(details.getByRole('row', { name: 'Notebook set 1 $18.00' })).toBeTruthy()
  expect(details.getByText('Discount (10%)').nextElementSibling?.textContent).toBe('$1.80')
  expect(details.getByText('Subtotal').nextElementSibling?.textContent).toBe('$18.00')
  expect(details.getByText('Total').nextElementSibling?.textContent).toBe('$16.20')
  await user.click(details.getByRole('button', { name: 'Close dialog' }))

  await user.click(screen.getByRole('button', { name: 'Update status for ORD-1004' }))
  await user.selectOptions(screen.getByLabelText('Status for ORD-1004'), 'Processing')
  await user.click(screen.getByRole('button', { name: 'Save status' }))
  await screen.findByText('0 of 4 orders match')
  expect(document.activeElement).toBe(search)
  await user.click(screen.getByRole('button', { name: 'Reset filters' }))
  expect(screen.getByText('4 of 4 orders match')).toBeTruthy()
  expect(screen.getByRole('row', { name: /ORD-1004.*Processing/ })).toBeTruthy()

  const sort = screen.getByRole('combobox', { name: 'Sort orders' })
  const firstOrder = () => within(screen.getByRole('table', { name: 'Orders' })).getAllByRole('row')[1]
  expect(within(firstOrder()).getByRole('button', { name: 'ORD-1004' })).toBeTruthy()
  await user.selectOptions(sort, 'highest')
  expect(within(firstOrder()).getByRole('button', { name: 'ORD-1002' })).toBeTruthy()
  await user.selectOptions(sort, 'lowest')
  expect(within(firstOrder()).getByRole('button', { name: 'ORD-1004' })).toBeTruthy()
})

it('updates Overview and its filtered destinations after confirming an order', async () => {
  const user = userEvent.setup()
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Overview', level: 1 })).toBeTruthy()
  await user.click(await screen.findByRole('button', { name: 'Pending orders: 1' }))
  expect(screen.getByDisplayValue('Pending')).toBe(screen.getByLabelText('Filter by status'))
  await user.click(screen.getByRole('button', { name: 'Create order' }))
  const form = within(screen.getByRole('dialog', { name: 'Create order' }))
  await user.selectOptions(form.getByLabelText('Customer'), '1')
  await user.selectOptions(form.getByLabelText('Product'), 'desk-organizer')
  await user.clear(form.getByLabelText('Quantity'))
  await user.type(form.getByLabelText('Quantity'), '4')
  await user.click(form.getByRole('button', { name: 'Create order' }))

  await user.click(await screen.findByRole('button', { name: 'Update status for ORD-1004' }))
  await user.selectOptions(screen.getByLabelText('Status for ORD-1004'), 'Processing')
  await user.click(screen.getByRole('button', { name: 'Save status' }))
  await screen.findByText('1 of 4 orders match')
  await user.click(screen.getByRole('button', { name: 'Overview' }))

  expect(screen.getByRole('button', { name: 'Pending orders: 1' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Low-stock products: 2' })).toBeTruthy()
  expect(screen.getByText('$162.50')).toBeTruthy()
  const lowStock = within(screen.getByRole('region', { name: 'Low-stock inventory' }))
  expect(lowStock.getByText('Desk organizer').closest('li')?.textContent).toContain('4 available')
  const recent = within(screen.getByRole('region', { name: 'Recent activity' }))
  expect(recent.getAllByRole('listitem')).toHaveLength(5)
  expect(recent.getByText(/Committed 4 units of Desk organizer/)).toBeTruthy()
  await user.click(recent.getByRole('button', { name: 'View activity' }))
  expect(screen.getByRole('heading', { name: 'Activity', level: 1 })).toBeTruthy()
  expect(screen.getAllByRole('listitem')).toHaveLength(6)

  await user.click(screen.getByRole('button', { name: 'Overview' }))
  await user.click(screen.getByRole('button', { name: 'Low-stock products: 2' }))
  expect(screen.getByRole('checkbox', { name: 'Low stock only', checked: true })).toBeTruthy()
  expect(screen.getByText('Desk organizer').closest('tr')?.textContent).toContain('Low stock')
  expect(screen.queryByRole('row', { name: /Notebook set/ })).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Replenish Desk organizer' }))
  const replenish = within(screen.getByRole('dialog', { name: 'Replenish Desk organizer' }))
  await user.type(replenish.getByLabelText('Quantity to add'), '2')
  await user.click(replenish.getByRole('button', { name: 'Replenish stock' }))
  await screen.findByText('Stock replenished.')
  expect(screen.queryByRole('row', { name: /Desk organizer/ })).toBeNull()
})

