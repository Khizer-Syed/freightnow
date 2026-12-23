import PublicPage from '@/components/site/PublicPage';
import LegalDocument from '@/components/site/LegalDocument';
import { TERMS } from '@/lib/legal';
import s from './page.module.css';

export const metadata = { title: 'Terms and Conditions | International Freight Forwarders' };

export default function TermsPage() {
  return (
    <PublicPage crumbs={[{ label: 'Terms and Conditions' }]} title={TERMS.title} showTalk={false}>
      <div className={s.card}><LegalDocument doc={TERMS} /></div>
    </PublicPage>
  );
}
