import { lookup } from './data.js';
import { names, recordLabel, fields, saveRecord, recordDetails } from './records.js';
import { changeOrderStatus } from './commerce.js';
import { bindImageEditor, imageEditor, saveWithImage } from '../media/image-editor.js';
import { sync } from './data.js';

export function editRecord(page, openDialog, record, date, trigger, onSave) {
  const markup = fields(page, record, date);
  if (!markup) {
    openDialog('Add appointment', '<p>Add a customer and at least one available service before booking an appointment.</p><div class="mt-3 flex gap-3"><a class="dash-text-link" href="./customers.html?new=1">Add customer</a><a class="dash-text-link" href="./services.html?new=1">Add service</a></div>', { focus: trigger });
    return;
  }
  const label = names[page];
  const media = ['products', 'services'].includes(page);
  openDialog((record ? 'Edit ' : 'Add ') + label, '<div class="dash-form-grid">' + markup + (media ? imageEditor(record, page) : '') + '</div>', {
    focus: trigger,
    label: record ? 'Save changes' : 'Add ' + label,
    setup: media ? (form) => bindImageEditor(form, record, page) : undefined,
    async submit(form) {
      const current = record ? lookup(page, record.id) : null;
      if (record && !current) return { error: 'This record was removed in another tab.' };
      const result = await saveWithImage(form, current?.image, (image) => saveRecord(page, current, form, image));
      if (result.error) sync();
      if (!result.error) onSave(result.record);
      return result;
    },
  });
}

export function viewRecord(page, openDialog, record, trigger) {
  if (!record) return;
  const order = page === 'orders';
  openDialog(recordLabel(page, record), recordDetails(page, record), {
    wide: page === 'customers' || order,
    focus: trigger,
    label: 'Update status',
    submit: order ? (form) => {
      const next = new FormData(form).get('status');
      const current = lookup(page, record.id);
      if (!current) return { error: 'This order is no longer available.' };
      return changeOrderStatus(current, next);
    } : undefined,
  });
}
