'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import s from './ServiceModal.module.css';
import MeasureDiagram from './MeasureDiagram';

// "Learn more" panel for one service, in a native <dialog> (focus is kept inside, Escape
// closes, the page behind can't be scrolled or clicked).
export default function ServiceModal({ service, icon, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (service && !dlg.open) dlg.showModal();
    if (!service && dlg.open) dlg.close();
  }, [service]);

  useEffect(() => {
    document.body.style.overflow = service ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [service]);

  return (
    <dialog
      ref={ref}
      className={s.dialog}
      aria-labelledby="service-title"
      onClose={onClose}
      onClick={e => { if (e.target === ref.current) onClose(); }}
    >
      {service && (
        <div className={s.panel}>
          <div className={s.head}>
            <span className={s.icon}>{icon}</span>
            <div>
              <p className={s.kind}>{service.instant ? 'Instant online rates' : 'Priced by IFF'}</p>
              <h2 id="service-title">{service.title}</h2>
            </div>
            <button type="button" className={s.close} onClick={onClose} aria-label="Close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>

          <div className={s.body}>
            <section>
              <h3>What it is</h3>
              <p>{service.what}</p>
            </section>
            <div className={s.cols}>
              <section>
                <h3>What we offer</h3>
                <ul className={s.list}>{service.offers.map(o => <li key={o}>{o}</li>)}</ul>
              </section>
              <section>
                <h3>Why choose it</h3>
                <ul className={`${s.list} ${s.listPlus}`}>{service.advantages.map(o => <li key={o}>{o}</li>)}</ul>
              </section>
            </div>
            <section className={s.guide}>
              <h3>How to measure and prepare</h3>
              <div className={s.guideGrid}>
                <MeasureDiagram kind={service.diagram} />
                <ol>{service.measure.map(o => <li key={o}>{o}</li>)}</ol>
              </div>
            </section>
          </div>

          <div className={s.foot}>
            <Link href={service.cta.href} className={s.btnPrimary}>{service.cta.label}</Link>
            <a href="tel:+14167984151" className={s.btnGhost}>Call 416 798 4151</a>
            <Link href={`/services/${service.id}`} className={s.moreLink}>See full details</Link>
          </div>
        </div>
      )}
    </dialog>
  );
}
