'use client';
import Link from 'next/link';
import s from './Site.module.css';

const pin = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
  </svg>
);

// Header shared by every public page (home, guest quote, tracking, sign-in), so the logo,
// type and links are identical everywhere. Section links point at the home page.
// `flat` gives a plain white header that scrolls away with the page (home page).
export default function SiteHeader({ minimal = false, flat = false }) {
  return (
    <header className={`${s.header} ${flat ? s.headerStatic : ''}`}>
      <div className={s.headerInner}>
        <Link href="/" className={s.brand} aria-label="International Freight Forwarders home">
          <img src="/logo.svg" alt="" />
          <span className={s.brandName}>International Freight Forwarders</span>
        </Link>
        {!minimal && (
          <nav className={s.navLinks} aria-label="Site">
            <Link href="/#about">About</Link>
            <Link href="/#services">Services</Link>
            <Link href="/#faq">FAQ</Link>
            <Link href="/#contact">Contact</Link>
            <Link href="/tools">Calculators</Link>
          </nav>
        )}
        <div className={s.navCta}>
          {!minimal && <Link href="/track" className={s.navTrack}>{pin}Track a shipment</Link>}
          <Link href="/login" className={s.btnSignIn}>Sign in</Link>
        </div>
      </div>
    </header>
  );
}
