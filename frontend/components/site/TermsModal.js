'use client';
import { useEffect, useId, useRef, useState } from 'react';
import s from './TermsModal.module.css';
import LegalDocument from './LegalDocument';
import { TERMS } from '@/lib/legal';

// Legal pop-up (Terms by default, or the Privacy Policy via `doc`). With `onAgree`, the
// "I agree" button stays disabled until the reader has scrolled to the end; without it the
// pop-up is read-only and only has Close.
export default function TermsModal({ open, onAgree, onClose, doc = TERMS }) {
  const ref = useRef(null);
  const bodyRef = useRef(null);
  const [atEnd, setAtEnd] = useState(false);
  const titleId = `legal-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) { setAtEnd(false); dlg.showModal(); if (bodyRef.current) bodyRef.current.scrollTop = 0; }
    if (!open && dlg.open) dlg.close();
  }, [open]);

  function onScroll(e) {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setAtEnd(true);
  }

  return (
    <dialog ref={ref} className={s.dialog} aria-labelledby={titleId} onClose={onClose}
      onClick={e => { if (e.target === ref.current) onClose(); }}>
      <div className={s.panel}>
        <div className={s.head}>
          <h2 id={titleId}>{doc.title}</h2>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div className={s.body} ref={bodyRef} onScroll={onScroll} tabIndex={0}>
          <LegalDocument doc={doc} compact />
        </div>
        <div className={s.foot}>
          {onAgree ? (
            <>
              <span className={s.hint} aria-live="polite">{atEnd ? 'Thanks for reading.' : 'Scroll to the end to continue.'}</span>
              <button type="button" className={s.btnGhost} onClick={onClose}>Close</button>
              <button type="button" className={s.btnPrimary} disabled={!atEnd} onClick={onAgree}>I agree</button>
            </>
          ) : (
            <>
              <span className={s.hint} />
              <button type="button" className={s.btnPrimary} onClick={onClose}>Close</button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
