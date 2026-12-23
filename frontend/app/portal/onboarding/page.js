'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { fetchAPI } from '@/lib/api';
import {
  FEDEX_DISCLAIMER, FEDEX_DISCLAIMER_STYLE, FEDEX_EULA_REVISION, FEDEX_EULA_CHECKBOX_LABEL, FEDEX_EULA_ACCEPT_BUTTON,
} from '@/lib/fedexCompliance';
import FedexEulaViewer from '@/components/FedexEulaViewer';
import s from './page.module.css';
import { IFF_TERMS } from '@/lib/terms';
import { PRIVACY } from '@/lib/legal';
import TermsModal from '@/components/site/TermsModal';



export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [personal, setPersonal] = useState({ firstName: '', lastName: '' });
  const [form, setForm] = useState({
    name: '', street: '', city: '', province: '', postalCode: '', country: 'CA', phone: '', taxNumber: '',
  });
  const [termsChecked, setTermsChecked] = useState(false);
  const [fedexChecked, setFedexChecked] = useState(false);
  const [fedexScrolled, setFedexScrolled] = useState(false);
  const [eulaAcceptedAt, setEulaAcceptedAt] = useState(null);
  const [authorizedChecked, setAuthorizedChecked] = useState(false);
  const [marketingChecked, setMarketingChecked] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // If user already has a company but hasn't accepted terms, skip to step 2
  useEffect(() => {
    async function check() {
      try {
        const data = await fetchAPI('/api/profile/onboarding-status');
        if (!data.needsOnboarding && data.needsTerms) {
          setStep(2);
        }
      } catch { /* ignore */ }
    }
    check();
  }, []);

  function update(field, value) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function handleCompanySubmit(e) {
    e.preventDefault();
    setError('');
    if (!personal.firstName.trim() || !personal.lastName.trim()) { setError('First and last name are required'); return; }
    if (!form.name.trim()) { setError('Company name is required'); return; }
    if (!form.country.trim()) { setError('Country is required'); return; }

    setLoading(true);
    try {
      await fetchAPI('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(personal),
      });
      await fetchAPI('/api/profile/company', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setStep(2);
    } catch (err) {
      setError(err.error?.message || err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  async function handleTermsSubmit(e) {
    e.preventDefault();
    setError('');
    if (!termsChecked || !fedexChecked || !authorizedChecked) {
      setError('You must accept all agreements to continue');
      return;
    }

    setLoading(true);
    try {
      await fetchAPI('/api/profile/accept-terms', { method: 'POST', body: JSON.stringify({ marketingOptIn: marketingChecked }) });
      // Confirmation screen that the EULA was accepted (FedEx Integrator requirement).
      setEulaAcceptedAt(new Date());
      setStep(3);
    } catch (err) {
      setError(err.error?.message || err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={s.wrapper}>
      <div className={s.card}>
        <div className={s.logo}>IFF <span>Cargo</span></div>

        {/* Step indicator */}
        <div className={s.steps}>
          <div className={`${s.stepDot} ${step >= 1 ? s.active : ''}`}>1</div>
          <div className={s.stepLine} />
          <div className={`${s.stepDot} ${step >= 2 ? s.active : ''}`}>2</div>
        </div>

        {step === 1 && (
          <>
            <h1 className={s.title}>Set up your account</h1>
            <p className={s.subtitle}>
              Tell us about yourself and your company. Every user on IFF Cargo ships on behalf of a company — this lets your team share payment methods and shipping history.
            </p>

            {error && <div className={s.error}>{error}</div>}

            <form onSubmit={handleCompanySubmit} className={s.form}>
              <div className={s.row}>
                <label className={s.label}>
                  First name <span className={s.req}>*</span>
                  <input className={s.input} value={personal.firstName} onChange={e => setPersonal(p => ({ ...p, firstName: e.target.value }))} required />
                </label>
                <label className={s.label}>
                  Last name <span className={s.req}>*</span>
                  <input className={s.input} value={personal.lastName} onChange={e => setPersonal(p => ({ ...p, lastName: e.target.value }))} required />
                </label>
              </div>

              <div className={s.divider} />

              <label className={s.label}>
                Company name <span className={s.req}>*</span>
                <input className={s.input} value={form.name} onChange={e => update('name', e.target.value)} required />
              </label>

              <label className={s.label}>
                Street address
                <input className={s.input} value={form.street} onChange={e => update('street', e.target.value)} placeholder="123 Main St, Unit 4" />
              </label>

              <div className={s.row}>
                <label className={s.label}>
                  City
                  <input className={s.input} value={form.city} onChange={e => update('city', e.target.value)} />
                </label>
                <label className={s.label}>
                  Province / State
                  <input className={s.input} value={form.province} onChange={e => update('province', e.target.value)} />
                </label>
              </div>

              <div className={s.row}>
                <label className={s.label}>
                  Postal code
                  <input className={s.input} value={form.postalCode} onChange={e => update('postalCode', e.target.value)} />
                </label>
                <label className={s.label}>
                  Country <span className={s.req}>*</span>
                  <select className={s.input} value={form.country} onChange={e => update('country', e.target.value)} required>
                    <option value="CA">Canada</option>
                    <option value="US">United States</option>
                  </select>
                </label>
              </div>

              <label className={s.label}>
                Phone
                <input className={s.input} value={form.phone} onChange={e => update('phone', e.target.value)} placeholder="416 555 0100" />
              </label>

              <label className={s.label}>
                Tax number <span className={s.opt}>(GST/HST — optional)</span>
                <input className={s.input} value={form.taxNumber} onChange={e => update('taxNumber', e.target.value)} placeholder="123456789RT0001" />
              </label>

              <button type="submit" className={s.submit} disabled={loading}>
                {loading ? 'Saving…' : 'Continue to agreements'}
              </button>
            </form>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className={s.title}>Agreements</h1>
            <p className={s.subtitle}>
              Please review and accept the following terms before using IFF Cargo. These are required by our carrier partners.
            </p>

            {error && <div className={s.error}>{error}</div>}

            <form onSubmit={handleTermsSubmit} className={s.form}>
              <div className={s.termsSection}>
                <div className={s.termsLabel}>IFF Cargo Terms of Service</div>
                <div className={s.termsBox}>{IFF_TERMS}</div>
                <label className={s.checkbox}>
                  <input type="checkbox" checked={termsChecked} onChange={e => setTermsChecked(e.target.checked)} />
                  <span>I have read and accept the IFF Cargo Terms of Service</span>
                </label>
              </div>

              <div className={s.termsSection}>
                <div className={s.termsLabel}>FedEx End User License Agreement</div>
                <FedexEulaViewer onReachedEnd={() => setFedexScrolled(true)} height={380} />
                {!fedexScrolled && (
                  <p className={s.scrollHint}>Please scroll to the end of the agreement to continue.</p>
                )}
                <label className={`${s.checkbox} ${!fedexScrolled ? s.checkboxDisabled : ''}`}>
                  <input type="checkbox" checked={fedexChecked} onChange={e => setFedexChecked(e.target.checked)} disabled={!fedexScrolled} />
                  <span>{FEDEX_EULA_CHECKBOX_LABEL}</span>
                </label>
              </div>

              <div className={s.termsSection}>
                <label className={s.checkbox}>
                  <input type="checkbox" checked={authorizedChecked} onChange={e => setAuthorizedChecked(e.target.checked)} />
                  <span>I confirm that I am authorised to open and manage a shipping account on behalf of my company</span>
                </label>
                <label className={s.checkbox}>
                  <input type="checkbox" checked={marketingChecked} onChange={e => setMarketingChecked(e.target.checked)} />
                  <span>Email me news, service updates and offers from IFF (optional). You can unsubscribe at any time. See our{' '}
                    <button type="button" className={s.privacyLink} onClick={e => { e.preventDefault(); setPrivacyOpen(true); }}>Privacy Policy</button>.</span>
                </label>
                <TermsModal open={privacyOpen} doc={PRIVACY} onClose={() => setPrivacyOpen(false)} />
              </div>

              <button type="submit" className={s.submit} disabled={loading || !termsChecked || !fedexChecked || !authorizedChecked}>
                {loading ? 'Completing…' : FEDEX_EULA_ACCEPT_BUTTON}
              </button>
              <p style={{ ...FEDEX_DISCLAIMER_STYLE, marginTop: 10 }}>{FEDEX_DISCLAIMER}</p>
            </form>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className={s.title}>Agreements accepted</h1>
            <div className={s.acceptedBox}>
              You have accepted and agreed to the FedEx End User License Agreement and the IFF Cargo Terms of Service.
            </div>
            <p className={s.subtitle}>
              {FEDEX_EULA_REVISION} — accepted {eulaAcceptedAt?.toLocaleString('en-CA', { dateStyle: 'long', timeStyle: 'short' })}.
            </p>
            <button type="button" className={s.submit} onClick={() => router.push('/portal')}>Start shipping</button>
            <p style={{ ...FEDEX_DISCLAIMER_STYLE, marginTop: 10 }}>{FEDEX_DISCLAIMER}</p>
          </>
        )}
      </div>
    </div>
  );
}
