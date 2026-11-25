import { renderBrand } from './components/brand.js';
import { bindTheme } from './components/theme.js';
import { notify } from './components/ui.js';
import { currentSession } from './core/auth.js';

// Public pages share the same theme and session startup.
export function startPublicPage(render) {
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload();
  });
  window.addEventListener('stockflow:recovery', () => {
    notify(
      'The saved data was unreadable. A recovery copy was kept before loading the demo.',
      true
    );
  });

  try {
    const app = document.querySelector('#app');
    render(app, currentSession());
    renderBrand(app);
    bindTheme();
  } catch (error) {
    notify(
      'StockFlow could not start. Check browser storage, then reload.',
      true
    );
    console.error(error);
  }
}


