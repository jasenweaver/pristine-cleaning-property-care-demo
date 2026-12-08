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
const scope = document.querySelector('#scope-step');
const contact = document.querySelector('#contact-step');
const confirmation = document.querySelector('#confirmation');
function showContact(active) {
  scope.hidden = scope.disabled = active;
  contact.hidden = contact.disabled = !active;
  document.querySelector('#continue').hidden = active;
  document.querySelector('#back').hidden = document.querySelector('#request').hidden = !active;
  const label = document.querySelector('#step-label');
  label.textContent = active ? 'Step 2 of 2: Business contact' : 'Step 1 of 2: Facility & scope';
  return label;
}
function advance() {
  if (form.reportValidity()) showContact(true).focus();
}
document.querySelector('#continue').addEventListener('click', advance);
document.querySelector('#back').addEventListener('click', () => showContact(false).focus());
document.querySelectorAll('a[href="#plan"]').forEach(link => link.addEventListener('click', () => {
  confirmation.hidden = true;
  form.hidden = false;
  showContact(false);
  if (link.dataset.facility !== undefined) form.elements.facility.selectedIndex = Number(link.dataset.facility);
}));
form.addEventListener('submit', event => {
  event.preventDefault();
  if (contact.hidden) return advance();
  if (!form.reportValidity()) return;
  const f = form.elements;
  confirmation.querySelector('p').textContent = f.company.value.trim() + ' · ' + f.facility.value + ' · ' + f.frequency.value + '. This preview has not sent an inquiry.';
  form.hidden = true;
  confirmation.hidden = false;
  confirmation.focus();
});
confirmation.querySelector('button').addEventListener('click', () => {
  form.reset();
  confirmation.hidden = true;
  form.hidden = false;
  showContact(false).focus();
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
