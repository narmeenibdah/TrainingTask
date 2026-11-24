import { state, memberships, visitHistory } from '../data.js';
import { escape, dateLabel, person, badge, select, search, chips, table, pagination, stats } from '../ui.js';
import { all, sortName, matches, edit, view, remove, group, card } from '../collection-tools.js';

export const defaults = () => ({ search: '', membership: '', sort: 'name', page: 1 });

export const controls = (options) => group(search('Search customers', options.search) + select('membership', 'Membership', all('All tiers', memberships), options.membership)
    + select('sort', 'Sort by', [['name', 'Name A–Z'], ['name-desc', 'Name Z–A'], ['newest', 'Newest first'], ['visits', 'Most visits']], options.sort));

export function render(options) {
  const visitCounts = new Map(state.customers.map((customer) => [customer.id, visitHistory(customer.id).length]));
  const sort = {
    name: sortName, 'name-desc': (a, b) => sortName(b, a),
    newest: (a, b) => b.joined.localeCompare(a.joined) || sortName(a, b),
    visits: (a, b) => visitCounts.get(b.id) - visitCounts.get(a.id) || sortName(a, b),
  };
  const filtered = state.customers.filter((item) => (!options.membership || item.membership === options.membership)
    && matches(options.search, item.name, item.email, item.phone)).sort(sort[options.sort] ?? sortName);
  const { records, controls } = pagination(filtered, options.page);
  return stats([
    ['Total customers', state.customers.length, 'customers'],
    ['VIP customers', state.customers.filter((customer) => customer.membership === 'VIP').length, 'services'],
    ['Returning customers', [...visitCounts.values()].filter((count) => count > 1).length, 'appointments'],
  ]) + card(table(['Customer', 'Phone', 'Membership', 'Completed visits', 'Joined', 'Actions'], records.map((item) => [
    person(item.name, item.email), escape(item.phone) || '—', badge(item.membership), visitCounts.get(item.id), dateLabel(item.joined),
    chips(view(item.id), edit(item.id), remove(item.id)),
  ]), 'Customers') + controls);
}
