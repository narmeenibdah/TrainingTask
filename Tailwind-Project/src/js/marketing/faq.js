const faqList = document.querySelector('#faq-list');
faqList.addEventListener('click', (event) => {
  const button = event.target.closest('.faq-toggle');
  if (!button) return;

  const wasOpen = button.getAttribute('aria-expanded') === 'true';
  const openButton = faqList.querySelector('[aria-expanded="true"]');
  if (openButton) setFaq(openButton, false);
  if (!wasOpen) setFaq(button, true);
});

function setFaq(button, open) {
  button.setAttribute('aria-expanded', String(open));
  document.getElementById(button.getAttribute('aria-controls')).inert = !open;
}
