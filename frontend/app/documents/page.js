import Link from 'next/link';
import PublicPage from '@/components/site/PublicPage';
import { ICONS } from '@/components/site/icons';
import s from './page.module.css';

export const metadata = {
  title: 'Documents and forms | International Freight Forwarders',
  description: 'Forms and checklists for shipping from and into Canada: commercial invoice, CUSMA, customs agency agreement and more.',
};

// Forms IFF will publish. `file` is the download once IFF supplies it; until then the row
// shows "File to come". Keep wording factual: these are the documents, not legal advice.
const FORMS = {
  export: [
    { name: 'Commercial invoice (template)', what: 'Seller, buyer, description, quantity, value and currency for each item.', file: null },
    { name: 'Packing list (template)', what: 'What is in each carton or pallet, with weights and dimensions.', file: null },
    { name: 'CUSMA certification of origin', what: 'Lets qualifying goods enter the US or Mexico duty-free.', file: null },
    { name: 'Shipper’s letter of instruction', what: 'Your instructions to IFF for an air or ocean export.', file: null },
    { name: 'Dangerous goods declaration', what: 'Required for regulated dangerous goods by air, sea or road.', file: null },
  ],
  import: [
    { name: 'Customs agency agreement', what: 'Authorises IFF to clear goods through Canadian customs on your behalf.', file: null },
    { name: 'Canada Customs Invoice (CI1)', what: 'Can be used in place of a commercial invoice for imports into Canada.', file: null },
    { name: 'CUSMA certification of origin', what: 'Claims duty-free treatment for qualifying goods from the US or Mexico.', file: null },
    { name: 'Import account set-up form', what: 'The details IFF needs to open your import file (business number, contacts, billing).', file: null },
  ],
};

const CHECKLIST = [
  { shipment: 'Courier, within Canada', docs: ['Shipping label (printed from the portal)'] },
  { shipment: 'Courier, to the US or overseas', docs: ['Shipping label', 'Commercial invoice with HS codes and country of origin', 'CUSMA certification if claiming duty-free treatment'] },
  { shipment: 'LTL or FTL, within Canada', docs: ['Bill of lading (generated when you book)'] },
  { shipment: 'LTL or FTL, Canada to the US', docs: ['Bill of lading', 'Commercial invoice', 'CUSMA certification if applicable', 'PAPS (US) customs pre-clearance number, arranged by IFF'] },
  { shipment: 'LTL or FTL, US to Canada', docs: ['Bill of lading', 'Commercial invoice or CI1', 'PARS (Canada) customs pre-clearance number, arranged by IFF', 'Customs agency agreement if IFF clears the goods'] },
  { shipment: 'Air freight', docs: ['Air waybill (issued by IFF)', 'Commercial invoice and packing list', 'Dangerous goods declaration if applicable', 'Export declaration (CERS) for most exports over CAD 2,000 going outside the US'] },
  { shipment: 'Ocean freight', docs: ['Bill of lading (issued by the carrier or IFF)', 'Commercial invoice and packing list', 'Export declaration (CERS) where required', 'ISF (10+2) filing for shipments into the US'] },
];

function FormList({ items }) {
  return (
    <ul className={s.forms}>
      {items.map(f => (
        <li key={f.name}>
          <span className={s.formIcon}>{ICONS.file}</span>
          <div className={s.formText}><strong>{f.name}</strong><span>{f.what}</span></div>
          {f.file
            ? <a href={f.file} className={s.download} download>{ICONS.download}Download</a>
            : <span className={s.pending}>File to come</span>}
        </li>
      ))}
    </ul>
  );
}

export default function DocumentsPage() {
  return (
    <PublicPage wide crumbs={[{ label: 'Documents and forms' }]} kicker="Resources" title="Documents and forms"
      intro="The forms and paperwork you may need to ship with IFF, and a quick checklist of what each type of shipment requires.">
      <div className={s.grid}>
        <section className={s.card}>
          <h2>Exporting from Canada</h2>
          <FormList items={FORMS.export} />
        </section>
        <section className={s.card}>
          <h2>Importing into Canada</h2>
          <FormList items={FORMS.import} />
        </section>
      </div>

      <section className={`${s.card} ${s.checkCard}`}>
        <h2>What each shipment needs</h2>
        <p className={s.sub}>A guide to the usual documents. Requirements depend on the goods and the countries involved; our team will confirm for your shipment.</p>
        <div className={s.table} role="table" aria-label="Documents by shipment type">
          <div className={`${s.row} ${s.headRow}`} role="row">
            <span role="columnheader">Shipment</span><span role="columnheader">Documents</span>
          </div>
          {CHECKLIST.map(r => (
            <div key={r.shipment} className={s.row} role="row">
              <span role="cell" className={s.shipment}>{r.shipment}</span>
              <ul role="cell" className={s.docs}>{r.docs.map(d => <li key={d}>{d}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <div className={s.grid}>
        <section className={s.card}>
          <h2>Terms and policies</h2>
          <ul className={s.policyLinks}>
            <li><Link href="/terms">Terms and Conditions</Link><span>Platform terms and trading conditions</span></li>
            <li><Link href="/privacy">Privacy Policy</Link><span>How we handle your personal information</span></li>
          </ul>
        </section>
        <section className={`${s.card} ${s.help}`}>
          <h2>Not sure what you need?</h2>
          <p>Tell us what you are shipping and where, and we will tell you which documents to prepare.</p>
          <div className={s.helpActions}>
            <Link href="/#contact" className={s.btnPrimary}>Ask our team</Link>
            <a href="tel:+14167984151" className={s.btnGhost}>416 798 4151</a>
          </div>
        </section>
      </div>
    </PublicPage>
  );
}
