// Legal documents shown on /terms, /privacy and in the Terms pop-up on the public forms.
//
// ⚠️ DRAFTS. These were written as working placeholders so the pages and consent flow can be
// built and reviewed. They are NOT legal advice and NOT copied from any other company. IFF must
// replace them with lawyer-reviewed text before launch — for trading terms, typically the CIFFA
// Standard Trading Conditions; for privacy, a policy that meets PIPEDA and CASL.

import { IFF_TERMS } from './terms';

export const DRAFT_NOTICE = 'This text is a placeholder prepared for the website and has not been reviewed by a lawyer. It will be replaced with IFF’s approved legal text before launch.';
export const LAST_UPDATED = 'December 2026 (draft)';

// Platform terms (also shown during account onboarding) split into numbered sections.
const platformSections = IFF_TERMS.split('\n\n').slice(2).map(p => {
  const m = p.match(/^(\d+)\.\s+([^.]+)\.\s+([\s\S]*)$/);
  return m ? { heading: `${m[1]}. ${m[2]}`, body: [m[3]] } : { heading: '', body: [p] };
});

export const TERMS = {
  title: 'Terms and Conditions',
  intro: 'These terms apply when you use the International Freight Forwarders (“IFF”) website and customer portal, request a quote, or ship with IFF. Part A covers the online platform. Part B sets out the trading conditions that apply to the freight services we arrange.',
  parts: [
    { title: 'Part A: Platform terms', sections: platformSections },
    {
      title: 'Part B: Trading conditions',
      sections: [
        { heading: '1. Who we are', body: ['IFF acts as a freight forwarder and agent arranging transport, customs clearance and related services on your behalf. Unless we agree otherwise in writing, we are not the carrier; carriage is performed by the carriers we engage, on their own terms of carriage.'] },
        { heading: '2. Your obligations', body: ['You confirm that the description, weight, dimensions, value and contents of each shipment are complete and accurate, that goods are properly packed and labelled, and that you have the right to ship them.', 'You must tell us in writing before booking if goods are dangerous, perishable, of unusually high value, or subject to permits or restrictions. Additional charges, delays or refusal may result.'] },
        { heading: '3. Quotes and charges', body: ['Quotes are based on the information you provide and the carrier rates in effect at the time. Carriers may re-weigh, re-measure or re-class a shipment; any resulting correction, together with accessorial charges, storage, duties and taxes, is payable by you.', 'Charges are due as stated on the invoice or payment link. Unpaid amounts may incur interest, and we may hold goods or documents until outstanding amounts are paid, to the extent permitted by law.'] },
        { heading: '4. Customs', body: ['Where we act as your customs agent, you authorise us to prepare and submit declarations on the information you provide. You remain responsible for the accuracy of that information and for all duties, taxes, penalties and charges assessed by customs authorities.'] },
        { heading: '5. Liability', body: ['Liability for loss of or damage to goods in transit is governed by the carrier’s terms of carriage and applicable law, which usually limit compensation by weight or a fixed amount. We recommend cargo insurance or declared value for goods worth more than those limits.', 'We are not liable for indirect or consequential losses, including loss of profit, market or business, or for delays outside our reasonable control.'] },
        { heading: '6. Insurance', body: ['Cargo insurance is arranged only when you request it in writing and it is confirmed by us. Without it, your recovery is limited to the carrier’s liability.'] },
        { heading: '7. Claims', body: ['Visible loss or damage should be noted on the delivery receipt. Claims must be filed in writing within the time limits set by the carrier, and in any case within 60 days of delivery or expected delivery. We will help you file claims with carriers but do not guarantee their outcome.'] },
        { heading: '8. Governing law', body: ['These terms are governed by the laws of the Province of Ontario and the federal laws of Canada that apply there.'] },
      ],
    },
  ],
  contact: 'Questions about these terms? Email info@iffcargo.com or call 416 798 4151.',
};

export const PRIVACY = {
  title: 'Privacy Policy',
  intro: 'International Freight Forwarders (“IFF”) respects your privacy. This policy explains what personal information we collect, how we use and protect it, and the choices you have, in line with Canada’s Personal Information Protection and Electronic Documents Act (PIPEDA) and Canada’s Anti-Spam Legislation (CASL).',
  parts: [{
    title: '',
    sections: [
      { heading: '1. Information we collect', body: ['Contact details you give us (name, company, email, phone, addresses); shipment details (origin, destination, contents, weight, dimensions, value, customs information); account and billing information; and technical information such as IP address and browser type when you use our website.'] },
      { heading: '2. How we use it', body: ['To quote, book, track and invoice shipments; to clear goods through customs; to respond to your enquiries; to operate and secure the portal; to meet legal and regulatory obligations; and, only if you opt in, to send you news and offers by email.'] },
      { heading: '3. Who we share it with', body: ['Carriers, customs authorities, customs brokers, insurers and payment processors, only as needed to provide the services you request; service providers who host or support our systems under confidentiality obligations; and authorities when required by law. We do not sell personal information.'] },
      { heading: '4. Marketing emails', body: ['We send marketing emails only with your consent, which you can give by ticking the box on our forms or in your account. Every marketing email includes an unsubscribe link, and you can withdraw consent at any time by contacting us.'] },
      { heading: '5. Where it is stored and how long', body: ['Information may be stored or processed in Canada and in other countries where our service providers or carriers operate. We keep it only as long as needed for the purposes above or as required by law, including tax and customs record-keeping.'] },
      { heading: '6. Security', body: ['We use reasonable physical, organisational and technical safeguards, including encrypted connections, access controls and secure payment processing through our payment provider. No method of transmission or storage is completely secure.'] },
      { heading: '7. Cookies', body: ['Our website uses cookies and similar technologies needed to sign you in and keep the portal working, and to understand how the site is used. You can control cookies in your browser settings.'] },
      { heading: '8. Your rights', body: ['You may ask to access or correct the personal information we hold about you, or withdraw consent, subject to legal and contractual limits. Contact our privacy officer using the details below.'] },
      { heading: '9. Changes', body: ['We may update this policy from time to time. The date at the top shows when it was last changed.'] },
    ],
  }],
  contact: 'Privacy questions or requests: privacy officer, International Freight Forwarders, 286 Attwell Drive, Unit 16, Toronto, ON M9W 5B2. Email info@iffcargo.com or call 416 798 4151.',
};
