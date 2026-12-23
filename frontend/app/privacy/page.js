import PublicPage from '@/components/site/PublicPage';
import LegalDocument from '@/components/site/LegalDocument';
import { PRIVACY } from '@/lib/legal';
import s from '../terms/page.module.css';

export const metadata = { title: 'Privacy Policy | International Freight Forwarders' };

export default function PrivacyPage() {
  return (
    <PublicPage crumbs={[{ label: 'Privacy Policy' }]} title={PRIVACY.title} showTalk={false}>
      <div className={s.card}><LegalDocument doc={PRIVACY} /></div>
    </PublicPage>
  );
}
