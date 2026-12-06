import { useEffect, useReducer, useRef, useState } from 'react'
import { api } from './api.ts'
import { DataTable } from './DataTable.tsx'
import { isLowStock, isStatus, lowStockThreshold, money, nextStatuses, orderTotal, statuses } from './domain.ts'
import type { Activity, Customer, Order, Product, Snapshot } from './domain.ts'
import { CustomerForm, OrderForm, ProductForm, ReplenishForm } from './Forms.tsx'
import { OrderDetails } from './OrderDetails.tsx'
import { defaultOrderControls, isOrderSort, orderSortLabels, visibleOrders } from './orderView.ts'
import type { OrderControls } from './orderView.ts'
import './App.css'

type Page = 'Overview' | 'Customers' | 'Orders' | 'Products' | 'Activity'
type Editor = { type: 'customer'; customer?: Customer } | { type: 'order' }
  | { type: 'status' | 'details'; order: Order }
  | { type: 'product'; product?: Product } | { type: 'replenish'; product: Product }
type State =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; data: Snapshot; saving: boolean; error?: string }
type Action =
  | { type: 'loading' }
  | { type: 'loaded'; data: Snapshot }
  | { type: 'loadFailed'; message: string }
  | { type: 'saving' }
  | { type: 'saveFailed'; message: string }
  | { type: 'clearError' }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'loading': return { phase: 'loading' }
    case 'loaded': return { phase: 'ready', data: action.data, saving: false }
    case 'loadFailed': return { phase: 'error', message: action.message }
    case 'saving': return state.phase === 'ready' ? { ...state, saving: true, error: undefined } : state
    case 'saveFailed': return state.phase === 'ready' ? { ...state, saving: false, error: action.message } : state
    case 'clearError': return state.phase === 'ready' ? { ...state, error: undefined } : state
  }
}

const descriptions: Record<Page, string> = {
  Overview: 'Track order progress, stock levels, and recent changes.',
  Customers: 'Manage customer records and keep contact information up to date.',
  Orders: 'Create orders, review totals, and track fulfillment.',
  Products: 'Manage your product catalog and replenish available stock.',
  Activity: 'Review recent customer, order, product, and stock changes.',
}

const glyphs = {
  Overview: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  Customers: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  Orders: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4m-9 4v10M7.5 5l9 4',
  Products: 'M3 4h18v16H3zM3 9h18m-12 5h6',
  Completed: 'M5 12l4 4L19 6',
  Activity: 'M2 12h5l3-8 4 16 3-8h5',
  search: 'M21 21l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  plus: 'M12 5v14M5 12h14',
  edit: 'm14 6 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11z',
  close: 'm6 6 12 12M18 6 6 18',
  mark: 'M3 5h8v6H3zm10 0h8v6h-8zM3 13h8v6H3zm10 0h8v6h-8z',
}
const sections = ['Customers', 'Orders', 'Products', 'Activity'] as const
const pages: Page[] = ['Overview', ...sections]

function Icon({ name }: { name: keyof typeof glyphs }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={glyphs[name]} /></svg>
}

const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.'
const displayDate = (value: string, withTime = false) => new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium', timeStyle: withTime ? 'short' : undefined,
}).format(new Date(value))

function ActivityFeed({ entries, limit }: { entries: readonly Activity[]; limit?: number }) {
  if (!entries.length) return <p className="empty">No activity yet. Successful changes will appear here.</p>
  const latest = [...entries].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit ?? entries.length)
  return <ul className="activity">{latest.map((event) => <li key={event.id}>
    <span className="metric-icon"><Icon name={event.kind === 'customer' ? 'Customers' : event.kind === 'order' ? 'Orders' : 'Products'} /></span>
    <div><strong>{event.message}</strong><time dateTime={event.timestamp}>{displayDate(event.timestamp, true)}</time></div>
  </li>)}</ul>
}

function Overview({ data, openPending, openLowStock, openActivity }: {
  data: Snapshot; openPending: () => void; openLowStock: () => void; openActivity: () => void
}) {
  const pending = data.orders.filter(({ status }) => status === 'Pending').length
  const lowStock = data.products.filter(isLowStock).sort((a, b) => a.stock - b.stock)
  const completedValue = data.orders.filter(({ status }) => status === 'Completed')
    .reduce((sum, order) => sum + orderTotal(order), 0)
  return <>
    <div className="overview overview-summary">
      <button className="metric overview-link" aria-label={`Pending orders: ${pending}`} onClick={openPending}>
        <span className="metric-icon"><Icon name="Orders" /></span>
        <div><span>Pending orders</span><strong>{pending}</strong></div>
      </button>
      <button className="metric overview-link" aria-label={`Low-stock products: ${lowStock.length}`} onClick={openLowStock}>
        <span className="metric-icon"><Icon name="Products" /></span>
        <div><span>Low-stock products</span><strong>{lowStock.length}</strong></div>
      </button>
      <div className="metric">
        <span className="metric-icon"><Icon name="Completed" /></span>
        <div><span>Completed order value</span><strong>{money(completedValue)}</strong></div>
      </div>
    </div>
    <div className="overview-panels">
      <section className="panel" aria-labelledby="low-stock-heading">
        <header className="panel-heading"><h2 id="low-stock-heading">Low-stock inventory</h2></header>
        {lowStock.length ? <ul className="stock-list">{lowStock.map((product) => <li key={product.id}>
          <div><strong>{product.name}</strong><span>{product.sku}</span></div>
          <span className="badge pending">{product.stock} available</span>
        </li>)}</ul> : <p className="empty">No low-stock products.</p>}
      </section>
      <section className="panel" aria-labelledby="recent-activity-heading">
        <header className="panel-heading"><h2 id="recent-activity-heading">Recent activity</h2>
          <button className="button" onClick={openActivity}>View activity</button></header>
        <ActivityFeed entries={data.activity} limit={5} />
      </section>
    </div>
  </>
}

function App() {
  const [state, dispatch] = useReducer(reducer, { phase: 'loading' })
  const [attempt, retry] = useState(0)
  const [page, setPage] = useState<Page>('Overview')
  const [search, setSearch] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [orderControls, setOrderControls] = useState<OrderControls>(defaultOrderControls)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [notice, setNotice] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const ordersSearch = useRef<HTMLInputElement>(null)
  const inFlight = useRef(false)

  useEffect(() => {
    let active = true
    api.load().then(
      (data) => { if (active) dispatch({ type: 'loaded', data }) },
      (error: unknown) => { if (active) dispatch({ type: 'loadFailed', message: errorMessage(error) }) },
    )
    return () => { active = false }
  }, [attempt])

  useEffect(() => {
    if (editor) dialog.current?.showModal()
  }, [editor])

  const ready = state.phase === 'ready' ? state : null
  const saving = ready?.saving ?? false

  function closeEditor() {
    dialog.current?.close()
    setEditor(null)
    dispatch({ type: 'clearError' })
  }

  function navigate(next: Page, filter?: 'pending' | 'low-stock') {
    setPage(next)
    setSearch('')
    setNotice('')
    setLowStockOnly(filter === 'low-stock')
    if (filter === 'pending') setOrderControls({ ...defaultOrderControls, status: 'Pending' })
  }

  async function save(request: () => Promise<Snapshot>, message: string) {
    if (inFlight.current) return
    inFlight.current = true
    setNotice('')
    dispatch({ type: 'saving' })
    try {
      const data = await request()
      dispatch({ type: 'loaded', data })
      closeEditor()
      if (editor?.type === 'status') {
        const updated = data.orders.find(({ id }) => id === editor.order.id)
        if (updated && (!nextStatuses(updated.status).length || (orderControls.status && updated.status !== orderControls.status))) {
          ordersSearch.current?.focus()
        }
      }
      setNotice(message)
    } catch (error: unknown) {
      dispatch({ type: 'saveFailed', message: errorMessage(error) })
    } finally {
      inFlight.current = false
    }
  }

  const data = ready?.data
  const customerNames = new Map(data?.customers.map((customer) => [customer.id, customer.name]))
  const query = search.trim().toLowerCase()
  const customers = data?.customers.filter(({ name, email, company }) =>
    [name, email, company].some((value) => value.toLowerCase().includes(query))) ?? []
  const orders = visibleOrders(data?.orders ?? [], customerNames, orderControls)
  const products = data?.products.filter((product) => (!lowStockOnly || isLowStock(product)) &&
    [product.name, product.sku].some((value) => value.toLowerCase().includes(query))) ?? []
  const ordersFiltered = Boolean(orderControls.query.trim() || orderControls.status)
  const showReset = ordersFiltered && !orders.length
  const counts = { Customers: data?.customers.length, Orders: data?.orders.length, Products: data?.products.length, Activity: data?.activity.length }
  const canCreateOrder = Boolean(data?.customers.length && data.products.length)
  const title = editor?.type === 'customer' ? (editor.customer ? 'Edit customer' : 'Add customer')
    : editor?.type === 'order' ? 'Create order'
      : editor?.type === 'product' ? (editor.product ? 'Edit product' : 'Add product')
        : editor?.type === 'replenish' ? `Replenish ${editor.product.name}`
          : editor?.type === 'details' ? `Order ${editor.order.id}` : 'Update order status'

  return <div className="layout">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><Icon name="mark" /></span><div>Orderline<span>Operations workspace</span></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav aria-label="Workspace">
        {pages.map((name) => <button key={name} aria-current={page === name ? 'page' : undefined}
          onClick={() => navigate(name)}>
          <Icon name={name} />{name}
        </button>)}
      </nav>
      <div className="sidebar-foot"><span className="online-dot" /> Local workspace</div>
    </aside>

    <main>
      <header className="topbar"><span>Workspace</span><span aria-hidden="true">/</span><strong>{page}</strong></header>
      <div className="content">
        <header className="page-heading">
          <div><h1>{page}</h1><p>{descriptions[page]}</p></div>
          {page !== 'Overview' && page !== 'Activity' && <button className="button primary" disabled={!ready || (page === 'Orders' && !canCreateOrder)}
            onClick={() => setEditor({ type: page === 'Customers' ? 'customer' : page === 'Products' ? 'product' : 'order' })}>
            <Icon name="plus" />{page === 'Customers' ? 'Add customer' : page === 'Products' ? 'Add product' : 'Create order'}
          </button>}
        </header>

        {page !== 'Overview' && <div className="overview">
          {sections.map((name) => <div className="metric" key={name}>
            <span className="metric-icon"><Icon name={name} /></span>
            <div><span>{name === 'Activity' ? 'Activity events' : `Total ${name.toLowerCase()}`}</span><strong>{counts[name] ?? '—'}</strong></div>
          </div>)}
        </div>}

        {notice && <p className="notice" role="status">{notice}</p>}
        {page === 'Overview' && data ? <Overview data={data}
          openPending={() => navigate('Orders', 'pending')} openLowStock={() => navigate('Products', 'low-stock')}
          openActivity={() => navigate('Activity')} /> : <section className="panel" aria-labelledby="panel-title">
          <div className="panel-heading">
            <div>
              <h2 id="panel-title">{page === 'Overview' ? 'Workspace status' : page === 'Activity' ? 'Recent activity' : `All ${page.toLowerCase()}`}</h2>
              <p>{page === 'Customers' ? 'Your customer directory.' : page === 'Orders' ? 'Your order history and current statuses.'
                : page === 'Products' ? `Low stock means ${lowStockThreshold} or fewer available units.`
                  : page === 'Activity' ? 'Newest changes appear first.' : ''}</p>
            </div>
            {ready && (page === 'Customers' || page === 'Products') && <label className="search"><Icon name="search" />
              <input type="search" aria-label={`Search ${page.toLowerCase()}`} placeholder={`Search ${page.toLowerCase()}…`}
                value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>}
          </div>
          {ready && page === 'Products' && <label className="stock-filter">
            <input type="checkbox" checked={lowStockOnly} onChange={(event) => setLowStockOnly(event.target.checked)} />
            Low stock only
          </label>}
          {ready && page === 'Orders' && <div className="order-controls">
            <div className="field">
              <label htmlFor="order-search">Search orders</label>
              <div className="search"><Icon name="search" /><input id="order-search" ref={ordersSearch} type="search"
                placeholder="Order ID or customer name" value={orderControls.query}
                onChange={(event) => setOrderControls({ ...orderControls, query: event.target.value })} /></div>
            </div>
            <div className="field">
              <label htmlFor="order-filter">Filter by status</label>
              <select id="order-filter" value={orderControls.status} onChange={(event) => {
                const { value } = event.target
                if (value === '' || isStatus(value)) setOrderControls({ ...orderControls, status: value })
              }}>
                <option value="">All statuses</option>
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="order-sort">Sort orders</label>
              <select id="order-sort" value={orderControls.sort} onChange={(event) => {
                const { value } = event.target
                if (isOrderSort(value)) setOrderControls({ ...orderControls, sort: value })
              }}>
                {Object.entries(orderSortLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>}

          {state.phase === 'loading' && <p className="empty" role="status">Loading workspace…</p>}
          {state.phase === 'error' && <div className="empty"><p role="alert">{state.message}</p>
            <button className="button" onClick={() => { dispatch({ type: 'loading' }); retry(attempt + 1) }}>Try again</button></div>}

          {data && page === 'Customers' && <DataTable<Customer> label="Customers" rows={customers}
            empty={query ? 'No customers match your search.' : 'No customers yet. Add a customer to get started.'}
            columns={[
              { key: 'name', label: 'Customer name', render: (customer) => <div className="person">
                <span aria-hidden="true" className={`avatar tint-${customer.name.charCodeAt(0) % 4}`}>{customer.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
                <strong>{customer.name}</strong></div> },
              { key: 'company', label: 'Company', render: (customer) => customer.company },
              { key: 'email', label: 'Email address', render: (customer) => customer.email },
              { key: 'actions', label: 'Actions', render: (customer) => <button className="icon-button" aria-label={`Edit ${customer.name}`}
                onClick={() => setEditor({ type: 'customer', customer })}><Icon name="edit" /></button> },
            ]} />}
          {data && page === 'Products' && <DataTable<Product> label="Products" rows={products}
            empty={query || lowStockOnly ? 'No products match your filters.' : 'No products yet. Add a product to get started.'}
            columns={[
              { key: 'name', label: 'Product name', render: (product) => <strong>{product.name}</strong> },
              { key: 'sku', label: 'SKU', render: (product) => product.sku },
              { key: 'price', label: 'Selling price', render: (product) => money(product.unitPriceCents) },
              { key: 'stock', label: 'Available stock', render: (product) => <>{product.stock}
                {isLowStock(product) && <span className="badge pending stock-badge">{product.stock === 0 ? 'Out of stock' : 'Low stock'}</span>}</> },
              { key: 'actions', label: 'Actions', render: (product) => <div className="product-actions">
                <button className="icon-button" aria-label={`Edit ${product.name}`}
                  onClick={() => setEditor({ type: 'product', product })}><Icon name="edit" /></button>
                <button className="button" aria-label={`Replenish ${product.name}`}
                  onClick={() => setEditor({ type: 'replenish', product })}>Replenish</button>
              </div> },
            ]} />}
          {data && page === 'Orders' && !canCreateOrder && <p className="form-hint panel-hint">Add at least one customer and product to create an order.</p>}
          {data && page === 'Orders' && <DataTable<Order> label="Orders" rows={orders}
            empty={ordersFiltered ? 'No orders match your filters.' : 'No orders yet.'}
            columns={[
              { key: 'id', label: 'Order', render: (order) => <button className="order-id" aria-haspopup="dialog"
                onClick={() => setEditor({ type: 'details', order })}>{order.id}</button> },
              { key: 'customer', label: 'Customer', render: (order) => customerNames.get(order.customerId) },
              { key: 'date', label: 'Created', render: (order) => <time dateTime={order.createdAt}>{displayDate(order.createdAt)}</time> },
              { key: 'status', label: 'Status', render: (order) => <span className={`badge ${order.status.toLowerCase()}`}>{order.status}</span> },
              { key: 'total', label: 'Total', render: (order) => <strong>{money(orderTotal(order))}</strong> },
              { key: 'actions', label: 'Actions', render: (order) => nextStatuses(order.status).length > 0
                ? <button className="icon-button" aria-label={`Update status for ${order.id}`}
                  onClick={() => setEditor({ type: 'status', order })}><Icon name="edit" /></button> : '—' },
            ]} />}
          {data && page === 'Activity' && <ActivityFeed entries={data.activity} />}
          {data && page === 'Customers' && <div className="panel-foot">Showing {customers.length} of {counts.Customers} customers</div>}
          {data && page === 'Products' && <div className="panel-foot">Showing {products.length} of {counts.Products} products</div>}
          {data && page === 'Orders' && <div className="panel-foot order-results">
            <span role="status">{orders.length} of {counts.Orders} orders match</span>
            {showReset && <button className="button" onClick={() => {
              setOrderControls({ ...orderControls, query: '', status: '' })
              ordersSearch.current?.focus()
            }}>Reset filters</button>}
          </div>}
        </section>}
      </div>
    </main>

    {editor && data && <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={(event) => {
      event.preventDefault()
      if (!saving) closeEditor()
    }}>
      <header className="dialog-heading"><h2 id="dialog-title">{title}</h2>
        <button className="icon-button" aria-label="Close dialog" onClick={closeEditor} disabled={saving}><Icon name="close" /></button>
      </header>
      {ready?.error && <div className="field-error save-error" role="alert">
        <strong>Changes could not be saved.</strong>
        <p>{ready.error}</p>
        <p>Your entries are still here. You can try saving again.</p>
      </div>}
      {editor.type === 'customer' && <CustomerForm customer={editor.customer} saving={saving} onCancel={closeEditor}
        onSave={(input) => void save(() => api.saveCustomer(input, editor.customer?.id), editor.customer ? 'Customer updated.' : 'Customer added.')} />}
      {editor.type === 'product' && <ProductForm product={editor.product} products={data.products} saving={saving} onCancel={closeEditor}
        onSave={(input, stock) => void save(() => editor.product ? api.editProduct(editor.product.id, input) : api.addProduct(input, stock),
          editor.product ? 'Product updated.' : 'Product added.')} />}
      {editor.type === 'replenish' && <ReplenishForm product={editor.product} saving={saving} onCancel={closeEditor}
        onSave={(quantity) => void save(() => api.replenish(editor.product.id, quantity), 'Stock replenished.')} />}
      {editor.type === 'order' && <OrderForm customers={data.customers} products={data.products} saving={saving} onCancel={closeEditor}
        onSave={(input) => void save(() => api.createOrder(input), 'Order created.')} />}
      {editor.type === 'details' && <OrderDetails order={editor.order} customerName={customerNames.get(editor.order.customerId)} />}
      {editor.type === 'status' && <form onSubmit={(event) => {
        event.preventDefault()
        const status = new FormData(event.currentTarget).get('status')
        if (isStatus(status)) void save(() => api.updateStatus(editor.order.id, status), status === editor.order.status ? 'Order status unchanged.' : 'Order status updated.')
      }}>
        <div className="field"><label htmlFor="order-status">Status for {editor.order.id}</label>
          <select id="order-status" name="status" defaultValue={editor.order.status} disabled={saving} aria-describedby="status-hint">
            {[editor.order.status, ...nextStatuses(editor.order.status)].map((status) => <option key={status}>{status}</option>)}
          </select></div>
        <p className="form-hint" id="status-hint">{editor.order.items[0]?.productId === undefined
          ? 'This legacy order does not affect stock.'
          : editor.order.status === 'Pending' ? 'Moving to Processing commits stock. Cancelling a pending order leaves stock unchanged.'
            : 'Cancelling restores committed stock. Completing the order makes the deduction final.'}</p>
        <div className="form-actions">
          <button type="button" className="button" onClick={closeEditor} disabled={saving}>Cancel</button>
          <button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save status'}</button>
        </div>
      </form>}
    </dialog>}
  </div>
}

export default App


