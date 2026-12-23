'use client';
import { useState } from 'react';
import Link from 'next/link';
import s from './Calculators.module.css';
import MeasureDiagram from './MeasureDiagram';

// Shipping calculators. Formulas match the service guides; the freight-class table is the
// same one the portal's pricing engine uses (backend/src/services/pricingEngine.service.js).

const IN_PER_CM = 1 / 2.54;
const LB_PER_KG = 2.20462;
const CUFT_PER_CBM = 35.3147;
const FREIGHT_CLASS_TABLE = [
  [50, 50], [35, 55], [30, 60], [22.5, 65], [15, 70], [13.5, 77.5], [12, 85], [10.5, 92.5],
  [9, 100], [8, 110], [7, 125], [6, 150], [5, 175], [4, 200], [3, 250], [2, 300], [1, 400],
];
// The tiny epsilon stops floating-point error from dropping an exact boundary into the next
// class (48×40×60 in at 900 lb computes as 13.4999… lb/ft³ but is exactly 13.5, class 77.5).
const freightClass = pcf => (FREIGHT_CLASS_TABLE.find(([min]) => pcf + 1e-9 >= min) || [0, 500])[1];

const TOOLS = [
  { id: 'dim', label: 'Dimensional weight', who: 'Courier and parcels', diagram: 'box' },
  { id: 'air', label: 'Air chargeable weight', who: 'Air freight', diagram: 'air' },
  { id: 'cbm', label: 'Volume (CBM)', who: 'Ocean freight', diagram: 'cartons' },
  { id: 'class', label: 'Freight class', who: 'LTL trucking', diagram: 'pallet' },
];

const fmt = (n, d = 1) => (Number.isFinite(n) ? n.toLocaleString('en-CA', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : '–');
const num = v => { const n = parseFloat(v); return n > 0 ? n : 0; };

export function calculate(tool, metric, v) {
  const wtU = metric ? 'kg' : 'lb';
  const L = num(v.l), W = num(v.w), H = num(v.h), WT = num(v.wt), Q = Math.max(1, Math.floor(num(v.qty)) || 1);
  // Everything in both systems, from whatever the user typed.
  const inch = x => (metric ? x * IN_PER_CM : x);
  const cm = x => (metric ? x : x / IN_PER_CM);
  const lb = x => (metric ? x * LB_PER_KG : x);
  const kg = x => (metric ? x : x / LB_PER_KG);
  const ready = L && W && H;

  let result = null;
  if (ready) {
    if (tool === 'dim') {
      // Courier: each dimension to the nearest whole unit, then L×W×H ÷ 139 (in, lb) or ÷ 5,000
      // (cm, kg); billed on the greater of that and the actual weight, rounded up to the next
      // whole lb or kg, per box.
      const r = x => Math.max(1, Math.round(x));
      const dim = metric ? (r(L) * r(W) * r(H)) / 5000 : (r(L) * r(W) * r(H)) / 139;
      const perBox = Math.ceil(Math.max(dim, WT));
      const total = perBox * Q;
      const other = metric ? total * LB_PER_KG : total / LB_PER_KG;
      const bySize = WT && dim > WT;
      result = {
        main: `${fmt(total, 0)} ${wtU}`,
        mainLabel: `Billable weight${Q > 1 ? ` for ${Q} boxes` : ''}`,
        rows: [
          ['Dimensional weight (per box)', `${fmt(dim)} ${wtU}`],
          ['Actual weight (per box)', WT ? `${fmt(WT)} ${wtU}` : 'Enter the weight'],
          ['Billable weight (per box)', `${fmt(perBox, 0)} ${wtU}`],
          ['Billable weight (total)', `${fmt(total, 0)} ${wtU}  (about ${fmt(other, metric ? 0 : 1)} ${metric ? 'lb' : 'kg'})`],
        ],
        note: bySize ? 'Charged by size: the box is light for its volume.' : WT ? 'Charged by actual weight.' : 'Add the weight to see which one applies. Carrier divisors vary slightly; your live quote uses each carrier’s own.',
      };
    } else if (tool === 'air') {
      // Air (IATA): L×W×H ÷ 6,000 (cm, kg) or ÷ 166 (in, lb) for the whole shipment; chargeable is
      // the greater of volumetric and actual, rounded up to the next 0.5 kg (or whole lb).
      const vol = metric ? (L * W * H) / 6000 : (L * W * H) / 166;
      const totVol = vol * Q, totAct = WT * Q;
      const ch = metric ? Math.ceil(Math.max(totVol, totAct) * 2) / 2 : Math.ceil(Math.max(totVol, totAct));
      const other = metric ? ch * LB_PER_KG : ch / LB_PER_KG;
      result = {
        main: `${fmt(ch)} ${wtU}`,
        mainLabel: `Chargeable weight${Q > 1 ? ` for ${Q} pieces` : ''}`,
        rows: [
          ['Volumetric weight (total)', `${fmt(totVol)} ${wtU}`],
          ['Actual weight (total)', WT ? `${fmt(totAct)} ${wtU}` : 'Enter the weight'],
          ['Chargeable weight', `${fmt(ch)} ${wtU}  (about ${fmt(other, metric ? 0 : 1)} ${metric ? 'lb' : 'kg'})`],
        ],
        note: WT && totVol > totAct ? 'Charged by volume: the shipment is light for its size.' : WT ? 'Charged by actual weight.' : `Airlines round the chargeable weight up to the next ${metric ? '0.5 kg' : 'pound'}.`,
      };
    } else if (tool === 'cbm') {
      const cbm = (cm(L) * cm(W) * cm(H)) / 1e6 * Q;
      const cuft = cbm * CUFT_PER_CBM;
      const tonnes = kg(WT) * Q / 1000;
      // LCL is charged per revenue ton: the greater of CBM and metric tonnes, minimum 1.
      const wm = Math.max(cbm, tonnes, 1);
      const fill = c => Math.min(999, (cbm / c) * 100);
      result = {
        main: `${fmt(cbm, 2)} CBM`,
        mainLabel: `Total volume${Q > 1 ? ` of ${Q} pieces` : ''}`,
        rows: [
          ['Cubic feet', `${fmt(cuft, 1)} ft³`],
          ['Total weight', WT ? `${fmt(kg(WT) * Q, 0)} kg  /  ${fmt(lb(WT) * Q, 0)} lb` : 'Add the weight per piece'],
          ['LCL charged on (weight or measure, minimum 1)', WT ? `${fmt(wm, 2)} ${wm === tonnes && tonnes > cbm ? 'tonnes' : 'CBM'}` : 'Add the weight per piece'],
          ['20 ft container (about 33 CBM)', `${fmt(fill(33), 0)}% full`],
          ['40 ft container (about 67 CBM)', `${fmt(fill(67), 0)}% full`],
          ['40 ft high-cube (about 76 CBM)', `${fmt(fill(76), 0)}% full`],
        ],
        note: cbm >= 15 ? 'At this volume a full container (FCL) is often worth comparing. In practice about 25–28 CBM fits in a 20 ft and 55–58 CBM in a 40 ft.' : 'Below about 15 CBM, LCL is usually the economical choice.',
      };
    } else if (tool === 'class') {
      const cuft = (inch(L) * inch(W) * inch(H)) / 1728 * Q;
      const totalLb = lb(WT) * Q;
      const pcf = cuft ? totalLb / cuft : 0;
      result = WT ? {
        main: `Class ${freightClass(pcf)}`,
        mainLabel: 'Estimated freight class',
        rows: [
          ['Density', `${fmt(pcf, 2)} lb/ft³  /  ${fmt(pcf * 16.0185, 0)} kg/m³`],
          ['Total volume', `${fmt(cuft, 1)} ft³  /  ${fmt(cuft / CUFT_PER_CBM, 2)} CBM`],
          ['Total weight', `${fmt(totalLb, 0)} lb  /  ${fmt(totalLb / LB_PER_KG, 0)} kg`],
        ],
        note: 'Density-based estimate, measured with the pallet included. Some goods have a fixed NMFC class regardless of density; the carrier makes the final call.',
      } : null;
    }
  }
  return result;
}

export default function Calculators() {
  const [tool, setTool] = useState('dim');
  const [metric, setMetric] = useState(false);
  const [v, setV] = useState({ l: '', w: '', h: '', wt: '', qty: '1' });
  const set = k => e => setV(x => ({ ...x, [k]: e.target.value }));

  const lenU = metric ? 'cm' : 'in';
  const wtU = metric ? 'kg' : 'lb';
  const result = calculate(tool, metric, v);

  const current = TOOLS.find(t => t.id === tool);
  const pieceWord = tool === 'class' ? 'Pallets' : tool === 'cbm' ? 'Pieces' : tool === 'air' ? 'Pieces' : 'Boxes';

  return (
    <div className={s.wrap}>
      <div className={s.tabs} role="tablist" aria-label="Calculator">
        {TOOLS.map(t => (
          <button key={t.id} type="button" role="tab" aria-selected={tool === t.id} className={`${s.tab} ${tool === t.id ? s.tabActive : ''}`} onClick={() => setTool(t.id)}>
            <strong>{t.label}</strong><span>{t.who}</span>
          </button>
        ))}
      </div>

      <div className={s.panel} role="tabpanel">
        <div className={s.inputs}>
          <div className={s.unitRow}>
            <h2>{current.label}</h2>
            <div className={s.units} role="radiogroup" aria-label="Units">
              <button type="button" role="radio" aria-checked={!metric} className={!metric ? s.unitOn : ''} onClick={() => setMetric(false)}>Imperial (in, lb)</button>
              <button type="button" role="radio" aria-checked={metric} className={metric ? s.unitOn : ''} onClick={() => setMetric(true)}>Metric (cm, kg)</button>
            </div>
          </div>
          <div className={s.fields}>
            {[['l', 'Length'], ['w', 'Width'], ['h', tool === 'class' ? 'Height incl. pallet' : 'Height']].map(([k, lab]) => (
              <label key={k} className={s.field}>
                <span>{lab} ({lenU})</span>
                <input type="number" min="0" step="any" inputMode="decimal" value={v[k]} onChange={set(k)} />
              </label>
            ))}
            <label className={s.field}>
              <span>Weight per {tool === 'class' ? 'pallet' : 'piece'} ({wtU})</span>
              <input type="number" min="0" step="any" inputMode="decimal" value={v.wt} onChange={set('wt')} />
            </label>
            <label className={s.field}>
              <span>{pieceWord}</span>
              <input type="number" min="1" step="1" inputMode="numeric" value={v.qty} onChange={set('qty')} />
            </label>
          </div>
          <MeasureDiagram kind={current.diagram} />
        </div>

        <div className={s.result} aria-live="polite">
          {result ? (
            <>
              <p className={s.resultLabel}>{result.mainLabel}</p>
              <p className={s.resultMain}>{result.main}</p>
              <dl className={s.rows}>
                {result.rows.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}
              </dl>
              <p className={s.note}>{result.note}</p>
            </>
          ) : (
            <p className={s.empty}>Enter the length, width and height{tool === 'class' ? ', and the weight' : ''} to see the result.</p>
          )}
          <div className={s.resultCta}>
            <Link href="/register" className={s.btnAmber}>Get live rates</Link>
            <Link href="/quote-request" className={s.btnLine}>Request a quote</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
