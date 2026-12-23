const CarrierAdapter = require('./CarrierAdapter');
const { titleCase } = require('./accessorials');
const { expandUnits } = require('../utils/lineItems');
const { addBusinessDays, formatDate } = require('../utils/dateHelpers');
const { pickupWindow } = require('../utils/pickupWindow');
const { detectScope } = require('../utils/shipmentScope');
const { trace: polarisTrace, rate: polarisRate, createOrder: polarisCreateOrder } = require('../services/polarisApi.service');

// Polaris's real Rate/ClassRate APIs "only support cross border rates... between the US and
// Canada, or Canada and the US. It does not accommodate domestic shipping rates." That's a
// permanent limitation of their API, not a build choice — a domestic or non-LTL request simply
// has no rate to offer, never a fabricated estimate standing in for one.
// Limits of Polaris's Rates API (Nov 2026).
const MAX_WEIGHT_LB = 7200;
const MAX_SKIDS = 4;

class PolarisAdapter extends CarrierAdapter {
  get id() { return 'polaris'; }
  get name() { return 'Polaris'; }
  get isLive() { return !!process.env.POLARIS_API_KEY; }

  // ─── getRates ─────────────────────────────────────────────────

  // Polaris's rate API (after their Nov 2026 upgrade) only quotes cross-border lanes, up to
  // 7,200 lb and 4 skids, with one freight class per request. Anything else gets no quote, so
  // it isn't asked.
  canQuote(params) {
    if (detectScope(params.origin?.country, params.destination?.country) !== 'xb') return false;
    if (Number(params.weight) > MAX_WEIGHT_LB) return false;
    if (this._skids(params).length > MAX_SKIDS) return false;
    const classes = new Set((params.lineItems || []).map(i => i.freightClass).filter(Boolean));
    return classes.size <= 1;
  }

  // One entry per skid, from the line items (or the quote's single set of dimensions).
  // Polaris defaults a missing size to 48 x 48 x 48 in.
  _skids(params) {
    if (params.lineItems?.length) return expandUnits(params.lineItems);
    const d = params.dimensions || {};
    return Array.from({ length: params.pieces || 1 }, () => ({
      length: d.length || 48, width: d.width || 48, height: d.height || 48,
    }));
  }

  async getRates(params) {
    // Polaris is LTL-only, and only cross-border (CA<->US) for live rating.
    if (params.shipmentType !== 'ltl') return [];
    const scope = detectScope(params.origin.country, params.destination.country);
    if (scope !== 'xb') return [];
    if (!this.isLive) return [];

    try {
      return await this._getLiveRates(params);
    } catch (err) {
      console.error('[POLARIS-RATE] Live rates failed:', err.message);
      return [];
    }
  }

  async _getLiveRates(params) {
    const { origin, destination, weight, freightClass, pickupDate, accessorials = [] } = params;

    // Number_of_Skids must equal the number of SkidDimensions entries, so both come from the
    // same list. Polaris takes the total weight only, not a weight per skid.
    const skids = this._skids(params);

    const body = {
      RATE_API: {
        From_PC_ZIP: origin.postalCode || origin.city,
        To_PC_ZIP: destination.postalCode || destination.city,
        Total_Weight_lbs: weight,
        Number_of_Skids: skids.length,
        ...(freightClass && { Class: String(freightClass) }),
        ...(pickupDate && { Pickup_Date: pickupDate }),
        ...(params.commodity && { Description: String(params.commodity).slice(0, 60) }),
        ShipInstructions: this._rateInstructions(accessorials),
        SkidDimensions: skids.map((u, i) => ({
          Skid: i + 1, Length: Math.round(u.length), Width: Math.round(u.width), Height: Math.round(u.height),
        })),
      },
    };

    const data = await polarisRate(body);
    return this._parseRateResponse(data, pickupDate);
  }

  // Options Polaris can price, as the Rates API names them ("Rates API Structure & Example",
  // Nov 2026). Inside_Pickup, Residential_Pickup, OverSizeFreight and LimitedAccess are
  // deprecated and no longer sent; limited access is split into pickup and delivery.
  _rateInstructions(accessorials) {
    const has = (code) => (accessorials.includes(code) ? 'Y' : 'N');
    return {
      Liftgate_Pickup: has('liftgate_pickup'),
      Inside_Delivery: has('inside_delivery'),
      Residential_Delivery: has('residential'),
      Liftgate_Delivery: has('liftgate_delivery'),
      Appointment_Delivery: has('appointment'),
      Do_Not_Stack: has('do_not_stack'),
      In_Bond: has('in_bond'),
      Limited_Access_Pickup: has('limited_access_pickup'),
      Limited_Access_Delivery: has('limited_access_delivery'),
    };
  }

  // The same options as the Order API names them (PTG REST API v6.3): a _YN suffix, and
  // Polaris's "Lifgate" spelling on this endpoint.
  _orderInstructions(accessorials) {
    const has = (code) => (accessorials.includes(code) ? 'Y' : 'N');
    return {
      Lifgate_Pickup_YN: has('liftgate_pickup'),
      Inside_Delivery_YN: has('inside_delivery'),
      Residential_Delivery_YN: has('residential'),
      Lifgate_Delivery_YN: has('liftgate_delivery'),
      Appointment_Delivery_YN: has('appointment'),
      Do_Not_Stack_YN: has('do_not_stack'),
      In_Bond_YN: has('in_bond'),
      Limited_Access_Pickup_YN: has('limited_access_pickup'),
      Limited_Access_Delivery_YN: has('limited_access_delivery'),
    };
  }

  _parseRateResponse(data, pickupDate) {
    const resp = data.Rate_API_Response || data;
    if (!resp || resp.Error === 'Y') {
      console.warn('[POLARIS-RATE] Carrier returned an error:', resp && resp.Message);
      return [];
    }

    const totalCharge = parseFloat(resp.Total_Charge);
    if (!totalCharge) return [];

    const baseDate = pickupDate ? new Date(pickupDate + 'T12:00:00') : new Date();
    let transitDays = 5;
    let deliveryDate = resp.Delivery_Date ? resp.Delivery_Date.split('T')[0] : null;
    if (resp.Pickup_Date && resp.Delivery_Date) {
      const days = Math.round((new Date(resp.Delivery_Date) - new Date(resp.Pickup_Date)) / 86400000);
      if (days > 0) transitDays = days;
    }
    if (!deliveryDate) deliveryDate = formatDate(addBusinessDays(baseDate, transitDays));

    // Total_Charge already includes the requested services, listed in Additional_Services.
    // A single service comes back as an object rather than a one-item list.
    const services = [].concat(resp.Additional_Services || []);
    const accessorialCharges = services
      .map(c => ({ label: titleCase(c.Charge || ''), amount: parseFloat(c.Charge_Amount) || 0 }))
      .filter(c => c.amount > 0);

    return [{
      serviceName: 'Polaris Cross-Border LTL',
      serviceCode: 'CBLTL',
      rate: Math.round(totalCharge * 100) / 100,
      accessorialCharges,
      transitDays,
      deliveryDate,
      isLive: true,
      totalCharges: totalCharge,
      quoteReference: resp.Bill_Number || null,
    }];
  }

  // ─── getTracking ──────────────────────────────────────────────

  async getTracking(trackingNumber) {
    if (!this.isLive) throw new Error('Polaris tracking is not available (no live credentials configured)');
    return this._liveGetTracking(trackingNumber);
  }

  async _liveGetTracking(trackingNumber) {
    const data = await polarisTrace(trackingNumber);
    const resp = data.TRACE_API_Response || data;
    if (!resp || !resp.Probill_Number) {
      throw new Error((resp && resp.Message) || 'No Polaris trace record found');
    }

    // Polaris's Trace API returns a single current-state snapshot, not an event history —
    // events stays empty, and the real value is in status/estimatedDelivery (same limitation
    // Day & Ross's live tracking has today).
    return {
      status: this._mapTraceStatus(resp.Current_Status),
      estimatedDelivery: resp.Deliver_by || null,
      actualDelivery: resp.Actual_Delivery || null,
      shipDate: resp.Actual_Pickup || null,
      latestStatus: resp.Current_Status || '',
      service: 'Polaris Cross-Border LTL',
      weight: resp.Weight_LBS ? parseFloat(resp.Weight_LBS) : null,
      pieces: resp.Pallets ? parseFloat(resp.Pallets) : null,
      events: [],
      rawResponse: data,
    };
  }

  _mapTraceStatus(status) {
    const s = (status || '').toUpperCase();
    if (s.includes('DELIVER')) return 'delivered';
    if (s.includes('TRANSIT') || s.includes('PICK')) return 'in_transit';
    return 'pending';
  }

  // ─── bookShipment ─────────────────────────────────────────────

  // On Polaris's live server an order is a real pickup, so live orders stay off unless
  // POLARIS_ORDERS=on. Rates still come from the live server; bookings go to IFF staff.
  onlineBookingBlockedReason() {
    const live = (process.env.POLARIS_ENVIRONMENT || '').toLowerCase() === 'production';
    if (live && (process.env.POLARIS_ORDERS || '').toLowerCase() !== 'on') {
      return 'Polaris: live online orders are switched off (POLARIS_ORDERS). IFF will place this order with Polaris.';
    }
    return null;
  }


  async bookShipment(details) {
    if (!this.isLive) throw new Error('Polaris booking is not available (no live credentials configured)');
    // Second guard: never send a live order while live orders are switched off.
    const blocked = this.onlineBookingBlockedReason();
    if (blocked) throw new Error(blocked);
    return this._liveBookShipment(details);
  }

  async _liveBookShipment(details) {
    const shipperAddr = details.shipper?.address || {};
    const shipperContact = details.shipper?.contact || {};
    const recipientAddr = details.recipient?.address || {};
    const recipientContact = details.recipient?.contact || {};

    const pickupDay = details.shipDatestamp || new Date().toISOString().split('T')[0];
    const skids = this._skids({
      lineItems: details.lineItems,
      pieces: details.totalPackageCount,
      dimensions: details.dimensions,
    });
    const { ready, close } = pickupWindow(details);
    const pickupFrom = `${pickupDay}T${ready}:00`;
    const pickupTo = `${pickupDay}T${close}:00`;

    const body = {
      OrderSubmittion: {
        Shipment_id: details.customerReference || `IFF-${Date.now()}`,
        Contact_name: shipperContact.personName || 'Shipping',
        Contact_email: shipperContact.email || 'shipping@iffcargo.com',
        Contact_phone: shipperContact.phoneNumber || null,
        Pickup_FromTime: pickupFrom,
        Pickup_ToTime: pickupTo,
        Deliver_FromTime: pickupFrom,
        Deliver_ToTime: pickupTo,
        Shipper: {
          name: (shipperContact.companyName || shipperContact.personName || 'Shipper').substring(0, 40),
          street1: (shipperAddr.streetLines || [])[0] || 'N/A',
          city: shipperAddr.city || '',
          province: shipperAddr.stateOrProvinceCode || '',
          postalcode: shipperAddr.postalCode || '',
          country: shipperAddr.countryCode || 'CA',
          contact: shipperContact.personName || '',
          phone: shipperContact.phoneNumber || '',
          email: shipperContact.email || '',
        },
        Consignee: {
          name: (recipientContact.companyName || recipientContact.personName || 'Consignee').substring(0, 40),
          street1: (recipientAddr.streetLines || [])[0] || 'N/A',
          city: recipientAddr.city || '',
          province: recipientAddr.stateOrProvinceCode || '',
          postalcode: recipientAddr.postalCode || '',
          country: recipientAddr.countryCode || 'US',
          contact: recipientContact.personName || '',
          phone: recipientContact.phoneNumber || '',
          email: recipientContact.email || '',
        },
        // The options the customer was quoted for (minus any Polaris couldn't include).
        ShipInstructions: this._orderInstructions(details.accessorials || []),
        // The quote this order books ("WQ…"), as Polaris's own example references it.
        ...(details.carrierQuoteRef && { TraceValues: [{ Type: 'Ref No', Value: details.carrierQuoteRef }] }),
        // One class per shipment; every skid's dimensions (Skid_Dimension1 … up to 30).
        DetailLines: [{
          Seq: 1,
          Description: details.commodity || 'General freight',
          Pallets: skids.length,
          TotalWeight: details.weight?.value || 0,
          Class: details.freightClass ? String(details.freightClass) : undefined,
          ...Object.fromEntries(skids.slice(0, 30).map((u, i) => [`Skid_Dimension${i + 1}`, {
            Length: Math.round(u.length), Width: Math.round(u.width), Height: Math.round(u.height),
          }])),
        }],
      },
    };

    const data = await polarisCreateOrder(body);
    const resp = data.OE_Response || data;
    if (!resp || resp.Error === 'Y' || !resp.Order_Number) {
      throw new Error((resp && resp.Message) || 'Polaris order submission returned no order number');
    }

    return {
      carrierTrackingNumber: resp.Order_Number,
      confirmationNumber: resp.Order_Number,
      status: 'confirmed',
      // Polaris's OE_Response does not include a BOL/label field at all (confirmed against
      // real test bookings, not just the docs) — unlike DHL, there's nothing here to surface.
      // If this ever changes, the shape must match shipment.service.js's expectation
      // (label.encodedLabel) the same way dhl.adapter.js's label already does.
      label: null,
      serviceType: 'CBLTL',
      totalCharges: resp.Total_Charge,
      rawResponse: data,
    };
  }
}

module.exports = new PolarisAdapter();
