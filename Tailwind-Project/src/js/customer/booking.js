import { dateKey, lookup, shiftDate, state } from '../dashboard/data.js';
import { specialists, specialistsFor } from '../dashboard/catalog-data.js';
import { imageMarkup } from '../media/catalog-images.js';
import { availableSlots, placeBooking } from '../dashboard/commerce.js';
import { dateLabel, escape, money, timeLabel } from '../dashboard/ui.js';
import { emptyState, heading, selectField } from './components.js';

export function defaults(query) {
  const services = state.services.filter((service) => service.available);
  const requested = services.find((service) => service.id === query.get('service'));
  const service = requested ?? services[0];
  return { serviceId: service?.id ?? '', employee: specialistsFor(service)[0], date: shiftDate(dateKey(), 1), time: '', error: '' };
}

export function render({ account, options }) {
  const intro = heading('Your studio visit', 'Book an appointment.', 'Pick a treatment, specialist, and time. The studio will review your request.');
  const services = state.services.filter((service) => service.available);
  if (!services.length) return intro + emptyState('No treatments available', 'The studio has not opened treatments for booking yet.', 'Back to home', './index.html');
  const service = services.find((item) => item.id === options.serviceId);
  const employees = specialistsFor(service);
  const specialist = specialists.find((item) => item.name === options.employee);
  const slots = availableSlots(account, service, options.employee, options.date);
  const time = slots.includes(options.time) ? options.time : '';
  return intro + `<ol class="portal-steps" aria-label="Booking steps"><li>1. Treatment & specialist</li><li>2. Date & time</li><li>3. Review</li></ol>
  <form id="booking-form" class="portal-two-column" aria-describedby="booking-note">
    <section class="portal-panel">
      <h2>Visit details</h2>
      <div class="portal-form-grid mt-4">
        ${selectField('serviceId', 'Treatment', [['', 'Choose a treatment'], ...services.map((item) => [item.id, item.name])], options.serviceId, 'required')}
        ${selectField('employee', 'Specialist', employees.map((name) => [name, name]), options.employee, 'required')}
        <label class="portal-field"><span>Date</span><input type="date" name="date" value="${escape(options.date)}" min="${dateKey()}" required></label>
        ${selectField('time', 'Available time', [['', slots.length ? 'Choose a time' : 'No times available'], ...slots.map((value) => [value, timeLabel(value)])], time, 'required')}
      </div>
      <div class="portal-booking-preview mt-4">
        ${service ? `<figure>${imageMarkup(service, 'services', 'portal-card-image')}<figcaption>Treatment · ${escape(service.name)}</figcaption></figure>` : ''}
        ${specialist ? `<figure>${imageMarkup({ category: specialist.category }, 'services', 'portal-card-image')}<figcaption>${escape(specialist.specialty)}</figcaption></figure>` : ''}
      </div>
      <p class="portal-muted mt-3 text-sm" id="booking-note">${slots.length ? 'Times use your browser’s local time. Appointments start as pending.' : 'Try another date or specialist to find an available time.'}</p>
      <p class="portal-error" role="alert">${escape(options.error)}</p>
    </section>
    <section class="portal-panel portal-summary">
      <p class="portal-kicker">Booking summary</p>
      <h2>${escape(service?.name ?? 'Choose a treatment')}</h2>
      <dl class="portal-summary-list">
        <div><dt>Specialist</dt><dd>${escape(options.employee)}</dd></div>
        <div><dt>Date and time</dt><dd>${escape(options.date && Number.isFinite(Date.parse(options.date)) ? dateLabel(options.date) : 'Select a date')}${time ? ' · ' + timeLabel(time) : ''}</dd></div>
        <div><dt>Duration</dt><dd>${service ? service.duration + ' min' : '—'}</dd></div>
        <div><dt>Total</dt><dd>${service ? money(service.price) : '—'}</dd></div>
      </dl>
      <button class="portal-button w-full" type="submit"${time && service ? '' : ' disabled'}>Confirm booking request</button>
    </section>
  </form>`;
}

export function change(input, context) {
  if (!['serviceId', 'employee', 'date', 'time'].includes(input.name)) return;
  context.options[input.name] = input.value;
  if (input.name === 'serviceId') {
    const employees = specialistsFor(lookup('services', input.value));
    if (!employees.includes(context.options.employee)) context.options.employee = employees[0];
  }
  if (input.name !== 'time') context.options.time = '';
  context.options.error = '';
  context.refresh();
}

export async function submit(form, context) {
  const request = Object.fromEntries(new FormData(form));
  const shownPrice = lookup('services', request.serviceId)?.price;
  const result = await context.write((account) => {
    if (lookup('services', request.serviceId)?.price !== shownPrice) return { error: 'The treatment price changed. Review the booking summary and try again.' };
    return placeBooking(account, request);
  });
  if (result.booking) {
    location.assign('./appointments.html?requested=' + encodeURIComponent(result.booking.id));
    return;
  }
  context.options.error = result.error;
  context.options.time = '';
  context.refresh();
  context.notice(result.error);
}
