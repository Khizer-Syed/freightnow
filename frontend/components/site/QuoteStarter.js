'use client';
import { useState } from 'react';
import Link from 'next/link';
import s from './QuoteStarter.module.css';

// Home page quote form in three steps: route, size and weight, then a summary that sends the
// visitor to instant rates (envelope, parcel, LTL) or to the guest request form for IFF to price.
const TYPES = [
  { value: 'envelope', label: 'Envelope' },
  { value: 'parcel', label: 'Parcel' },
  { value: 'trucking', label: 'Trucking' },
  { value: 'air', label: 'Air freight' },
  { value: 'ocean', label: 'Ocean freight' },
];
const TRUCK = [{ value: 'ltl', label: 'LTL freight' }, { value: 'ftl', label: 'FTL / PTL' }];

const EMPTY = { type: 'envelope', from: '', to: '', pieces: '1', weight: '', length: '', width: '', height: '', commodity: '', truck: 'ltl' };

function guestParams(q) {
  const base = {
    envelope: { type: 'envelope' },
    parcel: { type: 'parcel' },
    trucking: { type: 'freight', mode: 'land', volume: q.truck },
    air: { type: 'air', mode: 'air' },
    ocean: { type: 'ocean', mode: 'ocean' },
  }[q.type];
  const fields = { from: q.from, to: q.to, ...base, unit: 'metric', pieces: q.pieces, weight: q.weight, length: q.length, width: q.width, height: q.height, commodity: q.commodity };
  return new URLSearchParams(Object.entries(fields).filter(([, v]) => v && String(v).trim())).toString();
}

export default function QuoteStarter() {
  const [step, setStep] = useState(1);
  const [q, setQ] = useState(EMPTY);
  const set = field => e => setQ(prev => ({ ...prev, [field]: e.target.value }));

  // Native validation messages, only for the fields on the current step.
  function next(e) {
    const page = e.currentTarget.closest('[data-step]');
    const fields = [...page.querySelectorAll('input:not([type=radio]), select')];
    if (fields.every(f => f.reportValidity())) setStep(step + 1);
  }

  const service = q.type === 'trucking' ? TRUCK.find(t => t.value === q.truck).label : TYPES.find(t => t.value === q.type).label;
  const instant = q.type === 'envelope' || q.type === 'parcel' || (q.type === 'trucking' && q.truck === 'ltl');
  const guestHref = `/quote-request?${guestParams(q)}`;
  const dims = [q.length, q.width, q.height].every(Boolean) ? `${q.length} × ${q.width} × ${q.height} cm` : null;

  return (
    <section className={s.quote} aria-labelledby="qs-title">
      <div className={s.head}>
        <h2 id="qs-title">Get a shipping quote</h2>
        <span aria-live="polite" className={s.step}>Step {step} of 3</span>
      </div>

      <form onSubmit={e => e.preventDefault()}>
        {step === 1 && (
          <div data-step="1">
            <fieldset className={s.types}>
              <legend className="sr-only">Shipment type</legend>
              {TYPES.map(t => (
                <label key={t.value}>
                  <input type="radio" name="qs-type" value={t.value} checked={q.type === t.value} onChange={set('type')} />
                  <span>{t.label}</span>
                </label>
              ))}
            </fieldset>
            <div className={s.fields}>
              <label>Origin<input required autoComplete="off" placeholder="City or postal code" value={q.from} onChange={set('from')} /></label>
              <label>Destination<input required autoComplete="off" placeholder="City or postal code" value={q.to} onChange={set('to')} /></label>
            </div>
            <div className={s.bottom}>
              <span className={s.note}>Live rates need a free account, no card needed to quote.</span>
              <button type="button" className={s.next} onClick={next}>Continue</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div data-step="2">
            <p className={s.intro}>Tell us about the size and weight of your shipment.</p>
            <div className={s.fields}>
              <label>Number of pieces<input type="number" min="1" required value={q.pieces} onChange={set('pieces')} /></label>
              <label>Weight per piece (kg)<input type="number" min="0.01" step="any" required placeholder="0.0" value={q.weight} onChange={set('weight')} /></label>
              <label>Length (cm)<input type="number" min="0.1" step="any" placeholder="Length" value={q.length} onChange={set('length')} /></label>
              <label>Width (cm)<input type="number" min="0.1" step="any" placeholder="Width" value={q.width} onChange={set('width')} /></label>
              <label>Height (cm)<input type="number" min="0.1" step="any" placeholder="Height" value={q.height} onChange={set('height')} /></label>
              <label>Commodity<input placeholder="What are you shipping?" value={q.commodity} onChange={set('commodity')} /></label>
              {q.type === 'trucking' && (
                <label>Truck service
                  <select value={q.truck} onChange={set('truck')}>
                    {TRUCK.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </label>
              )}
            </div>
            <div className={s.actions}>
              <button type="button" className={s.back} onClick={() => setStep(1)}>Back</button>
              <button type="button" className={s.next} onClick={next}>Continue to quote options</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div data-step="3">
            <p className={s.intro}>Review your shipment and choose how to get a quote.</p>
            <dl className={s.review}>
              <div><dt>Route</dt><dd>{q.from} to {q.to}</dd></div>
              <div><dt>Service</dt><dd>{service}</dd></div>
              <div><dt>Pieces</dt><dd>{q.pieces} at {q.weight} kg each{dims ? `, ${dims}` : ''}</dd></div>
              {q.commodity && <div><dt>Commodity</dt><dd>{q.commodity}</dd></div>}
            </dl>
            <div className={s.actions}>
              <button type="button" className={s.back} onClick={() => setStep(2)}>Back</button>
              <Link href={instant ? '/register' : guestHref} className={s.next}>
                {instant ? 'Compare live rates' : 'Request a quote from IFF'}
              </Link>
            </div>
          </div>
        )}
      </form>

      {/* Always offer the no-account route, like the tear-off stub on the old quote card */}
      {!(step === 3 && !instant) && (
        <p className={s.guest}>
          <span>No account?</span> <Link href={guestHref}>Get a quote from our team</Link>
        </p>
      )}
    </section>
  );
}
