import Link from 'next/link';
import { notFound } from 'next/navigation';
import PublicPage from '@/components/site/PublicPage';
import MeasureDiagram from '@/components/site/MeasureDiagram';
import { SERVICES } from '@/components/site/services';
import { ICONS } from '@/components/site/icons';
import s from './page.module.css';

// One page per service (same content as the home page "Learn more" panels), so each service
// has its own address that search engines and customers can find and share.
export function generateStaticParams() {
  return SERVICES.map(sv => ({ slug: sv.id }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const sv = SERVICES.find(x => x.id === slug);
  return sv ? { title: `${sv.title} | International Freight Forwarders`, description: sv.summary } : {};
}

export default async function ServicePage({ params }) {
  const { slug } = await params;
  const sv = SERVICES.find(x => x.id === slug);
  if (!sv) notFound();
  const others = SERVICES.filter(x => x.id !== sv.id);

  return (
    <PublicPage wide image={`/images/services/${sv.id}.jpg`} crumbs={[{ label: 'Services', href: '/#services' }, { label: sv.title }]}
      kicker={sv.instant ? 'Instant online rates' : 'Priced by IFF'} title={sv.title} intro={sv.summary}>
      <div className={s.layout}>
        <article className={s.content}>
          <section className={s.block}>
            <h2>What it is</h2>
            <p className={s.lead}>{sv.what}</p>
          </section>
          <div className={s.cols}>
            <section className={s.block}>
              <h2>What we offer</h2>
              <ul className={s.list}>{sv.offers.map(o => <li key={o}>{o}</li>)}</ul>
            </section>
            <section className={s.block}>
              <h2>Why choose it</h2>
              <ul className={`${s.list} ${s.listAmber}`}>{sv.advantages.map(o => <li key={o}>{o}</li>)}</ul>
            </section>
          </div>
          <section className={`${s.block} ${s.guide}`}>
            <h2>How to measure and prepare</h2>
            <div className={s.guideGrid}>
              <MeasureDiagram kind={sv.diagram} />
              <ol>{sv.measure.map(o => <li key={o}>{o}</li>)}</ol>
            </div>
          </section>
        </article>

        <aside className={s.aside}>
          <div className={s.card}>
            <span className={s.cardIcon}>{ICONS[sv.icon]}</span>
            <h2>{sv.instant ? 'Get a price now' : 'Get a quote from our team'}</h2>
            <p>{sv.instant ? 'Compare live carrier rates and book online with a free account.' : 'Tell us about your shipment and an IFF specialist will come back with a price.'}</p>
            <Link href={sv.cta.href} className={s.btnPrimary}>{sv.cta.label}</Link>
            <a href="tel:+14167984151" className={s.btnGhost}>{ICONS.phone}416 798 4151</a>
          </div>
          <div className={s.links}>
            <Link href="/tools">{ICONS.calc}<span><strong>Shipping calculators</strong>Dimensional weight, CBM and freight class</span></Link>
            <Link href="/documents">{ICONS.file}<span><strong>Documents and forms</strong>What to prepare for customs and carriers</span></Link>
          </div>
        </aside>
      </div>

      <section className={s.others}>
        <h2>Other services</h2>
        <div className={s.otherGrid}>
          {others.map(o => (
            <Link key={o.id} href={`/services/${o.id}`} className={s.other}>
              <span className={s.otherIcon}>{ICONS[o.icon]}</span>
              <strong>{o.title}</strong>
              <span>{o.summary}</span>
            </Link>
          ))}
        </div>
      </section>
    </PublicPage>
  );
}
