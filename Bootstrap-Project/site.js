// Shared browser interactions. No messages, credentials, or records are transmitted.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-filter-group]').forEach(group => {
    let category = 'All';
    const search = group.querySelector('[data-search]');
    const items = [...group.querySelectorAll('[data-filter-item]')];
    const update = () => {
      const term = search.value.trim().toLowerCase();
      let count = 0;
      items.forEach(item => {
        const visible = (category === 'All' || item.dataset.category === category) && item.textContent.toLowerCase().includes(term);
        item.hidden = !visible;
        if (visible) count++;
      });
      group.querySelector('[data-result-count]').textContent = `${count} of ${items.length} results`;
      group.querySelector('[data-empty]').classList.toggle('d-none', count > 0);
    };
    group.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
      category = button.dataset.filter;
      group.querySelectorAll('[data-filter]').forEach(other => {
        const active = other === button;
        other.setAttribute('aria-pressed', String(active));
        other.classList.toggle('btn-primary', active);
        other.classList.toggle('btn-outline-primary', !active);
      });
      update();
    }));
    search.addEventListener('input', update);
    // Optional clear control; preserve the active category when clearing a query.
    group.querySelector('[data-clear-search]')?.addEventListener('click', () => {
      search.value = '';
      update();
      search.focus();
    });
    update();
  });

  // Detail content is authored locally; textContent prevents HTML interpolation.
  document.getElementById('detailModal')?.addEventListener('show.bs.modal', event => {
    const trigger = event.relatedTarget;
    const kind = trigger?.dataset.detailKind;
    const item = window.techPointContent?.[kind]?.[Number(trigger?.dataset.detailIndex)];
    if (!item) return;
    document.getElementById('detailTitle').textContent = item[0];
    const body = document.getElementById('detailBody');
    body.replaceChildren();
    const append = (tag, text, className) => {
      const element = document.createElement(tag);
      element.textContent = text;
      if (className) element.className = className;
      body.append(element);
      return element;
    };
    append('p', kind === 'blog' ? `${item[1]} · Tech Point journal · 3 min read` : `${item[1]} · Demonstration concept`, 'eyebrow');
    if (kind === 'blog') {
      append('p', item[2], 'lead');
      item.slice(3).forEach(paragraph => append('p', paragraph));
      append('p', 'Try it: apply one of these ideas to a page in your own project, then review it on a narrow screen.', 'notice');
    } else {
      append('p', kind === 'products' ? item[3] : item[5], 'lead');
      if (kind === 'projects') append('p', `Fictional client: ${item[3]} · Status: ${item[4]}`);
      append('h3', kind === 'products' ? 'Concept features' : 'Scope & approach', 'h5');
      const list = append('ul', '');
      (kind === 'products' ? item[4] : item[6]).split('|').forEach(feature => {
        const li = document.createElement('li'); li.textContent = feature; list.append(li);
      });
      append('h3', 'Implementation notes', 'h5');
      append('p', 'The interface uses responsive Bootstrap components, semantic HTML, and shared Tech Point styling. A production version would need separate integration, security, and delivery work.');
      append('p', 'Illustrative prototype only. No live transactions, bookings, or customer data are connected.', 'notice');
    }
  });

  // Keep validation feedback accurate as people edit their inputs.
  ['pageContactForm', 'loginForm', 'contactForm'].forEach(id => {
    const form = document.getElementById(id);
    if (!form || form.hasAttribute('data-contact-demo')) return;
    const success = document.getElementById({pageContactForm:'pageContactSuccess',loginForm:'loginMessage',contactForm:'contactSuccess'}[id]);
    const feedback = form.querySelector('[data-form-feedback]');
    form.addEventListener('submit', event => {
      event.preventDefault();
      form.querySelectorAll('input:not([type=password]), textarea').forEach(input => {
        if (input.required) input.value = input.value.trim();
      });
      form.classList.add('was-validated');
      const valid = form.checkValidity();
      success.classList.toggle('d-none', !valid);
      if (feedback) feedback.textContent = valid ? '' : 'Please correct the highlighted fields. Nothing has been sent.';
      if (!valid) form.querySelector(':invalid')?.focus();
    });
    form.addEventListener('input', () => {
      success.classList.add('d-none');
      if (feedback) feedback.textContent = '';
    });
    document.getElementById('contactModal')?.addEventListener('hidden.bs.modal', () => {
      if (id !== 'contactForm') return;
      form.reset(); form.classList.remove('was-validated'); success.classList.add('d-none');
      if (feedback) feedback.textContent = '';
    });
  });
  const planSelect = document.getElementById('enquiryPlan');
  const plan = new URLSearchParams(window.location.search).get('plan');
  const requestedPlan = { Basic: 'Starter', Standard: 'Professional', Premium: 'Enterprise' }[plan] || plan;
  if (planSelect && ['Starter', 'Professional', 'Enterprise'].includes(requestedPlan)) planSelect.value = requestedPlan;
  document.getElementById('passwordToggle')?.addEventListener('click', event => {
    const password = document.getElementById('password');
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    event.currentTarget.textContent = show ? 'Hide password' : 'Show password';
    event.currentTarget.setAttribute('aria-pressed', String(show));
  });

  // Preserve existing dashboard actions as explicitly labeled demo information.
  document.getElementById('projectActionModal')?.addEventListener('show.bs.modal', event => {
    const button = event.relatedTarget;
    const action = button?.dataset.action || 'View';
    const project = button?.dataset.project || 'Project';
    document.getElementById('projectActionTitle').textContent = `${action} — ${project}`;
    document.getElementById('projectActionText').textContent = action === 'Edit'
      ? `Demo editing information for ${project}: a production editor would update scope, status, and milestones through a secured API. This preview does not change records.`
      : `${project} is a fictional project demonstrating the planning, design, and delivery workflow. Its client and status are shown in the table. No production system is connected.`;
  });
});

// Blog-only reading and newsletter demo; no network requests or persistent storage.
document.addEventListener('DOMContentLoaded', () => {
  const reader = document.getElementById('blogReader');
  if (reader) {
    const title = document.getElementById('blogReaderTitle');
    const body = document.getElementById('blogReaderBody');
    reader.addEventListener('show.bs.modal', event => {
      const template = document.getElementById(`article-${event.relatedTarget?.dataset.article}`);
      if (!(template instanceof HTMLTemplateElement)) {
        title.textContent = 'Article unavailable';
        body.textContent = 'Close this dialog and choose an article from the journal.';
        return;
      }
      const content = template.content.cloneNode(true);
      const heading = content.querySelector('[data-article-title]');
      title.textContent = heading.textContent;
      heading.remove();
      body.replaceChildren(content);
      body.scrollTop = 0;
    });
  }

  const form = document.getElementById('blogNewsletter');
  if (!form) return;
  const email = document.getElementById('blogNewsletterEmail');
  const status = document.getElementById('blogNewsletterStatus');
  form.addEventListener('submit', event => {
    event.preventDefault();
    email.value = email.value.trim();
    form.classList.add('was-validated');
    const valid = email.checkValidity();
    email.setAttribute('aria-invalid', String(!valid));
    status.dataset.state = valid ? 'valid' : 'invalid';
    status.textContent = valid
      ? 'Email format validated locally. Nothing was sent or saved, and no subscription was created.'
      : 'Please enter a valid email address. Nothing was sent or saved.';
    if (!valid) email.focus();
  });
  email.addEventListener('input', () => {
    form.classList.remove('was-validated');
    email.removeAttribute('aria-invalid');
    status.textContent = '';
    delete status.dataset.state;
  });
});

// Help Center: isolate FAQ behavior from filters used by product and article collections.
document.addEventListener('DOMContentLoaded', () => {
  const search = document.getElementById('helpSearch');
  if (!search) return;
  const questions = [...document.querySelectorAll('[data-help-question]')];
  const groups = [...document.querySelectorAll('[data-help-group]')];
  const controls = [...document.querySelectorAll('[data-help-category]')];
  const count = document.getElementById('helpResultCount');
  const empty = document.getElementById('helpEmpty');
  let category = 'all';
  const update = () => {
    const term = search.value.trim().toLowerCase();
    let matches = 0;
    questions.forEach(question => {
      const visible = (category === 'all' || question.dataset.category === category)
        && question.textContent.toLowerCase().includes(term);
      question.hidden = !visible;
      if (visible) matches++;
    });
    groups.forEach(group => {
      group.hidden = !questions.some(question => !question.hidden && question.dataset.category === group.dataset.helpGroup);
    });
    controls.forEach(control => control.setAttribute('aria-pressed', String(control.dataset.helpCategory === category)));
    const selected = controls.find(control => control.dataset.helpCategory === category);
    const label = selected.querySelector('strong')?.textContent || selected.textContent.trim();
    count.textContent = `${matches} of ${questions.length} questions · ${label}${term ? ' · Search applied' : ''}`;
    empty.hidden = matches > 0;
  };
  search.addEventListener('input', update);
  controls.forEach(control => control.addEventListener('click', () => {
    category = control.dataset.helpCategory;
    update();
  }));
  document.getElementById('helpClear').addEventListener('click', () => {
    search.value = '';
    update();
    search.focus();
  });
  document.getElementById('helpReset').addEventListener('click', () => {
    search.value = '';
    category = 'all';
    update();
    search.focus();
  });
  document.querySelectorAll('[data-help-popular]').forEach(link => link.addEventListener('click', event => {
    const question = document.getElementById(link.dataset.helpPopular);
    if (!question) return;
    event.preventDefault();
    search.value = '';
    category = question.dataset.category;
    update();
    const panel = question.querySelector('.accordion-collapse');
    const button = question.querySelector('.accordion-button');
    if (window.bootstrap?.Collapse) {
      window.bootstrap.Collapse.getOrCreateInstance(panel, { toggle: false }).show();
    } else {
      // Keep the answer readable when the CDN bundle is unavailable.
      panel.classList.add('show');
      button.classList.remove('collapsed');
      button.setAttribute('aria-expanded', 'true');
    }
    button.focus({ preventScroll: true });
    question.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }));
  update();
});

// Contact-page validation demo: prevent every submit, validate locally, never transmit or persist.
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('pageContactForm');
  if (!form?.hasAttribute('data-contact-demo')) return;
  const success = document.getElementById('pageContactSuccess');
  const feedback = document.getElementById('contactValidationStatus');
  const submit = document.getElementById('contactValidate');
  const fields = [...form.querySelectorAll('input, select, textarea')];
  const textRules = [
    { id: 'fullName', min: 2, max: 100 },
    { id: 'contactEmailPage', min: 1, max: 254 },
    { id: 'contactPhone', min: 0, max: 40 },
    { id: 'contactSubject', min: 3, max: 160 },
    { id: 'contactText', min: 10, max: 4000 }
  ];
  const validateText = () => {
    textRules.forEach(rule => {
      const field = document.getElementById(rule.id);
      const length = Array.from(field.value.trim()).length;
      field.setCustomValidity(length < rule.min
        ? `Enter at least ${rule.min} characters, excluding surrounding spaces.`
        : length > rule.max ? `Use no more than ${rule.max} characters.` : '');
    });
  };
  const clearFeedback = () => {
    success.classList.add('d-none');
    feedback.textContent = '';
  };
  form.addEventListener('submit', event => {
    event.preventDefault();
    clearFeedback();
    validateText();
    form.classList.add('was-validated');
    const valid = form.checkValidity();
    fields.forEach(field => field.setAttribute('aria-invalid', String(!field.checkValidity())));
    if (valid) {
      success.classList.remove('d-none');
    } else {
      feedback.textContent = 'Please correct the highlighted fields and confirm the demonstration agreement. No message was sent.';
      fields.find(field => !field.checkValidity())?.focus();
    }
  });
  const onEdit = () => {
    clearFeedback();
    if (form.classList.contains('was-validated')) {
      validateText();
      fields.forEach(field => field.setAttribute('aria-invalid', String(!field.checkValidity())));
    }
  };
  form.addEventListener('input', onEdit);
  form.addEventListener('change', onEdit);
  form.addEventListener('reset', () => {
    clearFeedback();
    form.classList.remove('was-validated');
    fields.forEach(field => {
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    });
  });
  // Keep the submit button disabled unless this handler was attached successfully.
  submit.disabled = false;
});
