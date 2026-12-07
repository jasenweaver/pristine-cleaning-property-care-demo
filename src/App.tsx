import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck, BedDouble, BriefcaseBusiness,
  CalendarDays, Check, ChevronDown, ClipboardCheck, Clock3, CreditCard,
  Home, MapPin, Menu, MessageCircle, Phone, ReceiptText, ShieldCheck, Sparkles, X,
} from 'lucide-react';

type Service = 'home' | 'rental' | 'commercial';
type AddOn = { id: string; name: string; description: string; price: number };
type Lead = {
  service: Service;
  property: string;
  size: string;
  schedule: string;
  extras: string[];
  contact: string;
  range: string;
  date: string;
};
type Invoice = { id: string; service: string; extras: string[]; subtotal: number; tax: number; total: number; date: string };

const addOns: Record<Service, AddOn[]> = {
  home: [
    { id: 'oven', name: 'Inside oven', description: 'A careful interior clean', price: 35 },
    { id: 'fridge', name: 'Inside refrigerator', description: 'Shelves, drawers, and interior', price: 25 },
    { id: 'windows', name: 'Interior windows', description: 'Glass and reachable sills', price: 30 },
    { id: 'laundry', name: 'Laundry refresh', description: 'One wash-and-fold load', price: 22 },
    { id: 'baseboards', name: 'Baseboards & detail dusting', description: 'Extra attention to edges and trim', price: 28 },
  ],
  rental: [
    { id: 'linens', name: 'Fresh linens', description: 'Change beds and neatly stage rooms', price: 24 },
    { id: 'laundry', name: 'Laundry service', description: 'One turnover load', price: 28 },
    { id: 'restock', name: 'Supply restock', description: 'Place host-provided essentials', price: 18 },
    { id: 'photo', name: 'Ready-for-guests photo check', description: 'A simple completion photo set', price: 15 },
    { id: 'rush', name: 'Priority same-day turnover', description: 'When schedule availability allows', price: 35 },
  ],
  commercial: [
    { id: 'glass', name: 'Interior glass & entry doors', description: 'Reachable interior glass', price: 45 },
    { id: 'floors', name: 'Floor detail', description: 'Extra floor care by surface type', price: 60 },
    { id: 'breakroom', name: 'Breakroom reset', description: 'Counters, tables, and appliance fronts', price: 35 },
    { id: 'supplies', name: 'Restroom supply restock', description: 'Client-provided consumables', price: 22 },
  ],
};

const serviceName: Record<Service, string> = {
  home: 'Residential cleaning', rental: 'Rental turnover', commercial: 'Commercial cleaning',
};

const money = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);

function Header({ onQuote, onContact }: { onQuote: () => void; onContact: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const close = () => setMobileOpen(false);
  return <>
    <div className="topline"><span><Sparkles size={14} /> Care in every corner</span><span>Residential · Commercial · Rental turnovers</span></div>
    <header className="site-header">
      <a className="brand" href="#top" aria-label="Pristine Cleaning & Property Care home" onClick={close}>
        <span className="brand-mark"><Sparkles size={22} strokeWidth={1.8} /></span>
        <span className="brand-copy"><strong>PRISTINE</strong><small>CLEANING & PROPERTY CARE</small></span>
      </a>
      <nav className={mobileOpen ? 'main-nav open' : 'main-nav'} aria-label="Main navigation">
        <a href="#services" onClick={close}>Services</a>
        <a href="#approach" onClick={close}>Our approach</a>
        <a href="#about" onClick={close}>Meet Courtney</a>
        <a href="#faq" onClick={close}>FAQ</a>
        <button className="mobile-contact" onClick={() => { close(); onContact(); }}>Call or text</button>
      </nav>
      <div className="header-actions">
        <button className="text-action" onClick={onContact}><Phone size={16} /> <span>Call or text</span></button>
        <button className="button button-primary button-small" onClick={onQuote}>Get a quote</button>
      </div>
      <button className="menu-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen}>
        {mobileOpen ? <X size={23} /> : <Menu size={23} />}
      </button>
    </header>
  </>;
}

function QuoteBuilder({ onSubmit }: { onSubmit: (lead: Lead) => void }) {
  const [service, setService] = useState<Service>('home');
  const [bedrooms, setBedrooms] = useState(3);
  const [bathrooms, setBathrooms] = useState(2);
  const [sqft, setSqft] = useState(1800);
  const [frequency, setFrequency] = useState('One-time');
  const [cleanType, setCleanType] = useState('Standard clean');
  const [facility, setFacility] = useState('Office');
  const [restrooms, setRestrooms] = useState(2);
  const [schedule, setSchedule] = useState('Weekly');
  const [selected, setSelected] = useState<string[]>([]);
  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const [sent, setSent] = useState(false);
  const currentAddOns = addOns[service];
  const extrasTotal = currentAddOns.filter((item) => selected.includes(item.id)).reduce((sum, item) => sum + item.price, 0);
  const estimate = useMemo(() => {
    let base = 0;
    if (service === 'home') {
      const typeMultiplier = cleanType === 'Deep clean' ? 1.38 : cleanType === 'Move-in / move-out' ? 1.5 : 1;
      const repeatMultiplier = frequency === 'Weekly' ? 0.78 : frequency === 'Every 2 weeks' ? 0.86 : frequency === 'Monthly' ? 0.94 : 1;
      base = (72 + bedrooms * 13 + bathrooms * 21 + Math.max(0, (sqft - 1000) / 100) * 4) * typeMultiplier * repeatMultiplier;
    } else if (service === 'rental') {
      base = 82 + bedrooms * 14 + bathrooms * 22 + Math.max(0, bedrooms - 2) * 8;
    } else {
      base = 0;
    }
    const total = base + extrasTotal;
    return { low: Math.max(0, Math.floor(total * 0.9 / 5) * 5), high: Math.ceil(total * 1.12 / 5) * 5 };
  }, [service, cleanType, frequency, bedrooms, bathrooms, sqft, extrasTotal]);

  const changeService = (next: Service) => { setService(next); setSelected([]); setSent(false); };
  const toggle = (id: string) => setSelected((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const range = service === 'commercial' ? 'Custom quote' : `${money(estimate.low)}–${money(estimate.high)} per visit`;
    const extras = currentAddOns.filter((item) => selected.includes(item.id)).map((item) => item.name);
    onSubmit({ service, property: service === 'commercial' ? facility : `${bedrooms} bed · ${bathrooms} bath`, size: service === 'commercial' ? `${sqft.toLocaleString()} sq ft · ${restrooms} restrooms` : `${sqft.toLocaleString()} sq ft`, schedule: service === 'commercial' ? schedule : frequency, extras, contact: name.trim() || 'Demo customer', range, date: date || 'Flexible' });
    setSent(true);
  };

  return <section className="quote-section" id="quote">
    <div className="section-heading centered"><span className="eyebrow">A thoughtful estimate starts here</span><h2>Tell us what you need.</h2><p>Choose a service and personalize it with the details that matter to you.</p></div>
    <div className="quote-shell">
      <div className="quote-progress"><span className="step-count">01 <i /> 02</span><span>Service details</span></div>
      <div className="service-switch" role="tablist" aria-label="Choose a service type">
        <button role="tab" aria-selected={service === 'home'} className={service === 'home' ? 'selected' : ''} onClick={() => changeService('home')}><Home size={17} /> Home</button>
        <button role="tab" aria-selected={service === 'rental'} className={service === 'rental' ? 'selected' : ''} onClick={() => changeService('rental')}><BedDouble size={17} /> Rental turnover</button>
        <button role="tab" aria-selected={service === 'commercial'} className={service === 'commercial' ? 'selected' : ''} onClick={() => changeService('commercial')}><BriefcaseBusiness size={17} /> Commercial</button>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="quote-grid">
          <div className="quote-fields">
            <div className="quote-form-title"><div><span className="eyebrow">{service === 'commercial' ? 'Custom scope' : 'Your property'}</span><h3>{serviceName[service]}</h3></div><span className="small-icon"><ClipboardCheck size={19} /></span></div>
            {service === 'commercial' && <label className="field"><span>Facility type</span><select value={facility} onChange={(e) => setFacility(e.target.value)}><option>Office</option><option>Retail space</option><option>Medical office</option><option>Common area</option><option>Other commercial space</option></select></label>}
            <label className="field"><span>Approximate square footage</span><div className="input-suffix"><input type="number" min={300} max={100000} step={100} value={sqft} onChange={(e) => setSqft(Number(e.target.value))} /><small>sq ft</small></div></label>
            {service !== 'commercial' ? <div className="field-pair">
              <label className="field"><span>Bedrooms</span><select value={bedrooms} onChange={(e) => setBedrooms(Number(e.target.value))}>{[0,1,2,3,4,5,6].map((n) => <option key={n} value={n}>{n === 0 ? 'Studio' : n}</option>)}</select></label>
              <label className="field"><span>Bathrooms</span><select value={bathrooms} onChange={(e) => setBathrooms(Number(e.target.value))}>{[1,1.5,2,2.5,3,3.5,4,5].map((n) => <option key={n}>{n}</option>)}</select></label>
            </div> : <label className="field"><span>Restrooms</span><select value={restrooms} onChange={(e) => setRestrooms(Number(e.target.value))}>{[1,2,3,4,5,6,8].map((n) => <option key={n}>{n}</option>)}</select></label>}
            {service === 'home' && <div className="field-pair">
              <label className="field"><span>Cleaning type</span><select value={cleanType} onChange={(e) => setCleanType(e.target.value)}><option>Standard clean</option><option>Deep clean</option><option>Move-in / move-out</option></select></label>
              <label className="field"><span>Frequency</span><select value={frequency} onChange={(e) => setFrequency(e.target.value)}><option>One-time</option><option>Weekly</option><option>Every 2 weeks</option><option>Monthly</option></select></label>
            </div>}
            <label className="field"><span>{service === 'commercial' ? 'Preferred service schedule' : 'Preferred service date'}</span>{service === 'commercial' ? <select value={schedule} onChange={(e) => setSchedule(e.target.value)}><option>Weekly</option><option>Every 2 weeks</option><option>Monthly</option><option>One-time / project</option></select> : <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</label>
            {service === 'commercial' && <label className="field"><span>Site walkthrough availability</span><select><option>Happy to arrange a walkthrough</option><option>Prefer a call first</option><option>Send a written scope request</option></select></label>}
            <label className="field"><span>Your first name <em>optional for this demo</em></span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jordan" autoComplete="off" /></label>
          </div>
          <div className="addons-panel">
            <div className="addon-title"><span className="eyebrow">Make it your own</span><h3>Add-on services</h3><p>Select any extras you’d like included.</p></div>
            <div className="addon-list">{currentAddOns.map((item) => <label className={selected.includes(item.id) ? 'addon selected' : 'addon'} key={item.id}>
              <input type="checkbox" checked={selected.includes(item.id)} onChange={() => toggle(item.id)} />
              <span className="checkmark"><Check size={13} /></span>
              <span className="addon-copy"><strong>{item.name}</strong><small>{item.description}</small></span>
              <span className="addon-price">+{money(item.price)}</span>
            </label>)}</div>
            <div className="estimate-card">
              <div className="estimate-caption"><span>{service === 'commercial' ? 'Custom estimate' : 'Estimated range'}</span><span className="demo-pill">DEMO</span></div>
              {service === 'commercial' ? <strong className="estimate-value custom">Walkthrough<br />&amp; quote</strong> : <strong className="estimate-value">{money(estimate.low)} <i>–</i> {money(estimate.high)}</strong>}
              <p>{service === 'commercial' ? 'We’ll review the scope and schedule a walkthrough or follow-up.' : 'Per visit · final quote confirmed after reviewing the property details.'}</p>
            </div>
          </div>
        </div>
        <div className="quote-form-bottom"><p><ShieldCheck size={16} /> Demo only. Use fictional details; this form won’t send or save your information.</p><button className="button button-primary" type="submit">{service === 'commercial' ? 'Prepare custom quote request' : 'Request this estimate'}</button></div>
      </form>
      {sent && <div className="inline-success" role="status"><BadgeCheck size={18} /><div><strong>Request preview created</strong><span>This sample can now be reviewed in the business dashboard. Nothing was sent or stored.</span></div><button onClick={() => setSent(false)} aria-label="Dismiss confirmation"><X size={17} /></button></div>}
    </div>
  </section>;
}

function InvoiceModal({ invoice, paid, onPay, onClose }: { invoice: Invoice; paid: boolean; onPay: () => void; onClose: () => void }) {
  return <div className="modal-backdrop" role="presentation" onClick={onClose}><div className="invoice-modal" role="dialog" aria-modal="true" aria-labelledby="invoice-title" onClick={(e) => e.stopPropagation()}>
    <button className="modal-close" onClick={onClose} aria-label="Close invoice"><X size={20} /></button>
    <div className="invoice-brand"><span className="brand-mark"><Sparkles size={20} /></span><div><strong>PRISTINE</strong><small>CLEANING & PROPERTY CARE</small></div></div>
    <div className="invoice-heading"><div><span className="eyebrow">Sample invoice</span><h2 id="invoice-title">Invoice {invoice.id}</h2></div><span className={paid ? 'status-pill paid' : 'status-pill'}>{paid ? 'Paid · Demo' : 'Awaiting payment'}</span></div>
    <div className="invoice-meta"><span>Prepared for <strong>Demo customer</strong></span><span>Due <strong>{invoice.date}</strong></span></div>
    <div className="invoice-lines"><div className="invoice-line"><span>{invoice.service}</span><strong>{money(invoice.subtotal - invoice.extras.reduce((a, b) => a + b.price, 0))}</strong></div>{invoice.extras.map((item) => <div className="invoice-line" key={item.id}><span>{item.name}</span><strong>{money(item.price)}</strong></div>)}<div className="invoice-line muted"><span>Illustrative tax</span><strong>{money(invoice.tax)}</strong></div></div>
    <div className="invoice-total"><span>Total due</span><strong>{money(invoice.total)}</strong></div>
    <div className="invoice-note"><ShieldCheck size={16} /><span>Demonstration invoice. No real payment will be collected.</span></div>
    {paid ? <div className="paid-confirm"><Check size={18} /> Demo payment recorded. No charge was made.</div> : <button className="button button-primary pay-button" onClick={onPay}><CreditCard size={17} /> Pay sample invoice</button>}
  </div></div>;
}

function BusinessView({ leads, onClose }: { leads: Lead[]; onClose: () => void }) {
  const [extras, setExtras] = useState<string[]>(['Oven interior', 'Interior windows']);
  const [service, setService] = useState('Deep clean · 3 bed / 2 bath');
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [paid, setPaid] = useState(false);
  const [notice, setNotice] = useState('');
  const items = [
    { name: 'Oven interior', price: 35 }, { name: 'Interior windows', price: 30 }, { name: 'Inside refrigerator', price: 25 }, { name: 'Laundry refresh', price: 22 },
  ];
  const base = service.includes('Deep') ? 225 : service.includes('Move') ? 245 : 180;
  const subtotal = base + items.filter((item) => extras.includes(item.name)).reduce((sum, item) => sum + item.price, 0);
  const tax = Math.round(subtotal * 0.0825 * 100) / 100;
  const total = subtotal + tax;
  const toggle = (name: string) => setExtras((list) => list.includes(name) ? list.filter((item) => item !== name) : [...list, name]);
  const makeInvoice = () => {
    setInvoice({ id: 'DEMO-1048', service, subtotal, tax, total, extras: items.filter((item) => extras.includes(item.name)), date: new Date(Date.now() + 7 * 86400000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) });
    setPaid(false);
    setNotice('Sample invoice is ready to preview. No email was sent.');
  };
  return <div className="business-view">
    <header className="business-header"><button className="brand" onClick={onClose}><span className="brand-mark"><Sparkles size={21} /></span><span className="brand-copy"><strong>PRISTINE</strong><small>BUSINESS DEMO</small></span></button><div className="business-heading"><span className="demo-pill">OWNER VIEW · DEMO</span><h1>Good morning, Courtney.</h1><p>A simple workspace for quotes, jobs, and invoices.</p></div><button className="button button-outline" onClick={onClose}><X size={16} /> Exit business view</button></header>
    <div className="business-content">
      <div className="dashboard-stats"><div className="stat-card"><span>Open quote requests</span><strong>{leads.length + 2}</strong><small><span className="stat-dot" /> 2 sample requests</small></div><div className="stat-card"><span>Upcoming jobs</span><strong>4</strong><small>Next 7 days</small></div><div className="stat-card"><span>Invoices awaiting payment</span><strong>{paid ? '0' : '1'}</strong><small>Sample invoice</small></div></div>
      <div className="business-grid">
        <section className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">Inbox</span><h2>Quote requests</h2></div><span className="round-icon"><MessageCircle size={18} /></span></div>
          {leads.length === 0 && <div className="lead-card"><div className="lead-avatar">AM</div><div className="lead-main"><strong>Alex Morgan <span className="new-tag">NEW</span></strong><span>Residential · 3 bed / 2 bath · 1,800 sq ft</span><small>Biweekly · Deep clean · 2 add-ons</small></div><strong className="lead-price">$240–$295</strong></div>}
          {leads.map((lead, index) => <div className="lead-card" key={`${lead.contact}-${index}`}><div className="lead-avatar">{lead.contact.slice(0,2).toUpperCase()}</div><div className="lead-main"><strong>{lead.contact} <span className="new-tag">NEW</span></strong><span>{serviceName[lead.service]} · {lead.property} · {lead.size}</span><small>{lead.schedule} · {lead.extras.length ? lead.extras.join(', ') : 'No add-ons'} · {lead.date}</small></div><strong className="lead-price">{lead.range}</strong></div>)}
          <div className="panel-footer-note"><ShieldCheck size={15} /> Demo requests stay in this browser session only.</div>
        </section>
        <section className="dashboard-panel invoice-builder"><div className="panel-heading"><div><span className="eyebrow">Billing</span><h2>Create an invoice</h2></div><span className="round-icon"><ReceiptText size={18} /></span></div>
          <label className="field"><span>Service</span><select value={service} onChange={(e) => setService(e.target.value)}><option>Standard clean · 3 bed / 2 bath</option><option>Deep clean · 3 bed / 2 bath</option><option>Move-out clean · 3 bed / 2 bath</option><option>Rental turnover · 2 bed / 2 bath</option></select></label>
          <div className="builder-addons"><span className="field-label">Invoice add-ons</span>{items.map((item) => <label className="builder-addon" key={item.name}><input type="checkbox" checked={extras.includes(item.name)} onChange={() => toggle(item.name)} /><span>{item.name}</span><strong>+{money(item.price)}</strong></label>)}</div>
          <div className="builder-total"><span>Estimated invoice total <small>Includes illustrative 8.25% tax</small></span><strong>{money(total)}</strong></div>
          <button className="button button-primary full-width" onClick={makeInvoice}><ReceiptText size={17} /> Generate sample invoice</button>
          {notice && <div className="mini-notice" role="status"><Check size={15} />{notice}</div>}
        </section>
      </div>
      <div className="business-footnote"><ShieldCheck size={16} /> This is a concept dashboard. It does not send messages, book jobs, generate real invoices, or collect payments.</div>
    </div>
    {invoice && <InvoiceModal invoice={invoice} paid={paid} onPay={() => setPaid(true)} onClose={() => setInvoice(null)} />}
  </div>;
}

function App() {
  const [serviceView, setServiceView] = useState(window.location.hash === '#business-demo' ? 'business' : 'site');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [contactOpen, setContactOpen] = useState(false);
  const [toast, setToast] = useState('');
  useEffect(() => {
    const onHash = () => setServiceView(window.location.hash === '#business-demo' ? 'business' : 'site');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const openBusiness = () => { window.location.hash = 'business-demo'; setServiceView('business'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const closeBusiness = () => { window.location.hash = ''; setServiceView('site'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const goQuote = () => { document.getElementById('quote')?.scrollIntoView({ behavior: 'smooth' }); };
  const submitLead = (lead: Lead) => { setLeads((current) => [...current, lead]); setToast('Your sample request is ready in the business dashboard.'); window.setTimeout(() => setToast(''), 5000); };
  if (serviceView === 'business') return <BusinessView leads={leads} onClose={closeBusiness} />;
  return <>
    <div id="top" />
    <Header onQuote={goQuote} onContact={() => setContactOpen(true)} />
    <main>
      <section className="hero">
        <div className="hero-copy"><div className="eyebrow hero-eyebrow"><span className="eyebrow-line" />DETAIL-FOCUSED CLEANING, WITH HEART</div><h1>A pristine clean.<br /><em>Down to the details.</em></h1><p>Thoughtful cleaning and property care for homes, workplaces, and guest-ready rentals. Every space gets the time and attention it deserves.</p><div className="hero-actions"><button className="button button-primary" onClick={goQuote}>Build my estimate</button><button className="button button-ghost" onClick={() => setContactOpen(true)}><MessageCircle size={17} /> Text the business</button></div><div className="hero-proof"><span><BadgeCheck size={16} /> Detail-first care</span><span><Clock3 size={16} /> Flexible scheduling</span><span><ShieldCheck size={16} /> Thoughtfully handled</span></div></div>
        <div className="hero-art"><img src="./images/courtney-cleaning.webp" alt="Courtney, in a blush work shirt and charcoal apron, carefully wiping a bright kitchen counter" loading="eager" /><div className="image-note"><span className="note-icon"><Sparkles size={17} /></span><span><strong>A little more care.</strong><small>In every room, every visit.</small></span></div><div className="image-caption">The details make the difference <span>✦</span></div></div>
        <div className="hero-bloom bloom-one" /><div className="hero-bloom bloom-two" />
      </section>
      <section className="promise-strip"><div className="promise-item"><span className="promise-icon"><ShieldCheck size={20} /></span><div><strong>Personal, dependable care</strong><small>Consistency you can feel</small></div></div><div className="promise-divider" /><div className="promise-item"><span className="promise-icon"><Sparkles size={20} /></span><div><strong>Care in the details</strong><small>Thoughtful from start to finish</small></div></div><div className="promise-divider" /><div className="promise-item"><span className="promise-icon"><CalendarDays size={20} /></span><div><strong>Schedules that work</strong><small>One-time or recurring visits</small></div></div></section>

      <section className="services-section section-pad" id="services"><div className="section-heading"><span className="eyebrow">Thoughtfully tailored service</span><h2>One high standard.<br /><em>Every kind of space.</em></h2><p>From the homes we live in to the spaces guests and customers walk into, the right details help every property feel cared for.</p></div><div className="service-cards">
        <article className="service-card home-card"><div className="service-card-top"><span className="service-icon"><Home size={22} /></span><span className="card-index">01</span></div><h3>Residential cleaning</h3><p>Reliable, thorough care that makes it easier to enjoy coming home.</p><ul><li><Check size={15} /> Recurring and one-time cleans</li><li><Check size={15} /> Deep cleans and move-in/out</li><li><Check size={15} /> Choose your extra details</li></ul><button className="link-button" onClick={goQuote}>Explore home cleaning</button></article>
        <article className="service-card rental-card"><div className="service-card-top"><span className="service-icon"><BedDouble size={22} /></span><span className="card-index">02</span></div><h3>Rental turnovers</h3><p>Considered resets that help your next guest feel welcome from the moment they arrive.</p><ul><li><Check size={15} /> Guest-ready changeovers</li><li><Check size={15} /> Optional linens and laundry</li><li><Check size={15} /> Restock and photo-check add-ons</li></ul><button className="link-button" onClick={goQuote}>Plan a turnover</button></article>
        <article className="service-card business-card"><div className="service-card-top"><span className="service-icon"><BriefcaseBusiness size={22} /></span><span className="card-index">03</span></div><h3>Commercial cleaning</h3><p>A clean, welcoming workplace backed by a thoughtful plan for your space.</p><ul><li><Check size={15} /> Offices and customer-facing spaces</li><li><Check size={15} /> Flexible recurring schedules</li><li><Check size={15} /> Custom scope and walkthrough</li></ul><button className="link-button" onClick={goQuote}>Request a custom quote</button></article>
      </div></section>

      <QuoteBuilder onSubmit={submitLead} />

      <section className="approach-section section-pad" id="approach"><div className="approach-visual"><img src="./images/courtney-cleaning.webp" alt="Courtney gives a bright kitchen a careful finishing touch" loading="lazy" /><div className="approach-stamp"><span>CARE</span><Sparkles size={21} /><span>IN EVERY</span><span>DETAIL</span></div></div><div className="approach-copy"><span className="eyebrow">The Pristine difference</span><h2>It’s more than clean.<br /><em>It’s cared for.</em></h2><p>Some people see a countertop. Courtney sees the corners, the handles, and the little finishing touches that make a room feel truly ready.</p><p>That detail-first mindset is at the heart of Pristine: a thoughtful clean, clear communication, and respect for the people and places we serve.</p><div className="approach-signoff"><span className="signature-line" /><span><strong>Thoughtful by nature.</strong><small>Particular about the details.</small></span></div><button className="button button-outline" onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}>Meet Courtney</button></div></section>

      <section className="process-section section-pad"><div className="section-heading centered"><span className="eyebrow">Easy from the first hello</span><h2>A clear plan. A careful clean.</h2><p>Thoughtful service starts with knowing what matters most to you.</p></div><div className="process-steps"><article><span className="process-number">01</span><div className="process-icon"><ClipboardCheck size={22} /></div><h3>Tell us about the space</h3><p>Share the basics, your preferred timing, and any details you want us to know.</p></article><article><span className="process-number">02</span><div className="process-icon"><MessageCircle size={22} /></div><h3>Review your plan</h3><p>Get a clear estimate or a custom quote, with add-ons itemized before you book.</p></article><article><span className="process-number">03</span><div className="process-icon"><Sparkles size={22} /></div><h3>Enjoy the details</h3><p>Courtney confirms the schedule, then gives your space thoughtful attention.</p></article><article><span className="process-number">04</span><div className="process-icon"><Check size={22} /></div><h3>Close out with ease</h3><p>Review your service summary and invoice, then pay through a secure link.</p></article></div></section>

      <section className="about-section" id="about"><div className="about-wash" /><div className="about-copy"><span className="eyebrow">A little about the person behind the polish</span><h2>Hi, I’m Courtney.<br /><em>I care about getting it right.</em></h2><p>I take pride in doing a thorough job and treating every property with care. Whether it’s your home, a workplace, or a rental between guests, I want the finished space to feel genuinely ready.</p><div className="about-values"><span><Check size={16} /> Respect for your space</span><span><Check size={16} /> Pride in every visit</span><span><Check size={16} /> Attention to what’s easy to miss</span></div><button className="button button-primary" onClick={goQuote}>Let’s talk about your space</button></div><div className="about-photo"><img src="./images/courtney-cleaning.webp" alt="Courtney carefully cleaning a kitchen in her work apron" loading="lazy" /><div className="about-photo-card"><Sparkles size={18} /><span><strong>Particular about the details.</strong><small>That’s how Pristine gets its name.</small></span></div></div></section>

      <section className="faq-section section-pad" id="faq"><div className="faq-intro"><span className="eyebrow">Good to know</span><h2>Questions, thoughtfully answered.</h2><p>Still deciding what you need? We’ll help you find the right fit.</p><button className="link-button" onClick={() => setContactOpen(true)}>Ask Courtney a question</button></div><div className="faq-list">
        <details><summary>How does the online estimate work?<ChevronDown size={18} /></summary><p>It gives you an illustrative range based on the details you select. Courtney reviews each request and confirms the scope and price before anything is booked.</p></details>
        <details><summary>Can I add extras to a cleaning?<ChevronDown size={18} /></summary><p>Yes. Choose extras such as interior oven or refrigerator cleaning, interior windows, laundry, linens, or rental restocking. Commercial add-ons can be discussed in a custom quote.</p></details>
        <details><summary>Do you offer recurring cleaning?<ChevronDown size={18} /></summary><p>The demo shows weekly, every-two-week, monthly, and one-time options. Actual availability and service areas would be confirmed directly with Courtney.</p></details>
        <details><summary>How are commercial jobs priced?<ChevronDown size={18} /></summary><p>Commercial pricing depends on the size and use of the space, floor types, restrooms, access, and cleaning schedule. Submit a custom request to arrange a review or walkthrough.</p></details>
        <details><summary>Can I pay an invoice online?<ChevronDown size={18} /></summary><p>The demo includes an invoice preview and a simulated payment step. A real site would connect to a secure payment provider after the business phone and payment accounts are set up.</p></details>
      </div></section>

      <section className="final-cta"><div className="cta-spark"><Sparkles size={25} /></div><span className="eyebrow">Let’s make your space feel cared for</span><h2>Ready for a clean that feels<br /><em>thoughtfully done?</em></h2><div className="cta-actions"><button className="button button-white" onClick={goQuote}>Start a quote</button><button className="button button-white-outline" onClick={() => setContactOpen(true)}><MessageCircle size={17} /> Text the business</button></div><p>Residential · Commercial · Rental turnovers</p></section>
    </main>
    <footer className="site-footer"><div className="footer-main"><div className="footer-brand"><a className="brand" href="#top"><span className="brand-mark"><Sparkles size={21} /></span><span className="brand-copy"><strong>PRISTINE</strong><small>CLEANING & PROPERTY CARE</small></span></a><p>Thoughtful cleaning.<br />A little more care in every corner.</p></div><div className="footer-nav"><strong>Explore</strong><a href="#services">Services</a><a href="#approach">Our approach</a><a href="#about">Meet Courtney</a><a href="#faq">FAQ</a></div><div className="footer-nav"><strong>Get started</strong><button onClick={goQuote}>Request an estimate</button><button onClick={() => setContactOpen(true)}>Call or text the business</button><button onClick={openBusiness}>Open business demo</button></div><div className="footer-contact"><strong>Here to help</strong><p><MapPin size={16} /> Local service area to be confirmed</p><button className="button button-primary button-small" onClick={goQuote}>Tell us about your space</button></div></div><div className="footer-bottom"><span>© 2026 Pristine Cleaning & Property Care · Concept demo</span><span>Illustrative services, prices, and contact details. No live booking or payment.</span></div></footer>
    {contactOpen && <div className="modal-backdrop" role="presentation" onClick={() => setContactOpen(false)}><div className="contact-modal" role="dialog" aria-modal="true" aria-labelledby="contact-title" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setContactOpen(false)} aria-label="Close contact details"><X size={20} /></button><span className="contact-modal-icon"><MessageCircle size={24} /></span><span className="eyebrow">A direct line, with privacy built in</span><h2 id="contact-title">Call or text the business.</h2><p>The live site can connect this button to a dedicated business number, keeping Courtney’s personal number private.</p><div className="future-number"><Phone size={17} /><span>Business line to be configured</span></div><div className="contact-modal-note"><ShieldCheck size={16} /> No personal phone number is displayed in this demo.</div><button className="button button-primary full-width" onClick={() => { setContactOpen(false); goQuote(); }}>Request a quote instead</button></div></div>}
    {toast && <div className="toast" role="status"><Check size={17} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><X size={16} /></button></div>}
  </>;
}

export default App;
