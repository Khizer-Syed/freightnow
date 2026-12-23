'use client';
import { useState } from 'react';
import Link from 'next/link';
import s from './page.module.css';
import { API_URL } from '@/lib/api';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import ServiceModal from '@/components/site/ServiceModal';
import { SERVICES } from '@/components/site/services';
import HowItWorks from '@/components/site/HowItWorks';
import QuoteStarter from '@/components/site/QuoteStarter';
import ConsentChecks from '@/components/site/ConsentChecks';
import { ICONS } from '@/components/site/icons';

// What the platform does, in the order a shipment goes through it.
const PLATFORM = ['Live rates', 'Booking and payment', 'Labels and pickups', 'Tracking'];

// About IFF + what an account gives you (formerly two separate sections).
const REASONS = [
  { icon: 'bars', title: 'Live rates from leading carriers', text: 'Compare FedEx, Purolator, XPO, Day & Ross, Polaris and more on one screen, and book the one that fits.' },
  { icon: 'doc', title: 'Book, pay and print labels online', text: 'Quote, book, pay securely and print labels and bills of lading yourself, at any hour.' },
  { icon: 'clock', title: 'Every shipment in one dashboard', text: 'Track courier parcels and freight together, with your invoices and claims in the same place.' },
  { icon: 'team', title: 'A team behind every shipment', text: 'Our Toronto staff handle complex freight, customs and anything that needs a person, Monday to Friday.' },
];

// Answers drawn from how the portal actually works.
const FAQ = [
  { q: 'What can I ship with IFF?',
    a: 'Envelopes, parcels, LTL pallets, full truckloads, air and ocean freight, plus customs clearance, cargo insurance and container drayage. We ship within Canada, across the border to the US, and worldwide.' },
  { q: 'Which shipments get instant rates?',
    a: 'Envelopes, parcels and LTL freight are priced instantly: the portal compares live rates from our carriers and you book the one you want. Full truckload, air and ocean shipments are priced by our team, who reply with a quote.' },
  { q: 'Do I need an account to get a quote?',
    a: 'No. You can send a quote request as a guest and our team will contact you with a price. A free account gives you instant rates, online booking, labels and tracking.' },
  { q: 'How do I pay?',
    a: 'When you book, you get a secure payment link and pay by card or bank transfer within 24 hours; the carrier is booked as soon as payment arrives. Approved business accounts can be invoiced monthly instead.' },
  { q: 'Can you pick up from my location?',
    a: 'Yes. Choose a pickup date and a time window of at least three hours when you book, and the carrier collects from your door.' },
  { q: 'How do I track my shipment?',
    a: 'Enter your tracking number on the Track a shipment page, no sign-in needed. With an account, every shipment and its status is listed in your dashboard.' },
];

const CONTACT_SERVICES = [
  ['courier', 'Courier or small package'], ['ltl', 'LTL freight'], ['ftl', 'FTL trucking'], ['air', 'Air freight'],
  ['ocean_lcl', 'Ocean freight (LCL)'], ['ocean_fcl', 'Ocean freight (FCL)'], ['customs', 'Customs clearance'],
  ['insurance', 'Cargo insurance'], ['drayage', 'Drayage'], ['other', 'Other'],
];

const EMPTY_MSG = { firstName: '', lastName: '', email: '', phone: '', service: '', message: '', website: '', acceptTerms: false, marketingOptIn: false };

function ContactForm() {
  const [msg, setMsg] = useState(EMPTY_MSG);
  const [state, setState] = useState({ sending: false, sent: null, error: '' });
  const set = field => e => setMsg(m => ({ ...m, [field]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setState({ sending: true, sent: null, error: '' });
    try {
      const res = await fetch(`${API_URL}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(Object.entries(msg).filter(([, v]) => (typeof v === 'string' ? v.trim() : v !== undefined)))),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = data.error?.details?.[0]?.message;
        throw new Error(detail || data.error?.message || 'Your message could not be sent.');
      }
      setState({ sending: false, sent: msg.firstName, error: '' });
      setMsg(EMPTY_MSG);
    } catch (err) {
      const offline = err instanceof TypeError;
      setState({ sending: false, sent: null, error: offline ? 'Your message could not be sent. Please call us at 416 798 4151 or email info@iffcargo.com.' : err.message });
    }
  }

  if (state.sent) {
    return (
      <div className={s.contactForm} role="status">
        <h3 className={s.formTitle}>Message sent</h3>
        <p className={s.formDone}>Thanks, {state.sent}. Someone from IFF will get back to you soon.</p>
        <button type="button" className={s.btnSecondary} onClick={() => setState({ sending: false, sent: null, error: '' })}>Send another message</button>
      </div>
    );
  }

  return (
    <form className={s.contactForm} onSubmit={submit}>
      <h3 className={s.formTitle}>Send us a message</h3>
      <div className={s.formGrid}>
        <div className={s.formField}><label htmlFor="cf-first">First name</label><input id="cf-first" required autoComplete="given-name" value={msg.firstName} onChange={set('firstName')} /></div>
        <div className={s.formField}><label htmlFor="cf-last">Last name</label><input id="cf-last" autoComplete="family-name" value={msg.lastName} onChange={set('lastName')} /></div>
      </div>
      <div className={s.formGrid}>
        <div className={s.formField}><label htmlFor="cf-email">Email</label><input id="cf-email" type="email" required autoComplete="email" value={msg.email} onChange={set('email')} /></div>
        <div className={s.formField}><label htmlFor="cf-phone">Phone <span className={s.optional}>(optional)</span></label><input id="cf-phone" type="tel" autoComplete="tel" value={msg.phone} onChange={set('phone')} /></div>
      </div>
      <div className={s.formField}>
        <label htmlFor="cf-service">Service needed</label>
        <select id="cf-service" value={msg.service} onChange={set('service')}>
          <option value="">Select a service</option>
          {CONTACT_SERVICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div className={s.formField}>
        <label htmlFor="cf-message">Message</label>
        <textarea id="cf-message" rows={4} required maxLength={3000} placeholder="Tell us about your shipment or ask us anything" value={msg.message} onChange={set('message')} />
      </div>
      <ConsentChecks idPrefix="cf" terms={msg.acceptTerms} marketing={msg.marketingOptIn}
        onTerms={v => setMsg(m => ({ ...m, acceptTerms: v }))} onMarketing={v => setMsg(m => ({ ...m, marketingOptIn: v }))} />
      {/* Honeypot: hidden from people, filled in by bots */}
      <div className={s.hp} aria-hidden="true"><label htmlFor="cf-website">Website</label><input id="cf-website" tabIndex={-1} autoComplete="off" value={msg.website} onChange={set('website')} /></div>
      {state.error && <div className={s.formError} role="alert">{state.error}</div>}
      <button type="submit" className={s.btnSubmit} disabled={state.sending}>{state.sending ? 'Sending…' : 'Send message'}</button>
    </form>
  );
}

export default function HomePage() {
  const [openService, setOpenService] = useState(null);

  return (
    <div className={s.page}>
      <SiteHeader flat />

      <main>
        <section className={s.hero}>
          <div className={s.heroInner}>
            <div className={s.heroCopy}>
              <p className={s.heroKicker}>Trusted Freight Expertise Since 1993</p>
              <h1>Move freight globally,<br />with local expertise.</h1>
              <p className={s.heroSub}>One platform for quotes, bookings, payments and tracking, from a single envelope to a full truckload, with a Toronto team behind every shipment.</p>
              <ul className={s.platform} aria-label="What the platform covers">
                {PLATFORM.map(p => <li key={p}>{ICONS.check}{p}</li>)}
              </ul>
            </div>

          </div>

          <QuoteStarter />

          {/* IFF's figures along the bottom of the photo */}
          <div className={s.routeWrap}>
            <ol className={s.routeLine} aria-label="IFF at a glance">
              <li><strong>1993</strong><span>Founded in Toronto</span></li>
              <li><strong>30+</strong><span>Years in freight</span></li>
              <li><strong>150+</strong><span>Carrier partners</span></li>
              <li><strong>24/7</strong><span>Online quoting and booking</span></li>
            </ol>
          </div>
        </section>

        {/* Services: tiles lift on hover; "Learn more" opens the details */}
        <section className={`${s.section} ${s.sectionMuted}`} id="services">
          <div className={s.container}>
            <div className={s.sectionHead}>
              <h2 className={s.sectionTitle}>Shipping for every kind of cargo</h2>
              <p className={s.sectionSub}>Instant online rates for courier and LTL; our team prices air, ocean, truckload and customs work. Open any service for what it includes and how to measure your shipment.</p>
            </div>
            <div className={s.serviceGrid}>
              {SERVICES.map(sv => (
                <button key={sv.id} type="button" className={s.serviceTile} onClick={() => setOpenService(sv)} aria-haspopup="dialog">
                  <span className={s.serviceIcon}>{ICONS[sv.icon]}</span>
                  <span className={`${s.serviceTag} ${sv.instant ? s.serviceTagInstant : ''}`}>
                    {sv.instant ? 'Instant online rates' : 'Priced by IFF'}
                  </span>
                  <h3>{sv.title}</h3>
                  <p>{sv.summary}</p>
                  <span className={s.learnMore}>Learn more {ICONS.arrow}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
        <ServiceModal service={openService} icon={openService ? ICONS[openService.icon] : null} onClose={() => setOpenService(null)} />

        {/* About IFF and what an account gives you */}
        <section className={s.section} id="about">
          <div className={s.container}>
            <div className={s.aboutGrid}>
              <div className={s.aboutVisual}>
                <div className={s.aboutPanel}>
                  <img src="/images/about-port.jpg" alt="Toronto waterfront at sunset with a cargo plane, container ship, port cranes and trucks" className={s.aboutPhoto} />
                </div>
              </div>

              <div>
                <h2 className={s.sectionTitle}>Three decades of freight experience, now online.</h2>
                <p className={`${s.sectionSub} ${s.aboutLead}`}>Since 1993, International Freight Forwarders has been the freight partner businesses rely on when it matters. A free account puts that experience and our carrier network at your fingertips.</p>
                <ul className={s.reasons}>
                  {REASONS.map(r => (
                    <li key={r.title}>
                      <span className={s.reasonIcon}>{ICONS[r.icon]}</span>
                      <div><h3>{r.title}</h3><p>{r.text}</p></div>
                    </li>
                  ))}
                </ul>
                <div className={s.aboutActions}>
                  <Link href="/register" className={s.btnPrimary}>Create a free account</Link>
                  <Link href="#contact" className={s.btnGhost}>Talk to our team</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works: the five portal steps, played as an example screen */}
        <section className={`${s.section} ${s.sectionMuted}`} id="how-it-works">
          <div className={s.container}>
            <div className={s.sectionHead}>
              <h2 className={s.sectionTitle}>How to get a quote</h2>
              <p className={s.sectionSub}>Five steps from first price to delivery, in the same portal you will use. Our team is a phone call away at every step.</p>
            </div>
            <HowItWorks />
          </div>
        </section>

        {/* FAQ */}
        <section className={s.section} id="faq">
          <div className={s.container}>
            <div className={s.faqHead}>
              <div>
                <h2 className={s.sectionTitle}>Questions we hear most</h2>
              </div>
              <p className={s.sectionSub}>Something else on your mind? Call <a href="tel:+14167984151">416 798 4151</a> or <a href="#contact">send us a message</a>.</p>
            </div>
            <dl className={s.faqList}>
              {FAQ.map(f => (
                <div key={f.q} className={s.faqItem}>
                  <dt>{f.q}</dt>
                  <dd>{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Contact */}
        <section className={`${s.section} ${s.sectionMuted}`} id="contact">
          <div className={s.container}>
            <h2 className={s.sectionTitle}>We&apos;re here to help</h2>
            <div className={s.contactGrid}>
              <div>
                <dl className={s.contactList}>
                  <div>
                    <dt>Address</dt>
                    <dd>286 Attwell Drive, Unit 16<br />Toronto, ON M9W 5B2<br />Canada</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd><a href="tel:+14167984151">416 798 4151</a><br /><a href="tel:+18777984151">1 877 798 4151</a> (toll free)</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd><a href="mailto:info@iffcargo.com">info@iffcargo.com</a></dd>
                  </div>
                  <div>
                    <dt>Hours</dt>
                    <dd>Monday to Friday, 9:00 a.m. to 5:00 p.m.</dd>
                  </div>
                </dl>
              </div>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
