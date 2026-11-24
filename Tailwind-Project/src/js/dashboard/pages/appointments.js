import { state, appointmentStatuses, dateKey, fromDate, shiftDate, customerName, serviceName } from '../data.js';
import { escape, dateLabel, button, select, search, chips, empty, appointmentTable, panel } from '../ui.js';
import { all, matches, group, card } from '../collection-tools.js';

const sortedAppointments = (items) => items.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

function dateRange(options) {
  const date = fromDate(options.date);
  if (options.period === 'day') return [options.date, options.date];
  if (options.period === 'week') {
    const start = shiftDate(options.date, -(date.getDay() + 6) % 7);
    return [start, shiftDate(start, 6)];
  }
  return [
    dateKey(new Date(date.getFullYear(), date.getMonth(), 1)),
    dateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0)),
  ];
}

export function moveCalendar(options, direction) {
  if (options.period === 'month') {
    const date = fromDate(options.date);
    options.date = dateKey(new Date(date.getFullYear(), date.getMonth() + direction, 1));
  } else {
    options.date = shiftDate(options.date, direction * (options.period === 'week' ? 7 : 1));
  }
  options.selected = '';
}

const ranges = [['day', 'Day'], ['week', 'Week'], ['month', 'Month']];

export const defaults = () => ({ search: '', status: '', view: 'calendar', period: 'week', date: dateKey(), selected: '' });

export const controls = (options) => group(search('Search appointments', options.search) + select('status', 'Status', all('All statuses', appointmentStatuses), options.status)
    + select('period', 'Calendar period', ranges, options.period) + chips(
      button('Calendar', 'view-mode', { id: 'calendar', glyph: 'appointments', pressed: options.view === 'calendar' }),
      button('List', 'view-mode', { id: 'list', glyph: 'list', pressed: options.view === 'list' }),
    ));

export function render(options) {
  const [start, end] = dateRange(options);
  const description = options.period === 'month'
    ? new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(fromDate(start))
    : dateLabel(start) + (start === end ? '' : ' – ' + dateLabel(end));
  const filtered = sortedAppointments(state.appointments.filter((item) =>
    (!options.status || item.status === options.status) && matches(options.search, customerName(item), serviceName(item), item.employee, item.status)));
  const items = filtered.filter((item) => item.date >= start && item.date <= end);
  const requests = filtered.filter((item) => item.status === 'Pending' && item.customerId.startsWith('portal-'));
  const requestQueue = requests.length ? panel('Customer booking requests', appointmentTable(requests)) : '';
  const calendarHeader = `<div class="dash-panel-head flex-wrap">
    <h2>${escape(description)}</h2>
    ${chips(button('', 'calendar-prev', { glyph: 'back', title: 'Previous ' + options.period }), button('Today', 'calendar-today'), button('', 'calendar-next', { glyph: 'chevron', title: 'Next ' + options.period }))}
  </div>`;
  if (options.view === 'list' || options.period === 'day') return requestQueue + card(calendarHeader + appointmentTable(items));

  const first = shiftDate(start, -((fromDate(start).getDay() + 6) % 7));
  const selected = options.selected >= start && options.selected <= end ? options.selected : options.date;
  const days = [];
  for (let day = first; day <= end || days.length % 7 !== 0; day = shiftDate(day, 1)) {
    const count = items.filter((item) => item.date === day).length;
    const outside = day < start || day > end;
    days.push(`<button type="button" class="dash-calendar-day" data-action="calendar-day" data-id="${day}" aria-pressed="${day === selected}" aria-label="${escape(dateLabel(day))}, ${count} appointments"${outside ? ' disabled' : ''}>
      <span>${fromDate(day).getDate()}</span>${count ? `<small>${count}<span class="hidden xl:inline"> booked</span></small>` : ''}
    </button>`);
  }
  const selectedItems = items.filter((item) => item.date === selected);
  return requestQueue + card(calendarHeader + `<div class="dash-calendar" aria-label="Appointment calendar">
    ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => `<span class="dash-calendar-label">${day}</span>`).join('')}
    ${days.join('')}
  </div><div class="dash-panel-head mt-5"><h2>${dateLabel(selected)}</h2>${button('Add appointment', 'add-on-date', { id: selected, glyph: 'plus' })}</div>
  ${selectedItems.length ? appointmentTable(selectedItems) : empty('No appointments on this day.')}`);
}
