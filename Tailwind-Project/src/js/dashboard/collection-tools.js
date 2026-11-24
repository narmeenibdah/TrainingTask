import { button } from './ui.js';

export const all = (label, options) => [['', label], ...options];
export const sortName = (a, b) => a.name.localeCompare(b.name);
export const matches = (query, ...values) => values.join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
export const edit = (id) => button('Edit', 'edit', { id });
export const view = (id) => button('View details', 'view', { id });
export const remove = (id) => button('Delete', 'delete', { id, variant: 'dash-delete' });
export const group = (content) => '<div class="dash-toolbar">' + content + '</div>';
export const card = (content) => '<div class="dash-panel min-w-0">' + content + '</div>';
