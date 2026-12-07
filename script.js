const materials = [
  {
    name: 'Natural Stone & Marble',
    method: 'Lift grit first, then wipe small sections with a soft cloth. Dry seams and edges by hand.',
    formulation: 'Use a diluted pH-neutral stone cleaner approved for the finish.',
    avoid: 'Vinegar, citrus acids, and abrasive powders can etch or scratch polished stone.'
  },
  {
    name: 'Hardwoods & Millwork',
    method: 'Identify the finish and follow the grain. Use a barely damp cloth and dry joints immediately.',
    formulation: 'Choose a finish-compatible wood cleaner and apply it to the cloth.',
    avoid: 'Steam, standing water, and silicone polishes can damage the finish or leave residue.'
  },
  {
    name: 'Unlacquered Brass & Glass',
    method: 'Preserve the brass patina with a soft dry cloth. Clean adjacent glass with a separate lint-free cloth.',
    formulation: 'Use a lightly water-dampened cloth on brass when approved. Apply glass cleaner to the glass cloth away from the hardware.',
    avoid: 'Metal polish, scouring pads, and overspray on brass or mirror edges.'
  },
  {
    name: 'Fine Textiles & Upholstery',
    method: 'Read the care code, inspect seams, and lift dust with low suction. Refer delicate stains to a textile specialist.',
    formulation: 'Use only a care-code-compatible treatment after a concealed spot test.',
    avoid: 'Saturation, vigorous rubbing, and water-based treatments on solvent-only fabrics.'
  }
];

const tabs = document.querySelector('#tabs');
const panel = document.querySelector('#protocol');
tabs.setAttribute('role', 'tablist');
tabs.setAttribute('aria-orientation', 'vertical');
panel.setAttribute('role', 'tabpanel');
panel.tabIndex = 0;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function selectMaterial(index) {
  const material = materials[index];
  [...tabs.children].forEach((button, i) => {
    button.setAttribute('aria-selected', String(i === index));
    button.tabIndex = i === index ? 0 : -1;
  });
  panel.setAttribute('aria-labelledby', tabs.children[index].id);
  const details = document.createElement('dl');
  for (const [label, value] of [['Care protocol', material.method], ['Formulation', material.formulation], ['Strictly avoided', material.avoid]]) {
    details.append(element('dt', label), element('dd', value));
  }
  panel.replaceChildren(element('h3', material.name), details);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    panel.animate([{opacity: 0.4}, {opacity: 1}], {duration: 180});
  }
}

materials.forEach(({name}, index) => {
  const button = element('button', name);
  button.type = 'button';
  button.id = 'material-' + index;
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-controls', 'protocol');
  button.addEventListener('click', () => selectMaterial(index));
  button.addEventListener('keydown', event => {
    const count = materials.length;
    const targets = {ArrowDown: (index + 1) % count, ArrowUp: (index + count - 1) % count, Home: 0, End: count - 1};
    if (!(event.key in targets)) return;
    event.preventDefault();
    tabs.children[targets[event.key]].focus();
    selectMaterial(targets[event.key]);
  });
  tabs.append(button);
});
selectMaterial(0);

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
  output.textContent = range;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) output.animate([{opacity:.45},{opacity:1}], {duration:240});
}
function choosePath(path) {
  fields.interest.value = path;
  for (const group of form.querySelectorAll('fieldset')) {
    group.hidden = group.disabled = group.dataset.fields !== path;
  }
  form.hidden = false;
  confirmation.hidden = true;
  document.querySelector('#estimate-summary').hidden = path !== 'home';
  for (const button of form.querySelectorAll('[data-mode]')) button.setAttribute('aria-pressed', String(button.dataset.mode === path));
  form.querySelector('button.button').textContent = labels[path];
  updateEstimate();
}
document.querySelectorAll('[data-path]').forEach(link => link.addEventListener('click', () => choosePath(link.dataset.path)));
form.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => choosePath(button.dataset.mode)));
form.addEventListener('input', () => {
  fields.arrival.setCustomValidity('');
  updateEstimate();
});
choosePath('home');
form.addEventListener('input', event => event.target.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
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
  form.elements.namedItem('name').focus();
});
