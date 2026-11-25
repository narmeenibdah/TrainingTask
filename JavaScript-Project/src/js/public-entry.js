import '../css/stockflow.css';
import { renderAuth } from './pages/public.js';
import { startPublicPage } from './public-startup.js';

startPublicPage((root, session) => renderAuth(root, document.body.dataset.page, session));
