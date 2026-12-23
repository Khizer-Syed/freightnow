import s from './LegalDocument.module.css';
import { DRAFT_NOTICE, LAST_UPDATED } from '@/lib/legal';

// Renders a legal document from lib/legal.js (page or pop-up), with the draft notice on top.
export default function LegalDocument({ doc, compact = false }) {
  return (
    <div className={`${s.doc} ${compact ? s.compact : ''}`}>
      <p className={s.draft} role="note"><strong>Draft.</strong> {DRAFT_NOTICE}</p>
      <p className={s.updated}>Last updated: {LAST_UPDATED}</p>
      <p className={s.intro}>{doc.intro}</p>
      {doc.parts.map(part => (
        <section key={part.title || 'main'} className={s.part}>
          {part.title && <h2>{part.title}</h2>}
          {part.sections.map(sec => (
            <div key={sec.heading || sec.body[0].slice(0, 30)} className={s.section}>
              {sec.heading && <h3>{sec.heading}</h3>}
              {sec.body.map(p => <p key={p.slice(0, 40)}>{p}</p>)}
            </div>
          ))}
        </section>
      ))}
      <p className={s.contact}>{doc.contact}</p>
    </div>
  );
}
