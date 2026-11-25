import { challenges } from '../data/challenges.js';
import { practiceRequest } from '../api/http.js';
import { escape as e, download } from '../utils/format.js';
import { button, onActions } from '../components/ui.js';

const resources = import.meta.glob(
  ['../../../exercises/**/*.js', '../../../exercises/**/*.md'],
  { eager: true, query: '?raw', import: 'default' }
);
const exerciseButton = (label, path) =>
  button(label, 'download', path, 'small');
export function renderPractice(root) {
  // Render the exercise list from the shared challenge definitions.
  const challengeCards = challenges.map(
    ([id, title, fn, args, instruction, cases]) => {
      const required = ['J-B02', 'J-B05', 'J-B07'].includes(id);
      const signature = fn + '(' + args + ')';
      const examples = cases
        .map(
          ([input, result]) =>
            JSON.stringify(input) + ' → ' + JSON.stringify(result)
        )
        .join('\n');

      return `<details>
      <summary>${id} · ${e(title)} ${required ? '<span class="chip">Required</span>' : ''}</summary>
      <p>${e(instruction)}</p>
      <pre><code>${e(signature + '\n\n' + examples)}</code></pre>
      <div class="actions">
        ${exerciseButton('Download reference', 'day-12/' + id + '.js')}
      </div>
    </details>`;
    }
  );
  root.querySelector('[data-challenges]').outerHTML = challengeCards.join('');
  onActions(root, {
    download: (path) => {
      const source = resources['../../../exercises/' + path];
      if (source) download(path.split('/').at(-1), source, 'text/plain');
    }
  });
  const form = root.querySelector('#api-practice');
  const response = root.querySelector('[data-response]');
  const updateControls = () => {
    const method = form.elements.method.value;
    form.elements.id.disabled = method === 'POST';
    form.elements.title.disabled = ['GET', 'DELETE'].includes(method);
  };
  form.elements.method.addEventListener('change', updateControls);
  updateControls();
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const { method, id, title } = Object.fromEntries(new FormData(form));
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    response.textContent = 'Sending ' + method + ' request…';
    try {
      const result = await practiceRequest(method, id, title);
      response.textContent =
        'HTTP ' + result.status + '\n' + JSON.stringify(result.data, null, 2);
    } catch (error) {
      response.textContent = 'Request failed. ' + error.message + ' Try again.';
    } finally {
      submit.disabled = false;
    }
  });
}
