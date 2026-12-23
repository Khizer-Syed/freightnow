const CarrierAdapter = require('./CarrierAdapter');
const { addBusinessDays, formatDate } = require('../utils/dateHelpers');
const { pickupWindow } = require('../utils/pickupWindow');
const { carriers } = require('../config/env');
const { call, list, PurolatorError } = require('../services/purolatorApi.service');
const { SUPPORT, OptionUnavailableError } = require('./accessorials');

// Purolator (courier: envelopes and packages) — E-Ship Web Services.
//   Rates:    Estimating / GetFullEstimate (all services on the lane in one call)
//   Booking:  Shipping / CreateShipment → ShippingDocuments / GetDocuments (label PDF)
//             → PickUp / SchedulePickUp when the customer asked for a pickup
//   Tracking: Tracking / TrackPackagesByPin
// Shipments originate in Canada (to Canada, the US or internationally).

// Canadian postal code first letter → province (Purolator requires the province).
const PROVINCE_BY_POSTAL = {
  A: 'NL', B: 'NS', C: 'PE', E: 'NB', G: 'QC', H: 'QC', J: 'QC', K: 'ON', L: 'ON', M: 'ON',
  N: 'ON', P: 'ON', R: 'MB', S: 'SK', T: 'AB', V: 'BC', X: 'NT', Y: 'YT',
};

// Purolator error codes for options it can't provide on this shipment → app option ids.
const OPTION_ERRORS = {
  1100636: ['saturday'], // Saturday Delivery: Fridays, domestic outbound only
  1100637: ['saturday_pickup'], // Saturday Pickup: Saturdays, domestic/US outbound only
  1100646: ['signature_none'], // Origin Signature Not Required not available here
  1100628: null, // declared value above the product maximum (not an option id)
};

// "PurolatorExpressEnvelope10:30AM" → "Purolator Express Envelope 10:30AM"
function serviceName(id) {
  return String(id)
    .replace(/^Purolator/, 'Purolator ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/(\D)(\d)/, '$1 $2')
    .replace(/U\.S\./, 'U.S.')
    .replace(/\s+/g, ' ')
    .trim();
}

const digits = v => String(v || '').replace(/\D/g, '');

class PurolatorAdapter extends CarrierAdapter {
  get id() { return 'purolator'; }
  get name() { return 'Purolator'; }
  get isLive() { return !!(carriers.purolator.key && carriers.purolator.password && carriers.purolator.account); }

  // Purolator ships from Canada; it carries envelopes and packages (freight is a separate API).
  canQuote(params) {
    return (params.origin?.country || 'CA').toUpperCase() === 'CA'
      && ['envelope', 'parcel'].includes(params.shipmentType);
  }

  // ─── Shared building blocks ────────────────────────────────────

  _lane(originCountry, destCountry) {
    const o = (originCountry || 'CA').toUpperCase();
    const d = (destCountry || 'CA').toUpperCase();
    if (o === d) return 'domestic';
    return d === 'US' ? 'us' : 'international';
  }

  // The service asked for; ShowAlternativeServicesIndicator returns every other service of the
  // same packaging on the lane too.
  _baseService(shipmentType, lane) {
    const envelope = shipmentType === 'envelope';
    if (lane === 'us') return envelope ? 'PurolatorExpressEnvelopeU.S.' : 'PurolatorExpressU.S.';
    if (lane === 'international') return envelope ? 'PurolatorExpressEnvelopeInternational' : 'PurolatorExpressInternational';
    return envelope ? 'PurolatorExpressEnvelope' : 'PurolatorExpress';
  }

  // Envelope quotes keep envelope services; package quotes keep services for the customer's own
  // packaging (not Purolator's Pack/Box/Envelope products) and drop return services.
  _matchesPackaging(serviceId, shipmentType) {
    if (/Return/i.test(serviceId)) return false;
    const isEnvelope = /Envelope/.test(serviceId);
    if (shipmentType === 'envelope') return isEnvelope;
    return !isEnvelope && !/Pack|Box/.test(serviceId);
  }

  _province(p) {
    const country = (p.country || p.countryCode || 'CA').toUpperCase();
    const prov = p.province || p.stateOrProvinceCode;
    if (prov) return String(prov).toUpperCase();
    if (country === 'CA' && p.postalCode) return PROVINCE_BY_POSTAL[String(p.postalCode)[0].toUpperCase()] || '';
    return '';
  }

  _phone(raw) {
    let d = digits(raw);
    if (d.length === 11 && d.startsWith('1')) d = d.slice(1);
    if (d.length < 10) d = '4167984151'; // IFF's number when none was given
    return { CountryCode: '1', AreaCode: d.slice(0, 3), Phone: d.slice(3, 10) };
  }

  // "286 Attwell Drive" → number "286", name "Attwell Drive"; "Unit 16" goes to line 2.
  _street(lines = []) {
    const [first = '', ...rest] = lines.filter(Boolean);
    const m = String(first).trim().match(/^(\d+[A-Za-z]?)(?:[\s,-]+)(.+)$/);
    return {
      StreetNumber: m ? m[1].slice(0, 6) : '1',
      StreetName: (m ? m[2] : first || 'Main').slice(0, 30),
      StreetAddress2: rest[0] ? String(rest[0]).slice(0, 25) : undefined,
      StreetAddress3: rest[1] ? String(rest[1]).slice(0, 25) : undefined,
    };
  }

  // Quote addresses only have city / postal code; Purolator prices by postal code, so the
  // street and name are placeholders on estimates.
  _quoteAddress(p) {
    const country = (p.country || 'CA').toUpperCase();
    return {
      Name: 'IFF Cargo',
      StreetNumber: '1',
      StreetName: 'Main',
      City: (p.city || 'Toronto').slice(0, 30),
      Province: country === 'CA' || country === 'US' ? this._province(p) : '',
      Country: country,
      PostalCode: String(p.postalCode || '').replace(/\s+/g, '').toUpperCase(),
      PhoneNumber: this._phone(),
    };
  }

  // Booking address from the carrier-agnostic party ({ contact, address }).
  _bookingAddress(party = {}) {
    const a = party.address || {};
    const c = party.contact || {};
    const country = (a.countryCode || 'CA').toUpperCase();
    return {
      Name: (c.personName || c.companyName || 'Shipping').slice(0, 30),
      Company: c.companyName ? c.companyName.slice(0, 30) : undefined,
      ...this._street(a.streetLines),
      City: (a.city || '').slice(0, 30),
      Province: country === 'CA' || country === 'US' ? this._province(a) : '',
      Country: country,
      PostalCode: String(a.postalCode || '').replace(/\s+/g, '').toUpperCase(),
      PhoneNumber: this._phone(c.phoneNumber),
    };
  }

  // App options + declared value → Purolator OptionIDValuePair list.
  _options({ accessorials = [], declaredValue, lane }) {
    const opts = [];
    for (const option of accessorials) {
      const code = SUPPORT.purolator[option];
      if (!code || option === 'pickup') continue; // pickup is booked separately
      if (option === 'residential') {
        opts.push({ ID: lane === 'domestic' ? 'ResidentialSignatureDomestic' : 'ResidentialSignatureIntl', Value: 'true' });
      } else {
        opts.push({ ID: code, Value: 'true' });
      }
    }
    if (declaredValue > 0) opts.push({ ID: 'DeclaredValue', Value: String(Math.round(declaredValue * 100) / 100) });
    return opts;
  }

  // Pieces: from line items when present, else the quote's piece count with its dimensions.
  _pieces({ weight, pieces, dimensions, lineItems }) {
    const out = [];
    const items = lineItems?.length
      ? lineItems.flatMap(i => Array.from({ length: Math.max(1, i.pieces || 1) }, () => i))
      : Array.from({ length: Math.max(1, pieces || 1) }, () => ({
        weight: (weight || 1) / Math.max(1, pieces || 1),
        length: dimensions?.length, width: dimensions?.width, height: dimensions?.height,
      }));
    for (const i of items.slice(0, 50)) {
      const dim = v => (v > 0 ? { Value: Math.max(1, Math.round(v)), DimensionUnit: 'in' } : undefined);
      out.push({
        Weight: { Value: Math.max(1, Math.round((i.weight || 1) * 10) / 10), WeightUnit: 'lb' },
        Length: dim(i.length), Width: dim(i.width), Height: dim(i.height),
      });
    }
    return out;
  }

  _packageInformation({ serviceId, shipmentType, weight, pieces, dimensions, lineItems, options, description }) {
    const envelope = shipmentType === 'envelope';
    const pieceList = envelope ? [] : this._pieces({ weight, pieces, dimensions, lineItems });
    const total = envelope ? 1 : pieceList.reduce((s, p) => s + p.Weight.Value, 0);
    return {
      ServiceID: serviceId,
      Description: description ? String(description).slice(0, 25) : undefined,
      TotalWeight: { Value: Math.max(1, Math.round(total)), WeightUnit: 'lb' },
      TotalPieces: envelope ? 1 : pieceList.length,
      PiecesInformation: pieceList.length ? { Piece: pieceList } : undefined,
      OptionsInformation: options.length ? { Options: { OptionIDValuePair: options } } : undefined,
    };
  }

  _payment() {
    const account = carriers.purolator.account;
    return { PaymentType: 'Sender', RegisteredAccountNumber: account, BillingAccountNumber: account };
  }

  // Purolator's option errors → OptionUnavailableError (so the quote is retried without them).
  _optionError(err, requested) {
    if (!(err instanceof PurolatorError) || !requested.length) return null;
    const hits = err.errors.filter(e => e.code in OPTION_ERRORS);
    if (!hits.length) return null;
    const ids = hits.flatMap(e => OPTION_ERRORS[e.code] || []).filter(o => requested.includes(o));
    return new OptionUnavailableError(hits.map(e => e.description).join(' '), ids.length ? ids : null);
  }

  // ─── getRates ─────────────────────────────────────────────────

  async getRates(params) {
    if (!this.isLive) return [];
    const requested = (params.accessorials || []).filter(o => o !== 'pickup');
    try {
      return await this._getLiveRates(params);
    } catch (err) {
      const optionErr = this._optionError(err, requested);
      if (optionErr) throw optionErr;
      console.error('[PUROLATOR-RATE] Live rates failed:', err.message);
      return [];
    }
  }

  async _getLiveRates(params) {
    const { origin, destination, shipmentType, pickupDate } = params;
    const lane = this._lane(origin.country, destination.country);
    const shipDate = pickupDate || formatDate(new Date());
    const options = this._options({ accessorials: params.accessorials, declaredValue: params.declaredValue, lane });

    const shipment = {
      SenderInformation: { Address: this._quoteAddress(origin) },
      ReceiverInformation: { Address: this._quoteAddress(destination) },
      ShipmentDate: shipDate,
      PackageInformation: this._packageInformation({
        serviceId: this._baseService(shipmentType, lane), shipmentType, options,
        weight: params.weight, pieces: params.pieces, dimensions: params.dimensions, lineItems: params.lineItems,
      }),
      InternationalInformation: lane === 'domestic' ? undefined : { DocumentsOnlyIndicator: shipmentType === 'envelope' },
      PaymentInformation: this._payment(),
      PickupInformation: { PickupType: 'DropOff' },
    };

    const res = await call('estimating', 'GetFullEstimate', { Shipment: shipment, ShowAlternativeServicesIndicator: true });
    const requestedIds = new Set(options.map(o => o.ID));

    const rates = [];
    for (const est of list(res.ShipmentEstimates?.ShipmentEstimate)) {
      if (!this._matchesPackaging(est.ServiceID, shipmentType)) continue;
      const total = Number(est.TotalPrice);
      const taxes = list(est.Taxes?.Tax).reduce((s, t) => s + Number(t.Amount || 0), 0);
      // IFF's cost is the pre-tax price (base + fuel and other surcharges + options); taxes are
      // charged on top of the sell price, so they aren't marked up.
      const cost = Math.round((total - taxes) * 100) / 100;
      if (!(cost > 0)) continue;
      const optionPrices = list(est.OptionPrices?.OptionPrice);
      const transitDays = Number(est.EstimatedTransitDays) || 1;
      rates.push({
        serviceName: serviceName(est.ServiceID),
        serviceCode: est.ServiceID,
        rate: cost,
        currency: 'CAD',
        accessorialCharges: optionPrices
          .filter(o => requestedIds.has(o.ID) && Number(o.Amount) > 0)
          .map(o => ({ code: o.ID, label: o.ID === 'DeclaredValue' ? 'Declared value' : (o.Description || o.ID), amount: Number(o.Amount) })),
        transitDays,
        deliveryDate: est.ExpectedDeliveryDate || formatDate(addBusinessDays(new Date(shipDate + 'T12:00:00'), transitDays)),
        isLive: true,
      });
    }
    rates.sort((a, b) => a.rate - b.rate);
    return rates;
  }

  // ─── getTracking ──────────────────────────────────────────────

  async getTracking(trackingNumber) {
    if (!this.isLive) throw new Error('Purolator tracking is not available (no live credentials configured)');
    const res = await call('tracking', 'TrackPackagesByPin', { PINs: { PIN: { Value: trackingNumber } } });
    const info = list(res.TrackingInformationList?.TrackingInformation)[0];
    const scans = list(info?.Scans?.Scan);
    if (!info || !scans.length) throw new Error('No tracking information from Purolator yet');

    const events = scans.map(s => ({
      event: s.Description || s.ScanType || '',
      location: s.Depot?.Name || '',
      timestamp: this._scanTime(s.ScanDate, s.ScanTime),
      description: s.Comment || s.ScanType || '',
    }));
    const latest = scans[0];
    const delivered = scans.some(s => /^Delivery$/i.test(s.ScanType) || /delivered/i.test(s.Description || ''));
    return {
      status: delivered ? 'delivered' : 'in_transit',
      estimatedDelivery: null,
      actualDelivery: delivered ? events.find(e => /deliver/i.test(e.event))?.timestamp || null : null,
      shipDate: null,
      latestStatus: latest?.Description || '',
      service: '',
      weight: null,
      pieces: null,
      events,
      rawResponse: res,
    };
  }

  // ScanDate "2026-12-14", ScanTime "143000" → ISO local time.
  _scanTime(date, time) {
    if (!date) return null;
    const t = digits(time).padEnd(6, '0');
    return `${date}T${t.slice(0, 2)}:${t.slice(2, 4)}:${t.slice(4, 6)}`;
  }

  // ─── bookShipment ─────────────────────────────────────────────

  async bookShipment(details) {
    if (!this.isLive) throw new Error('Purolator booking is not available (no live credentials configured)');
    const sender = this._bookingAddress(details.shipper);
    const receiver = this._bookingAddress(details.recipient);
    const lane = this._lane(sender.Country, receiver.Country);
    const isEnvelope = /Envelope/.test(details.serviceType || '');
    const shipmentType = isEnvelope ? 'envelope' : 'parcel';
    const serviceId = details.serviceType || this._baseService(shipmentType, lane);
    const options = this._options({ accessorials: details.accessorials, declaredValue: details.declaredValue?.amount, lane });

    const shipment = {
      SenderInformation: { Address: sender },
      ReceiverInformation: { Address: receiver },
      ShipmentDate: details.shipDatestamp,
      PackageInformation: this._packageInformation({
        serviceId, shipmentType, options,
        weight: details.weight?.value, pieces: details.totalPackageCount, dimensions: details.dimensions,
        description: details.commodity,
      }),
      InternationalInformation: lane === 'domestic' ? undefined : this._international(details, isEnvelope),
      PaymentInformation: this._payment(),
      PickupInformation: { PickupType: details.requestPickup ? 'PreScheduled' : 'DropOff' },
      NotificationInformation: details.recipient?.contact?.emailAddress
        ? { AdvancedShippingNotificationEmailAddress1: details.recipient.contact.emailAddress }
        : undefined,
      TrackingReferenceInformation: details.customerReference ? { Reference1: String(details.customerReference).slice(0, 30) } : undefined,
    };

    const res = await call('shipping', 'CreateShipment', { Shipment: shipment, PrinterType: 'Regular' }, { reference: details.customerReference });
    const pin = res.ShipmentPIN?.Value;
    if (!pin) throw new Error('Purolator did not return a tracking number (PIN)');

    const label = await this._label(pin, lane).catch(err => {
      console.error(`[PUROLATOR-LABEL] ${pin}:`, err.message);
      return null;
    });

    let pickup;
    if (details.requestPickup) {
      pickup = await this._schedulePickup(details, sender, pin).catch(err => {
        console.error(`[PUROLATOR-PICKUP] ${pin}:`, err.message);
        return { scheduled: false, message: `Purolator didn't confirm a pickup (${err.message}). IFF will arrange it.` };
      });
    }

    return {
      carrierTrackingNumber: pin,
      confirmationNumber: pickup?.confirmationNumber || pin,
      status: 'confirmed',
      label,
      serviceType: serviceId,
      ...(pickup && { pickup }),
      rawResponse: res,
    };
  }

  // Customs details for US and international shipments (documents need none).
  _international(details, documentsOnly) {
    if (documentsOnly) return { DocumentsOnlyIndicator: true };
    const commodity = details.customsClearanceDetail?.commodities?.[0] || {};
    const value = commodity.customsValue?.amount || details.declaredValue?.amount || 100;
    const qty = Math.max(1, commodity.quantity || details.totalPackageCount || 1);
    return {
      DocumentsOnlyIndicator: false,
      ContentDetails: {
        ContentDetail: [{
          Description: String(commodity.description || details.commodity || 'General merchandise').slice(0, 25),
          ProductCode: '0',
          Quantity: qty,
          HarmonizedCode: commodity.harmonizedCode || '000000',
          CountryOfManufacture: commodity.countryOfManufacture || 'CA',
          UnitValue: Math.round((value / qty) * 100) / 100,
        }],
      },
      DutyInformation: { BillDutiesToParty: 'Receiver', BusinessRelationship: 'NotRelated', Currency: (commodity.customsValue?.currency || 'CAD') === 'USD' ? 'USD' : 'CAD' },
    };
  }

  // The shipping label (bill of lading) as a base64 PDF.
  async _label(pin, lane) {
    const type = lane === 'domestic' ? 'DomesticBillOfLading' : 'InternationalBillOfLading';
    const res = await call('documents', 'GetDocuments', {
      OutputType: 'PDF',
      Synchronous: true,
      DocumentCriterium: { DocumentCriteria: { PIN: { Value: pin }, DocumentTypes: { DocumentType: type } } },
    });
    const detail = list(list(res.Documents?.Document)[0]?.DocumentDetails?.DocumentDetail)[0];
    if (!detail) return null;
    let encoded = detail.Data || null;
    if (!encoded && detail.URL) {
      const r = await fetch(detail.URL);
      if (r.ok) encoded = Buffer.from(await r.arrayBuffer()).toString('base64');
    }
    if (!encoded) return null;
    return { encodedLabel: encoded, url: detail.URL || null, docType: 'PDF', contentType: 'application/pdf' };
  }

  // Books the courier to collect from the sender in the customer's window.
  async _schedulePickup(details, sender, pin) {
    const { ready, close } = pickupWindow(details);
    const hhmm = t => t.replace(':', '');
    const res = await call('pickup', 'SchedulePickUp', {
      BillingAccountNumber: carriers.purolator.account,
      PickupInstruction: {
        Date: details.shipDatestamp,
        AnyTimeAfter: hhmm(ready),
        UntilTime: hhmm(close),
        TotalWeight: { Value: Math.max(1, Math.round(details.weight?.value || 1)), WeightUnit: 'lb' },
        TotalPieces: Math.max(1, details.totalPackageCount || 1),
        PickUpLocation: 'Reception',
        AdditionalInstructions: `Purolator PIN ${pin}`,
      },
      Address: sender,
    }, { reference: details.customerReference });
    const number = res.PickUpConfirmationNumber;
    return number
      ? { scheduled: true, confirmationNumber: number }
      : { scheduled: false, message: "Purolator didn't confirm a pickup for this shipment. IFF will arrange it." };
  }
}

module.exports = new PurolatorAdapter();
