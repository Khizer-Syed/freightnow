import Link from 'next/link';
import s from './Site.module.css';
import { FEDEX_DISCLAIMER } from '@/lib/fedexCompliance';

const ic = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const PHONE = <svg {...ic}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>;
const MAIL = <svg {...ic}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 6-10 7L2 6" /></svg>;
const PIN = <svg {...ic}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>;

// Footer shared by the public pages: a "ready to ship" band with the ways to reach IFF, then
// the site links and the legal line.
export default function SiteFooter({ showTalk = true }) {
  return (
    <footer className={s.footer}>
      <div className={s.container}>
        {showTalk && (
          <div className={s.cta}>
            <div className={s.ctaText}>
              <h2>Ready to ship?</h2>
              <p>Compare live carrier rates online, or talk it through with a freight specialist.</p>
            </div>
            <div className={s.ctaActions}>
              <Link href="/register" className={s.btnAmber}>Get instant rates</Link>
              <Link href="/quote-request" className={s.btnLine}>Request a quote</Link>
            </div>
          </div>
        )}

        <ul className={s.reach}>
          <li>
            <span className={s.reachIcon}>{PHONE}</span>
            <div><span className={s.reachLabel}>Call us</span><a href="tel:+14167984151">416 798 4151</a><span className={s.reachMeta}>Toll free <a href="tel:+18777984151">1 877 798 4151</a></span></div>
          </li>
          <li>
            <span className={s.reachIcon}>{MAIL}</span>
            <div><span className={s.reachLabel}>Email</span><a href="mailto:info@iffcargo.com">info@iffcargo.com</a><span className={s.reachMeta}>Monday to Friday, 9 a.m. to 5 p.m.</span></div>
          </li>
          <li>
            <span className={s.reachIcon}>{PIN}</span>
            <div><span className={s.reachLabel}>Visit</span><span className={s.reachMain}>286 Attwell Drive, Unit 16</span><span className={s.reachMeta}>Toronto, ON M9W 5B2</span></div>
          </li>
        </ul>

        <div className={s.footerGrid}>
          <div className={s.footerAbout}>
            <h4>International Freight Forwarders</h4>
            <p>Courier, trucking, air, ocean and customs clearance from Toronto since 1993.</p>
          </div>
          <div className={s.footerCol}>
            <h4>Company</h4>
            <Link href="/#about">About</Link>
            <Link href="/#faq">FAQ</Link>
            <Link href="/#contact">Contact</Link>
            <Link href="/documents">Documents and forms</Link>
            <Link href="/tools">Shipping calculators</Link>
            <Link href="/terms">Terms and Conditions</Link>
            <Link href="/privacy">Privacy Policy</Link>
          </div>
          <div className={s.footerCol}>
            <h4>Services</h4>
            <Link href="/services/courier">Courier and packages</Link>
            <Link href="/services/trucking">LTL and FTL trucking</Link>
            <Link href="/services/air">Air freight</Link>
            <Link href="/services/ocean">Ocean freight</Link>
            <Link href="/services/customs">Customs clearance</Link>
            <Link href="/services/insurance-drayage">Insurance and drayage</Link>
          </div>
          <div className={s.footerCol}>
            <h4>Portal</h4>
            <Link href="/register">Create account</Link>
            <Link href="/login">Sign in</Link>
            <Link href="/track">Track a shipment</Link>
            <Link href="/quote-request">Get a quote</Link>
          </div>
        </div>

        <div className={s.footerBottom}>
          <span>&copy; 2026 International Freight Forwarders. All rights reserved.</span>
          <span>{FEDEX_DISCLAIMER}</span>
        </div>
      </div>
    </footer>
  );
}
