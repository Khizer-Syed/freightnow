'use client';
import { useState } from 'react';
import s from './ConsentChecks.module.css';
import TermsModal from './TermsModal';
import { PRIVACY } from '@/lib/legal';

// Terms (required) and marketing emails (optional, CASL: unchecked by default, plain wording,
// unsubscribe mentioned). The terms box is ticked only through the pop-up, after the reader has
// scrolled to the end and pressed "I agree". Used on the guest quote and contact forms.
export default function ConsentChecks({ idPrefix, terms, marketing, onTerms, onMarketing, error }) {
  const [open, setOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  return (
    <div className={s.wrap}>
      <div className={s.check}>
        <input id={`${idPrefix}-terms`} type="checkbox" checked={terms} aria-invalid={!!error}
          onChange={e => (e.target.checked ? setOpen(true) : onTerms(false))} />
        <label htmlFor={`${idPrefix}-terms`}>
          I have read and agree to IFF&apos;s{' '}
          <button type="button" className={s.linkBtn} onClick={() => setOpen(true)}>Terms and Conditions</button>
          {' '}<span className={s.req}>*</span>
        </label>
      </div>
      {!terms && <span className={s.note}>Opens the terms to read; tick is added when you press “I agree”.</span>}
      {error && <span className={s.err} role="alert">{error}</span>}
      <div className={s.check}>
        <input id={`${idPrefix}-marketing`} type="checkbox" checked={marketing} onChange={e => onMarketing(e.target.checked)} />
        <label htmlFor={`${idPrefix}-marketing`}>Email me news, service updates and offers from IFF (optional). You can unsubscribe at any time. See our{' '}<button type="button" className={s.linkBtn} onClick={() => setPrivacyOpen(true)}>Privacy Policy</button>.</label>
      </div>
      <TermsModal open={open} onClose={() => setOpen(false)} onAgree={() => { onTerms(true); setOpen(false); }} />
      <TermsModal open={privacyOpen} doc={PRIVACY} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
