import { isAccountStorageEvent, readSession } from '../account/data.js';

const guestLinks = document.querySelectorAll('[data-guest-nav]');
const accountLink = document.querySelector('#homepage-account');

function renderAccountLink() {
  const session = readSession();
  for (const link of guestLinks) link.hidden = Boolean(session);
  accountLink.hidden = !session;
  if (!session) return;
  const admin = session.access === 'admin';
  accountLink.href = admin ? './pages/overview.html' : './pages/customer/index.html';
  accountLink.textContent = admin ? 'Dashboard' : 'My Account';
}

renderAccountLink();
window.addEventListener('pageshow', renderAccountLink);
window.addEventListener('storage', (event) => {
  if (isAccountStorageEvent(event.key)) renderAccountLink();
});
