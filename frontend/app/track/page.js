'use client';
import Link from 'next/link';
import TrackPage from '../portal/track/page';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import s from './page.module.css';

// Public tracking: the same tracker as the portal, without signing in (the tracking API is public).
export default function PublicTrackPage() {
  return (
    <div className={s.page}>
      <SiteHeader />
      <section className={s.banner}>
        <div className={s.bannerInner}>
          <h1>Track a shipment</h1>
          <p>Enter the IFF or carrier tracking number from your booking confirmation or label. No sign-in needed. <Link href="/login">Sign in</Link> to see all your shipments at once.</p>
        </div>
      </section>
      <main className={s.main}>
        <TrackPage />
      </main>
      <SiteFooter showTalk={false} />
    </div>
  );
}
