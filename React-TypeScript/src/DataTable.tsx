import type { ReactNode } from 'react'

export interface Column<T> {
  key: string
  label: string
  render: (row: T) => ReactNode
}

export function DataTable<T extends { id: string }>({ label, rows, columns, empty }: {
  label: string; rows: T[]; columns: Column<T>[]; empty: string
}) {
  if (!rows.length) return <p className="empty">{empty}</p>
  return <div className="table-scroll" tabIndex={0} role="region" aria-label={`${label} table`}>
    <table aria-label={label}>
      <thead><tr>{columns.map(({ key, label }) => <th key={key} scope="col">{label}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id}>
        {columns.map(({ key, render }) => <td key={key}>{render(row)}</td>)}
      </tr>)}</tbody>
    </table>
  </div>
}
