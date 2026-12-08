const tabList = document.querySelector('#tabs');
const finishTabs = Array.from(tabList.children);
tabList.setAttribute('role', 'tablist');
tabList.setAttribute('aria-orientation', 'vertical');

function showFinish(index) {
  finishTabs.forEach((tab, position) => {
    const active = position === index;
    const panel = document.querySelector(tab.hash);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panel.setAttribute('role', 'tabpanel');
    panel.tabIndex = 0;
    panel.hidden = !active;
  });
}

finishTabs.forEach((tab, index) => {
  tab.addEventListener('click', event => {
    event.preventDefault();
    showFinish(index);
  });
  tab.addEventListener('keydown', event => {
    const count = finishTabs.length;
    const keys = {ArrowDown:(index+1)%count, ArrowUp:(index+count-1)%count, Home:0, End:count-1, ' ':index};
    if (!(event.key in keys)) return;
    event.preventDefault();
    showFinish(keys[event.key]);
    finishTabs[keys[event.key]].focus();
  });
});
showFinish(Math.max(0, finishTabs.findIndex(tab => tab.hash === location.hash)));

const form = document.querySelector('form');
const confirmation = document.querySelector('#confirmation');
const fields = form.elements;
const labels = {home: 'Request home care', rental: 'Request turnover', visit: 'Request walkthrough'};
function updateEstimate() {
  const rooms = [fields.beds, fields.baths, fields.size];
  const amount = (72 + 13 * fields.beds.valueAsNumber + 21 * fields.baths.valueAsNumber
    + Math.max(0, fields.size.valueAsNumber - 1000) * 0.04) * Number(fields.frequency.value)
    + (fields.oven.checked ? 35 : 0) + (fields.fridge.checked ? 25 : 0);
  const output = document.querySelector('#estimate');
  const range = rooms.every(input => input.validity.valid)
    ? '$' + Math.floor(amount * .9 / 5) * 5 + '–$' + Math.ceil(amount * 1.12 / 5) * 5 + ' per visit'
    : 'Enter your home details for an estimate.';
  if (output.textContent === range) return;
  const previous = output.textContent;
  output.textContent = range;
  output.dataset.previous = previous;
  output.classList.remove('changing');
  void output.offsetWidth;
  output.classList.add('changing');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) output.animate([{opacity:.45},{opacity:1}], {duration:240});
}
function choosePath(path) {
  fields.interest.value = path;
  for (const group of form.querySelectorAll('[data-fields]')) {
    group.hidden = group.disabled = group.dataset.fields !== path;
  }
  form.hidden = false;
  confirmation.hidden = true;
  document.querySelector('#estimate-summary').hidden = path !== 'home';
  for (const button of form.querySelectorAll('[data-mode]')) button.setAttribute('aria-pressed', String(button.dataset.mode === path));
  document.querySelector('#request').textContent = labels[path];
  setStep(1);
  updateEstimate();
}
document.querySelectorAll('[data-path]').forEach(link => link.addEventListener('click', () => choosePath(link.dataset.path)));
form.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => choosePath(button.dataset.mode)));
form.addEventListener('input', () => {
  fields.arrival.setCustomValidity('');
  updateEstimate();
});
const scopeStep = document.querySelector('#scope-step');
const contactStep = document.querySelector('#contact-step');
const stepLabel = document.querySelector('#step-label');
function setStep(step) {
  const contact = step === 2;
  scopeStep.hidden = contact;
  contactStep.hidden = contactStep.disabled = !contact;
  document.querySelector('#continue').hidden = contact;
  for (const item of form.querySelectorAll('#request, #back, .reply-note')) item.hidden = !contact;
  stepLabel.textContent = contact ? 'Step 2 of 2: Contact & Preferences' : 'Step 1 of 2: Property & Scope';
}
function continueForm() {
  if (fields.interest.value === 'rental' && fields.arrival.value && fields.arrival.value <= fields.checkout.value) {
    fields.arrival.setCustomValidity('Choose an arrival after checkout.');
  }
  if (!form.reportValidity()) return;
  setStep(2);
  stepLabel.focus();
}
document.querySelector('#continue').addEventListener('click', continueForm);
document.querySelector('#back').addEventListener('click', () => { setStep(1); stepLabel.focus(); });
choosePath('home');
form.addEventListener('input', event => event.target.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  if (contactStep.hidden) { continueForm(); return; }
  const contact = form.elements.contact;
  const value = contact.value.trim();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const phone = /^[+\d().\s-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''));
  contact.setCustomValidity(email || phone ? '' : 'Enter an email address or mobile number.');
  for (const field of [form.elements.namedItem('name'), form.elements.area]) {
    field.setCustomValidity(field.value.trim() ? '' : 'Please complete this field.');
  }
  if (fields.interest.value === 'rental' && fields.arrival.value <= fields.checkout.value) {
    fields.arrival.setCustomValidity('Choose an arrival after checkout.');
  }
  if (!form.reportValidity()) return;
  confirmation.querySelector('p').textContent = form.querySelector('[aria-pressed="true"]').textContent + ' · ' + form.elements.area.value.trim() + (fields.interest.value === 'home' ? ' · ' + document.querySelector('#estimate').textContent : '');
  form.hidden = true;
  confirmation.hidden = false;
  confirmation.focus();
});
confirmation.querySelector('button').addEventListener('click', () => {
  form.reset();
  choosePath('home');
  confirmation.hidden = true;
  form.hidden = false;
  stepLabel.focus();
});

const menuButton = document.querySelector('.menu-toggle');
const primaryNav = document.querySelector('#primary-nav');
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
}
menuButton.addEventListener('click', () => {
  menuButton.setAttribute('aria-expanded', String(menuButton.getAttribute('aria-expanded') !== 'true'));
});
primaryNav.addEventListener('click', closeMenu);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('header')) closeMenu();
});
matchMedia('(max-width:800px)').addEventListener('change', closeMenu);

const bar = document.querySelector('.mobile-bar');
const hero = document.querySelector('.hero');
const plan = document.querySelector('#plan');
if ('IntersectionObserver' in window) {
  const positionObserver = new IntersectionObserver(() => {
    const visible = hero.getBoundingClientRect().bottom <= 0 && plan.getBoundingClientRect().top >= innerHeight;
    bar.classList.toggle('visible', visible);
    bar.inert = !visible;
  });
  positionObserver.observe(hero);
  positionObserver.observe(plan);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const entryObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.animate([{opacity:.85, transform:'translateY(5px)'},{opacity:1, transform:'none'}], {duration:280});
        entryObserver.unobserve(entry.target);
      }
    });
    document.querySelectorAll('main > .section').forEach(section => entryObserver.observe(section));
  }
}
