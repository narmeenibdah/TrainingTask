const notice = document.querySelector('#site-notice');
const noticeTitle = document.querySelector('#notice-title');
const noticeMessage = document.querySelector('#notice-message');
const noticeCredits = document.querySelector('#notice-credits');
const notices = {
  social: ['Social channels are coming', 'Official GlowSpace profiles will be linked here once they are available.'],
  credits: ['Photography credits', ''],
};

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-notice]');
  if (!trigger) return;
  const [title, message] = notices[trigger.dataset.notice];
  noticeTitle.textContent = title;
  noticeMessage.textContent = message;
  noticeMessage.hidden = !message;
  noticeCredits.hidden = trigger.dataset.notice !== 'credits';
  notice.showModal();
});

const newsletter = document.querySelector('#newsletter');
newsletter.addEventListener('submit', (event) => {
  event.preventDefault();
  newsletter.reset();
  document.querySelector('#newsletter-status').textContent =
    'Signup is coming at launch. Your email was not submitted.';
});
