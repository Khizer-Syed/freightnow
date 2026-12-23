'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import s from './HowItWorks.module.css';
import { GROUPS, ICONS } from '@/components/Sidebar';
import { getCarrier } from '@/lib/carriers';

// Home page walkthrough: a scaled-down replica of the real customer portal (same sidebar, top
// bar, quote form, rate sheet, booking pop-up and tracking page), played step by step. Built
// from HTML and the portal's own design tokens, not a video. It advances by itself, pauses
// while the pointer or keyboard focus is inside, and stays still for reduced motion.
// All figures are examples and are labelled as such under the window.

const STEPS = [
  { id: 'quote', title: 'Enter the shipment', text: 'The type of freight, from and to.', ms: 6500, page: 'quote' },
  { id: 'measure', title: 'Add measurements', text: 'Size and weight; freight class is automatic.', ms: 7500, page: 'quote' },
  { id: 'compare', title: 'Compare live rates', text: 'Prices and transit times side by side.', ms: 6000, page: 'quote' },
  { id: 'book', title: 'Book and pay', text: 'Confirm, print the label, pickup is set.', ms: 8000, page: 'quote' },
  { id: 'track', title: 'Track to delivery', text: 'Every update, with email alerts.', ms: 7000, page: 'track' },
];

const PAGES = {
  quote: { href: '/portal/quote', crumb: 'Get a quote', title: 'Get a quote', sub: 'Compare carrier rates for a shipment and book the one you want.' },
  track: { href: '/portal/track', crumb: 'Track a shipment', title: 'Track a shipment', sub: 'Enter a tracking number to see where your shipment is.' },
};

// The customer's sidebar (staff-only groups left out).
const NAV = GROUPS.filter(g => !g.roles);

const TYPE_ICONS = {
  envelope: <><rect x="2" y="6" width="20" height="14" rx="2" /><path d="m2 6 10 8 10-8" /></>,
  parcel: <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />,
  ltl: <><rect x="1" y="3" width="15" height="13" rx="1" /><path d="M16 8h4l3 5v3h-7V8z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></>,
  ftl: <><path d="M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3" /><rect x="9" y="11" width="14" height="10" rx="1" /><circle cx="12" cy="21" r="1" /><circle cx="20" cy="21" r="1" /></>,
  air: <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />,
  ocean: <><path d="M3 17l4-8 4 4 4-6 4 10" /><path d="M3 21h18" /></>,
};
const TYPES = [
  ['envelope', 'Envelope', 'Letters, documents'], ['parcel', 'Parcel', 'Boxes, packages'], ['ltl', 'LTL freight', 'Pallets, shared truck'],
  ['ftl', 'FTL / PTL', 'Dedicated truck'], ['air', 'Air freight', 'Import and export'], ['ocean', 'Ocean freight', 'LCL and FCL'],
];

// A filled-in field; the value "types" in at stagger position `at`.
function Field({ label, value, at }) {
  return (
    <div className={s.field}>
      <span className={s.label}>{label}</span>
      <span className={s.input}>
        <span className={s.typed} style={{ '--at': at, '--n': value.length }}>{value}</span>
      </span>
    </div>
  );
}

function QuoteScreen() {
  return (
    <div className={s.card}>
      <p className={s.cardTitle}>Shipment type</p>
      <div className={s.typeGrid}>
        <span className={s.typeGroup}>Instant rates</span>
        <span className={`${s.typeGroup} ${s.typeGroupSpot}`}>Priced by IFF</span>
        {TYPES.map(([id, name, sub]) => (
          <span key={id} className={`${s.typeCard} ${id === 'envelope' ? s.typeFrom : ''} ${id === 'ltl' ? s.typeTo : ''} ${['ftl', 'air', 'ocean'].includes(id) ? s.spot : ''} ${id === 'ftl' ? s.spotFirst : ''}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{TYPE_ICONS[id]}</svg>
            <span className={s.typeLabel}>{name}</span>
            <span className={s.typeSub}>{sub}</span>
          </span>
        ))}
      </div>
      <div className={s.cols}>
        <div>
          <p className={s.colTitle}>Origin</p>
          <div className={s.grid2}>
            <Field label="City" value="Toronto" at={1} />
            <Field label="Province / State" value="ON" at={2} />
            <Field label="Postal / ZIP" value="M9W 5B2" at={3} />
            <Field label="Country" value="Canada" at={3} />
          </div>
        </div>
        <div>
          <p className={s.colTitle}>Destination</p>
          <div className={s.grid2}>
            <Field label="City" value="Vancouver" at={4} />
            <Field label="Province / State" value="BC" at={5} />
            <Field label="Postal / ZIP" value="V6B 1A1" at={6} />
            <Field label="Country" value="Canada" at={6} />
          </div>
        </div>
      </div>
      <div className={s.grid5}>
        <Field label="Ship date" value="2026-12-17" at={7} />
        <Field label="Commodity" value="Auto parts" at={8} />
      </div>
    </div>
  );
}

// Step 2: the LTL "Pieces" box from the quote form (components/LtlGroups.js). 2 pallets of
// 48 × 40 × 48 in at 800 lb each = 15.0 lb/ft³, which the portal's table puts in class 70.
function MeasureScreen() {
  return (
    <div className={s.card}>
      <div className={s.pieces}>
        <p className={s.piecesHead}>Pieces <span>One row per group of identical pieces (same size and weight)</span></p>
        <div className={s.pGroup}>
          <p className={s.pGroupTop}>Group 1</p>
          <div className={s.row6}>
            <Field label="Pieces *" value="2" at={0} />
            <Field label="L (in) *" value="48" at={1} />
            <Field label="W (in) *" value="40" at={2} />
            <Field label="H (in) *" value="48" at={3} />
            <Field label="Wt / piece (lb) *" value="800" at={4} />
            <div className={s.field}>
              <span className={s.label}>Freight class</span>
              <span className={`${s.input} ${s.select}`}>
                <span className={s.swap}>
                  <span className={s.classEarly}>Auto</span>
                  <span className={s.classLate}>Auto — 70</span>
                </span>
              </span>
            </div>
          </div>
          <p className={`${s.pGroupFoot} ${s.rise}`} style={{ '--at': 5 }}>Group weight: <b>1,600 lb</b>, density <b>15 lb/ft³</b></p>
        </div>
        <span className={s.pAdd}>+ Add group</span>
        <p className={`${s.pTotals} ${s.rise}`} style={{ '--at': 5 }}>Total pieces: <b>2</b>, total weight <b>1,600 lb</b></p>
      </div>
      <p className={s.notice}><b>Accurate measurements matter.</b> Quotes are estimates based on what you enter here. Carriers weigh and measure shipments; if their weight, dimensions or freight class differ, the price is recalculated.</p>
      <span className={`${s.btn} ${s.btnPress}`} style={{ '--at': 7 }}>Compare carrier rates</span>
    </div>
  );
}

const RATES = [
  { carrier: 'polaris', service: 'Standard LTL', days: 6, by: 'Tue, Dec 29', cad: 968.4, usd: 701.8 },
  { carrier: 'dayross', service: 'Standard LTL', days: 7, by: 'Wed, Dec 30', cad: 1024.75, usd: 742.64 },
  { carrier: 'manitoulin', service: 'LTL', days: 5, by: 'Mon, Dec 28', cad: 1118.3, usd: 810.43 },
];

function RateSheet({ booked, enter }) {
  return (
    <section className={s.results}>
      <div className={s.resultsHead}>
        <div>
          <p className={s.resultsTitle}>3 rates, Toronto, ON → Vancouver, BC</p>
          <p className={s.resultsMeta}><span>LTL Freight</span><span>1600 lb</span></p>
        </div>
        <div className={s.currency}>
          <span>Show prices in</span>
          <span className={s.toggle}><b>CAD</b><i>USD</i></span>
        </div>
      </div>
      {RATES.map((r, i) => {
        const c = getCarrier(r.carrier);
        return (
          <div key={r.carrier} className={`${s.rate} ${i === 0 ? s.best : ''} ${enter ? s.rise : ''}`} style={{ '--at': i + 1 }}>
            {i === 0 && <span className={s.bestFlag}>Lowest price</span>}
            <span className={s.badge} style={{ background: c.bg, color: c.color, borderColor: c.bc }}>{c.abbr}</span>
            <div className={s.ri}>
              <p className={s.riName}>{c.name} <span className={s.live}>Live rate</span></p>
              <p className={s.riSvc}>{r.service}</p>
              <p className={s.riMeta}><span>{r.days}–{r.days + 1} business days</span><b>Delivery by {r.by}</b></p>
            </div>
            <div className={s.rr}>
              <p className={s.amount}>${r.cad.toFixed(2)}</p>
              <p className={s.cur}>CAD</p>
              <p className={s.other}>≈ US${r.usd.toFixed(2)} USD</p>
              {i > 0 && <p className={s.other}>+${(r.cad - RATES[0].cad).toFixed(2)} vs best</p>}
              {i === 0 && booked ? (
                <span className={s.swap}>
                  <span className={`${s.bookBtn} ${s.early}`}>Book</span>
                  <span className={`${s.bookBtn} ${s.bookedBtn} ${s.late}`}>Booked</span>
                  <span className={`${s.labelBtn} ${s.late}`}>Download label (BOL)</span>
                </span>
              ) : (
                <span className={`${s.bookBtn} ${i === 0 && enter ? s.hoverPulse : ''}`} style={{ '--at': 5 }}>Book</span>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function CompareScreen() {
  return <RateSheet enter />;
}

function BookScreen() {
  return (
    <div className={s.bookWrap}>
      <RateSheet booked />
      <div className={s.overlay}>
        <div className={s.modal}>
          <p className={s.modalTitle}>Confirm your booking</p>
          <div className={s.details}>
            <div><span>Carrier</span><b>Polaris, Standard LTL</b></div>
            <div><span>Transit</span><b>6–7 business days</b></div>
            <div><span>Estimated delivery</span><b>Tue, Dec 29</b></div>
            <div className={s.total}><span>Total</span><b>C$968.40 CAD</b></div>
          </div>
          <p className={s.modalSection}>Pickup from <span>Toronto, ON, M9W 5B2, CA</span></p>
          <div className={s.grid2}>
            <Field label="Contact name *" value="Alex Morgan" at={1} />
            <Field label="Street address *" value="286 Attwell Dr" at={2} />
          </div>
          <p className={s.modalSection}>Deliver to <span>Vancouver, BC, V6B 1A1, CA</span></p>
          <div className={s.grid2}>
            <Field label="Recipient name *" value="Sam Lee" at={3} />
            <Field label="Street address *" value="88 W Pender St" at={4} />
          </div>
          <div className={s.modalActions}>
            <span className={s.actionsTotal}>C$968.40</span>
            <span className={s.btnGhost}>Cancel</span>
            <span className={`${s.btn} ${s.btnPress}`} style={{ '--at': 6 }}>Confirm booking</span>
          </div>
        </div>
      </div>
      <div className={s.toast}>
        <span className={s.toastTick} aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
        Booked with Polaris. Bill of lading ready, pickup tomorrow 1–5 pm.
      </div>
    </div>
  );
}

function TrackScreen() {
  const events = [
    ['Delivered', 'Vancouver, BC', 'Tue, Dec 29, 1:32 pm'],
    ['Out for delivery', 'Vancouver, BC', 'Tue, Dec 29, 7:50 am'],
    ['In transit', 'Calgary, AB', 'Sun, Dec 27, 4:10 pm'],
    ['In transit', 'Winnipeg, MB', 'Mon, Dec 21, 6:40 am'],
    ['Picked up', 'Toronto, ON', 'Thu, Dec 17, 2:14 pm'],
  ];
  return (
    <>
      <div className={`${s.card} ${s.cardTight}`}>
        <div className={s.searchRow}>
          <span className={`${s.input} ${s.trackInput}`}><span className={s.typed} style={{ '--at': 0, '--n': 14 }}>IFF-2026-00142</span></span>
          <span className={`${s.btn} ${s.btnPress}`} style={{ '--at': 3 }}>Track</span>
        </div>
      </div>
      <div className={`${s.card} ${s.rise}`} style={{ '--at': 4 }}>
        <div className={s.trackHead}>
          <div>
            <p className={s.trackNum}>IFF-2026-00142</p>
            <p className={s.carrierLine}>Polaris</p>
            <p className={s.routeLine}>Toronto, ON → Vancouver, BC</p>
          </div>
          <span className={s.status}>Delivered</span>
        </div>
        <div className={s.infoGrid}>
          {[['Estimated delivery', 'Tue, Dec 29'], ['Service', 'Standard LTL'], ['Weight', '1,600 lb'], ['Pieces', '2']].map(([k, v]) => (
            <div key={k}><span>{k}</span><b>{v}</b></div>
          ))}
        </div>
        <p className={s.cardTitle}>Tracking history</p>
        <ol className={s.timeline}>
          {events.map(([ev, where, when], i) => (
            <li key={ev + when} className={s.rise} style={{ '--at': 9 - i }}>
              <span className={`${s.tlDot} ${i === 0 ? s.tlDotActive : ''}`} />
              <div><b>{ev}</b><span>{where}</span><time>{when}</time></div>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

const SCREENS = { quote: QuoteScreen, measure: MeasureScreen, compare: CompareScreen, book: BookScreen, track: TrackScreen };

export default function HowItWorks({ start = 0 }) {
  const [step, setStep] = useState(start);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = e => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    if (paused || reduced) return undefined;
    const t = setTimeout(() => setStep(x => (x + 1) % STEPS.length), STEPS[step].ms);
    return () => clearTimeout(t);
  }, [step, paused, reduced]);

  const current = STEPS[step];
  const page = PAGES[current.page];
  const Screen = SCREENS[current.id];
  const playing = !paused && !reduced;

  return (
    <div className={`${s.wrap} ${reduced ? s.still : ''}`}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}>
      <ol className={s.steps}>
        {STEPS.map((st, i) => (
          <li key={st.id}>
            <button type="button" className={`${s.step} ${i === step ? s.stepOn : ''}`} aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}>
              <span className={s.num}>{i + 1}</span>
              <span className={s.stepText}><strong>{st.title}</strong><span>{st.text}</span></span>
              <span className={s.bar} aria-hidden="true">
                {i === step && playing && <span key={step} className={s.progress} style={{ animationDuration: `${st.ms}ms` }} />}
                {i === step && !playing && <span className={s.progressFull} />}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <figure className={s.window} aria-label={`Example of the IFF portal: ${current.title}`}>
        <div className={s.chrome} aria-hidden="true"><i /><i /><i /><span>iffcargo.com{page.href}</span></div>
        <div className={s.app} aria-hidden="true">
          <aside className={s.sidebar}>
            <div className={s.brand}><img src="/logo-white.svg" alt="" /></div>
            <nav className={s.nav}>
              {NAV.map((g, gi) => (
                <div key={gi} className={s.group}>
                  {g.label && <p className={s.groupLabel}>{g.label}</p>}
                  {g.items.map(it => (
                    <span key={it.href} className={`${s.item} ${it.href === page.href ? s.itemOn : ''}`}>{ICONS[it.icon]}{it.label}</span>
                  ))}
                </div>
              ))}
            </nav>
          </aside>
          <div className={s.main}>
            <div className={s.topbar}>
              <span className={s.crumbs}><span>Shipping</span><i>/</i><b>{page.crumb}</b></span>
              <span className={s.user}><span className={s.avatar}>AM</span><span className={s.email}>alex@yourcompany.ca</span></span>
            </div>
            <div className={s.content} key={step}>
              <p className={s.pageTitle}>{page.title}</p>
              <p className={s.pageSub}>{page.sub}</p>
              <Screen />
            </div>
          </div>
        </div>
      </figure>

      <div className={s.foot}>
        <p className={s.caption}>The IFF customer portal, shown with an example shipment. Your rates depend on your shipment and account.</p>
        <div className={s.footActions}>
          <Link href="/register" className={s.btnAmber}>Create a free account</Link>
          <Link href="/quote-request" className={s.btnLine}>Request a quote</Link>
        </div>
      </div>
    </div>
  );
}
