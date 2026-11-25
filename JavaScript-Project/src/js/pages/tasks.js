import { read, update } from '../storage/store.js';
import { activity, deleteRecord } from '../core/operations.js';
import { uid, matches } from '../utils/format.js';
import {
  button,
  select,
  option,
  field,
  showDialog,
  confirm,
  empty,
  notify,
  onActions
} from '../components/ui.js';

export function renderTasks(root) {
  const form = root.querySelector('#task-form');
  const filtering = root.querySelector('#task-filters');
  const list = root.querySelector('.task-list');
  filtering.elements.status.value =
    sessionStorage.getItem('stockflow.taskFilter') ?? '';
  const node = (tag, text, classes = []) => {
    const el = document.createElement(tag);
    el.textContent = text;
    el.classList.add(...classes);
    return el;
  };
  function render() {
    const tasks = read().tasks;
    const { status, query } = Object.fromEntries(new FormData(filtering));
    const visible = tasks.filter(
      ({ name, completed }) =>
        matches(name, query) && (!status || completed === (status === 'done'))
    );
    list.replaceChildren();
    if (!visible.length) list.innerHTML = empty('No tasks match this view.');
    const rows = visible.map(({ id, name, completed, priority }) => {
      const article = node('article', '', ['task']);
      article.classList.toggle('completed', completed);
      const label = node('label', '', ['check-label']);
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = completed;
      checkbox.dataset.task = id;
      const title = node('span', name);
      label.append(checkbox, title);
      const badge = node('span', priority, [
        'badge',
        priority === 'High' ? 'bad' : priority === 'Medium' ? 'warn' : 'neutral'
      ]);
      const actions = node('div', '', ['row-actions']);
      ['Edit', 'Delete'].forEach((action) => {
        const btn = node('button', action, ['button', 'small']);
        btn.type = 'button';
        btn.dataset.action = action.toLowerCase();
        btn.dataset.id = id;
        actions.append(btn);
      });
      article.append(label, badge, actions);
      return article;
    });
    list.append(...rows);
    const completed = tasks.reduce(
      (count, task) => count + Number(task.completed),
      0
    );
    const allDone = tasks.length > 0 && tasks.every((task) => task.completed);
    root.querySelector('.task-summary').textContent = allDone
      ? 'All ' + tasks.length + ' tasks completed.'
      : completed + ' of ' + tasks.length + ' tasks completed.';
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const { name, priority } = Object.fromEntries(new FormData(form));
    const error = form.querySelector('.form-error');
    error.textContent = '';
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      if (!name.trim()) throw new Error('Enter a task name.');
      await update((state) => {
        if (
          state.tasks.some(
            (task) =>
              !task.completed &&
              task.name.toLowerCase() === name.trim().toLowerCase()
          )
        )
          throw new Error('An open task already has this name.');
        state.tasks = [
          { id: uid(), name: name.trim(), priority, completed: false },
          ...state.tasks
        ];
        activity(state, `Created task: ${name.trim()}`);
      });
      form.reset();
      form.elements.name.focus();
      render();
      notify('Task added.');
    } catch (err) {
      error.textContent = err.message;
    } finally {
      submit.disabled = false;
    }
  });
  filtering.addEventListener('submit', (event) => event.preventDefault());
  filtering.addEventListener('input', () => {
    sessionStorage.setItem(
      'stockflow.taskFilter',
      filtering.elements.status.value
    );
    render();
  });
  list.addEventListener('change', async (event) => {
    const el = event.target.closest('[data-task]');
    if (!el) return;
    const checked = el.checked;
    try {
      await update((state) => {
        const task = state.tasks.find((item) => item.id === el.dataset.task);
        if (!task) throw new Error('This task was removed.');
        task.completed = checked;
        activity(
          state,
          (checked ? 'Completed task: ' : 'Reopened task: ') + task.name
        );
      });
    } catch (error) {
      notify(error.message, true);
    }
    render();
    [...list.querySelectorAll('[data-task]')]
      .find((input) => input.dataset.task === el.dataset.task)
      ?.focus();
  });
  onActions(root, {
    edit: (id) => {
      const task = read().tasks.find((item) => item.id === id);
      if (!task) return;
      const modal = showDialog(
        'Edit task',
        field(
          'name',
          'Task name',
          task.name,
          'text',
          'required maxlength="140"'
        ) +
          select(
            'priority',
            'Priority',
            ['Low', 'Medium', 'High'].map((x) => option(x))
          ),
        async (values) => {
          const name = values.get('name').trim();
          if (!name) throw new Error('Enter a task name.');
          await update((state) => {
            const current = state.tasks.find((item) => item.id === id);
            if (!current) throw new Error('This task was removed.');
            current.name = name;
            current.priority = values.get('priority');
            activity(state, 'Updated task: ' + name);
          });
          render();
          notify('Task updated.');
        }
      );
      modal.querySelector('[name=priority]').value = task.priority;
    },
    delete: (id) =>
      confirm(
        'Delete task?',
        'The task will be removed from your list.',
        async () => {
          await update((state) => deleteRecord(state, 'tasks', id));
          render();
          notify('Task deleted.');
        }
      )
  });
  render();
}
