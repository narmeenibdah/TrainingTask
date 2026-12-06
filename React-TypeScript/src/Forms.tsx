import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { emailPattern, money, orderTotal, maxPriceCents, maxStock } from './domain.ts'
import type { CatalogOrderInput, Customer, CustomerInput, Product, ProductInput } from './domain.ts'

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: (attributes: {
  id: string; 'aria-invalid': boolean; 'aria-describedby'?: string
}) => ReactNode }) {
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined })}
    {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
  </div>
}

function Actions({ saving, label, onCancel }: { saving: boolean; label: string; onCancel: () => void }) {
  return <div className="form-actions">
    <button type="button" className="button" onClick={onCancel} disabled={saving}>Cancel</button>
    <button className="button primary" disabled={saving}>{saving ? 'Saving…' : label}</button>
  </div>
}

type FormControls = { saving: boolean; onCancel: () => void }

function useValidationFocus() {
  const form = useRef<HTMLFormElement>(null)
  const [attempts, setAttempts] = useState(0)

  useLayoutEffect(() => {
    if (attempts) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [attempts])

  return { form, submitted: attempts > 0, showErrors: () => setAttempts((count) => count + 1) }
}

export function CustomerForm({ customer, saving, onCancel, onSave }: FormControls & {
  customer?: Customer; onSave: (input: CustomerInput) => void
}) {
  const { form, submitted, showErrors } = useValidationFocus()
  const [values, setValues] = useState<CustomerInput>(customer ?? { name: '', email: '', company: '' })
  const input = { name: values.name.trim(), company: values.company.trim(), email: values.email.trim() }
  const errors = {
    name: input.name ? undefined : 'Enter a full name.',
    company: input.company ? undefined : 'Enter a company.',
    email: emailPattern.test(input.email) ? undefined : 'Enter a valid email address.',
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    if (Object.values(errors).some(Boolean)) showErrors()
    else onSave(input)
  }
  return <form ref={form} noValidate onSubmit={submit}>
    {submitted && Object.values(errors).some(Boolean) && <p className="field-error" role="alert">Check the highlighted fields.</p>}
    <fieldset className="draft-fields" disabled={saving}>
      {(['name', 'email', 'company'] as const).map((key) =>
        <Field key={key} id={key} label={{ name: 'Full name', email: 'Email address', company: 'Company' }[key]}
          error={submitted ? errors[key] : undefined}>
          {(attributes) => <input {...attributes} type={key === 'email' ? 'email' : 'text'} required
            value={values[key]} onChange={(event) => setValues({ ...values, [key]: event.target.value })} />}
        </Field>
      )}
    </fieldset>
    <Actions saving={saving} label={customer ? 'Save changes' : 'Add customer'} onCancel={onCancel} />
  </form>
}

type DraftItem = { key: number; productId: string; quantity: string }

function blankItem(key: number): DraftItem {
  return { key, productId: '', quantity: '1' }
}

const wholeNumber = (value: string, min: number, max: number) =>
  /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max

export function OrderForm({ customers, products, saving, onCancel, onSave }: FormControls & {
  customers: Customer[]; products: Product[]; onSave: (input: CatalogOrderInput) => void
}) {
  const [customerId, setCustomerId] = useState('')
  const [items, setItems] = useState<DraftItem[]>([blankItem(0)])
  const [nextKey, setNextKey] = useState(1)
  const [discount, setDiscount] = useState('')
  const { form, submitted, showErrors } = useValidationFocus()
  const lines = items.map((item) => ({ ...item, product: products.find(({ id }) => id === item.productId) }))
  const errors = lines.map((item) => ({
    productId: item.product ? undefined : 'Select a product.',
    quantity: wholeNumber(item.quantity, 1, 10_000) ? undefined : 'Enter a whole quantity from 1 to 10,000.',
  }))
  const discountError = discount === '' || wholeNumber(discount, 0, 100) ? undefined : 'Enter a whole percentage from 0 to 100.'
  const customerError = customers.some(({ id }) => id === customerId) ? undefined : 'Select a customer.'
  const validTotal = !discountError && !errors.some((error) => Object.values(error).some(Boolean))
  const input = {
    customerId, discountPercent: Number(discount),
    items: items.map(({ productId, quantity }) => ({ productId, quantity: Number(quantity) })),
  }
  const total = validTotal ? orderTotal({ ...input, items: lines.flatMap(({ product, quantity }) =>
    product ? [{ description: product.name, unitPriceCents: product.unitPriceCents, quantity: Number(quantity) }] : [],
  ) }) : null

  function update(key: number, field: 'productId' | 'quantity', value: string) {
    setItems((current) => current.map((item) => item.key === key ? { ...item, [field]: value } : item))
  }

  return <form ref={form} noValidate onSubmit={(event) => {
    event.preventDefault()
    if (saving) return
    if (!validTotal || customerError) showErrors()
    else onSave(input)
  }}>
    {submitted && (!validTotal || customerError) && <p className="field-error" role="alert">Check the highlighted fields.</p>}
    <fieldset className="draft-fields" disabled={saving}>
      <Field id="customer" label="Customer" error={submitted ? customerError : undefined}>
        {(attributes) => <select {...attributes} required value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
          <option value="">Select a customer</option>
          {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
        </select>}
      </Field>
      <p className="form-hint">Stock is committed when the order moves to Processing.</p>
      {lines.map((item, index) => <fieldset key={item.key}>
        <legend>Item {index + 1}</legend>
        <Field id={`product-${item.key}`} label="Product" error={submitted ? errors[index].productId : undefined}>
          {(attributes) => <select {...attributes} required value={item.productId}
            onChange={(event) => update(item.key, 'productId', event.target.value)}>
            <option value="">Select a product</option>
            {products.map((product) => <option key={product.id} value={product.id}>{product.name} ({product.sku})</option>)}
          </select>}
        </Field>
        {item.product && <p className="form-hint">{money(item.product.unitPriceCents)} per unit · {item.product.stock} available</p>}
        <Field id={`quantity-${item.key}`} label="Quantity" error={submitted ? errors[index].quantity : undefined}>
          {(attributes) => <input {...attributes} required inputMode="numeric" value={item.quantity}
            onChange={(event) => update(item.key, 'quantity', event.target.value)} />}
        </Field>
        {items.length > 1 && <button type="button" className="button" aria-label={`Remove item ${index + 1}`}
          onClick={() => setItems(items.filter(({ key }) => key !== item.key))}>Remove item</button>}
      </fieldset>)}
      <button type="button" className="button" disabled={items.length >= 100} onClick={() => {
        setItems([...items, blankItem(nextKey)])
        setNextKey(nextKey + 1)
      }}>+ Add line item</button>
      <Field id="discount" label="Discount % (optional)" error={submitted ? discountError : undefined}>
        {(attributes) => <input {...attributes} inputMode="numeric" value={discount} placeholder="0"
          onChange={(event) => setDiscount(event.target.value)} />}
      </Field>
      <div className="order-total">Order total <output>{total === null ? '—' : money(total)}</output></div>
    </fieldset>
    <Actions saving={saving} label="Create order" onCancel={onCancel} />
  </form>
}

export function ProductForm({ product, products, saving, onCancel, onSave }: FormControls & {
  product?: Product; products: Product[]; onSave: (input: ProductInput, initialStock: number) => void
}) {
  const { form, submitted, showErrors } = useValidationFocus()
  const [draft, setDraft] = useState({ name: product?.name ?? '', sku: product?.sku ?? '',
    price: product ? (product.unitPriceCents / 100).toFixed(2) : '', stock: '0' })
  const name = draft.name.trim()
  const sku = draft.sku.trim().toUpperCase()
  const price = Number(draft.price)
  const errors = {
    name: name ? undefined : 'Enter a product name.',
    sku: !sku ? 'Enter a SKU.' : products.some((entry) => entry.id !== product?.id && entry.sku === sku)
      ? 'This SKU is already in use.' : undefined,
    price: /^\d+(\.\d{1,2})?$/.test(draft.price) && price * 100 <= maxPriceCents
      ? undefined : 'Enter a price from $0 to $1,000,000 with up to two decimals.',
    stock: product || wholeNumber(draft.stock, 0, maxStock) ? undefined : 'Enter a whole stock quantity from 0 to 1,000,000.',
  }
  const invalid = Object.values(errors).some(Boolean)
  const labels = { name: 'Product name', sku: 'SKU', price: 'Selling price (USD)', stock: 'Opening stock' }
  return <form ref={form} noValidate onSubmit={(event) => {
    event.preventDefault()
    if (saving) return
    if (invalid) showErrors()
    else onSave({ name, sku, unitPriceCents: Math.round(price * 100) }, Number(draft.stock))
  }}>
    {submitted && invalid && <p className="field-error" role="alert">Check the highlighted fields.</p>}
    <fieldset className="draft-fields" disabled={saving}>
      {(['name', 'sku', 'price', 'stock'] as const).filter((key) => key !== 'stock' || !product).map((key) =>
        <Field key={key} id={`product-${key}`} label={labels[key]} error={submitted ? errors[key] : undefined}>
          {(attributes) => <input {...attributes} required value={draft[key]}
            inputMode={key === 'price' ? 'decimal' : key === 'stock' ? 'numeric' : undefined}
            onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />}
        </Field>)}
    </fieldset>
    <Actions saving={saving} label={product ? 'Save changes' : 'Add product'} onCancel={onCancel} />
  </form>
}

export function ReplenishForm({ product, saving, onCancel, onSave }: FormControls & {
  product: Product; onSave: (quantity: number) => void
}) {
  const { form, submitted, showErrors } = useValidationFocus()
  const [quantity, setQuantity] = useState('')
  const error = wholeNumber(quantity, 1, maxStock)
    ? undefined : 'Enter a whole quantity from 1 to 1,000,000.'
  return <form ref={form} noValidate onSubmit={(event) => {
    event.preventDefault()
    if (saving) return
    if (error) showErrors()
    else onSave(Number(quantity))
  }}>
    <p className="form-hint">{product.stock} units currently available.</p>
    <Field id="replenish-quantity" label="Quantity to add" error={submitted ? error : undefined}>
      {(attributes) => <input {...attributes} required disabled={saving} inputMode="numeric" value={quantity}
        onChange={(event) => setQuantity(event.target.value)} />}
    </Field>
    <Actions saving={saving} label="Replenish stock" onCancel={onCancel} />
  </form>
}

