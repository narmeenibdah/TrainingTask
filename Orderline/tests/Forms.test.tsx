// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { CustomerForm, OrderForm } from '../src/Forms.tsx'
import { sample } from '../src/sample.ts'

afterEach(cleanup)

it('shows accessible customer errors and submits the corrected values', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  render(<CustomerForm saving={false} onCancel={vi.fn()} onSave={onSave} />)
  const submit = screen.getByRole('button', { name: 'Add customer' })
  const email = screen.getByRole('textbox', { name: 'Email address' })
  await user.type(email, 'bad-email')
  await user.click(submit)
  expect(screen.getByRole('alert').textContent).toBe('Check the highlighted fields.')
  expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Full name' }))
  expect(email.getAttribute('aria-invalid')).toBe('true')
  const descriptionId = email.getAttribute('aria-describedby')
  expect(document.getElementById(descriptionId ?? '')?.textContent).toBe('Enter a valid email address.')
  expect(onSave).not.toHaveBeenCalled()
  await user.type(screen.getByRole('textbox', { name: 'Full name' }), ' Sam Lee ')
  await user.click(submit)
  expect(document.activeElement).toBe(email)
  await user.clear(email)
  await user.type(email, 'sam@example.com')
  await user.type(screen.getByRole('textbox', { name: 'Company' }), 'Grids')
  await user.click(submit)
  expect(onSave).toHaveBeenCalledExactlyOnceWith({ name: 'Sam Lee', email: 'sam@example.com', company: 'Grids' })
})

it('locks order fields and line-item actions during a save and keeps the draft when unlocked', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  const onCancel = vi.fn()
  const props = { customers: sample.customers, products: sample.products, onSave, onCancel }
  const { rerender } = render(<OrderForm {...props} saving={false} />)
  const product = screen.getByLabelText('Product')
  await user.selectOptions(product, 'notebook-set')

  rerender(<OrderForm {...props} saving />)
  expect(product.matches(':disabled')).toBe(true)
  expect(screen.getByLabelText('Customer').matches(':disabled')).toBe(true)
  await user.click(screen.getByRole('button', { name: '+ Add line item' }))
  expect(screen.getAllByLabelText('Product')).toHaveLength(1)
  expect(onSave).not.toHaveBeenCalled()

  rerender(<OrderForm {...props} saving={false} />)
  expect(product.matches(':disabled')).toBe(false)
  expect(screen.getByDisplayValue('Notebook set (NOTE-01)')).toBe(product)
})

it('previews and submits a discounted order', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  render(<OrderForm customers={sample.customers} products={sample.products} saving={false} onCancel={vi.fn()} onSave={onSave} />)
  await user.selectOptions(screen.getByRole('combobox', { name: 'Customer' }), '1')
  await user.selectOptions(screen.getByLabelText('Product'), 'notebook-set')

  const quantity = screen.getByRole('textbox', { name: 'Quantity' })
  await user.clear(quantity)
  await user.type(quantity, '3')
  await user.type(screen.getByRole('textbox', { name: 'Discount % (optional)' }), '20')
  expect(screen.getByText('$43.20')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Create order' }))
  expect(onSave).toHaveBeenCalledExactlyOnceWith({
    customerId: '1', discountPercent: 20, items: [{ productId: 'notebook-set', quantity: 3 }],
  })
})

