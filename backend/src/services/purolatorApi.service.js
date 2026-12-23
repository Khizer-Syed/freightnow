const { carriers } = require('../config/env');

// Purolator E-Ship Web Services: SOAP 1.1 over HTTPS with HTTP Basic auth (key:password).
// Every call carries a RequestContext header; each service has its own version and namespace.
// No XML library is used — requests are built from plain objects (key order = element order,
// which SOAP requires) and responses are read with the small parser below.

const HOSTS = {
  development: 'https://devwebservices.purolator.com',
  production: 'https://webservices.purolator.com',
};

const SERVICES = {
  estimating: { path: '/EWS/V2/Estimating/EstimatingService.asmx', ns: 'v2', version: '2.2' },
  shipping: { path: '/EWS/V2/Shipping/ShippingService.asmx', ns: 'v2', version: '2.2' },
  availability: { path: '/EWS/V2/ServiceAvailability/ServiceAvailabilityService.asmx', ns: 'v2', version: '2.0' },
  documents: { path: '/EWS/V1/ShippingDocuments/ShippingDocumentsService.asmx', ns: 'v1', version: '1.3' },
  pickup: { path: '/EWS/V1/PickUp/PickUpService.asmx', ns: 'v1', version: '1.2' },
  tracking: { path: '/EWS/V1/Tracking/TrackingService.asmx', ns: 'v1', version: '1.2' },
};

const REQUEST_TIMEOUT_MS = 25000;

function config() {
  const c = carriers.purolator;
  if (!c.key || !c.password) throw new Error('Purolator credentials not configured (PUROLATOR_KEY / PUROLATOR_PASSWORD)');
  return c;
}

function host() {
  return config().environment === 'production' ? HOSTS.production : HOSTS.development;
}

// ─── XML building ──────────────────────────────────────────────────────────

function escapeXml(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

// { A: 1, B: { C: 'x' }, D: [{ E: 1 }, { E: 2 }] } → <ns:A>1</ns:A><ns:B><ns:C>x</ns:C></ns:B><ns:D><ns:E>1</ns:E></ns:D><ns:D>…
// Null/undefined values are left out (optional elements).
function toXml(obj, ns) {
  let out = '';
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null) continue;
    const items = Array.isArray(value) ? value : [value];
    for (const item of items) {
      if (item === undefined || item === null) continue;
      const inner = typeof item === 'object' ? toXml(item, ns) : escapeXml(item);
      out += `<${ns}:${key}>${inner}</${ns}:${key}>`;
    }
  }
  return out;
}

// ─── XML parsing ───────────────────────────────────────────────────────────

// Minimal parser for Purolator's responses: elements become object keys (namespace prefixes
// dropped), repeated siblings become arrays, text-only elements become strings, and
// i:nil / empty elements become null. Attributes are ignored.
function parseXml(xml) {
  const root = { children: {} };
  const stack = [root];
  const re = /<(\/)?([A-Za-z_][\w.-]*:)?([\w.-]+)([^>]*?)(\/)?>|([^<]+)/g;
  let m;
  while ((m = re.exec(xml))) {
    const [, closing, , name, attrs, selfClosing, text] = m;
    if (text !== undefined) {
      const top = stack[stack.length - 1];
      top.text = (top.text || '') + text;
      continue;
    }
    if (name.startsWith('?') || name.startsWith('!')) continue;
    if (closing) {
      const node = stack.pop();
      const parent = stack[stack.length - 1];
      add(parent, name, finish(node));
      continue;
    }
    if (selfClosing) {
      add(stack[stack.length - 1], name, null);
      continue;
    }
    stack.push({ children: {}, nil: /\bnil="true"/.test(attrs) });
  }
  return finish(root);

  function finish(node) {
    if (node.nil) return null;
    const keys = Object.keys(node.children);
    if (!keys.length) {
      const t = node.text?.trim();
      return t === undefined || t === '' ? null : unescape(t);
    }
    return node.children;
  }
  function add(parent, name, value) {
    const c = parent.children;
    if (name in c) c[name] = [].concat(c[name], [value]);
    else c[name] = value;
  }
  function unescape(t) {
    return t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  }
}

// Always an array (Purolator returns one child as an object, several as an array).
function list(v) {
  if (v === undefined || v === null) return [];
  return Array.isArray(v) ? v : [v];
}

// ─── Calls ─────────────────────────────────────────────────────────────────

class PurolatorError extends Error {
  constructor(message, errors = []) {
    super(message);
    this.name = 'PurolatorError';
    this.errors = errors; // [{ code, description }]
  }
}

// Calls `action` (e.g. 'GetFullEstimate') on a service with `body` (the request container's
// contents, as an object). Returns the parsed response container. Throws PurolatorError with
// Purolator's error codes when the response lists any.
async function call(serviceKey, action, body, { reference = 'IFF Cargo' } = {}) {
  const c = config();
  const svc = SERVICES[serviceKey];
  const ns = svc.ns;
  const context = {
    Version: svc.version,
    Language: 'en',
    GroupID: 'IFF',
    RequestReference: String(reference).slice(0, 50),
    // Activation key: identifies IFF's application to Purolator (required for resellers).
    UserToken: c.activationKey || undefined,
  };
  const envelope = '<?xml version="1.0" encoding="utf-8"?>'
    + `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:${ns}="http://purolator.com/pws/datatypes/${ns}">`
    + `<soapenv:Header><${ns}:RequestContext>${toXml(context, ns)}</${ns}:RequestContext></soapenv:Header>`
    + `<soapenv:Body><${ns}:${action}Request>${toXml(body, ns)}</${ns}:${action}Request></soapenv:Body>`
    + '</soapenv:Envelope>';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res, text;
  try {
    res = await fetch(host() + svc.path, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${c.key}:${c.password}`).toString('base64'),
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: `http://purolator.com/pws/service/${ns}/${action}`,
        'User-Agent': 'IFFCargo/1.0',
      },
      body: envelope,
      signal: controller.signal,
    });
    text = await res.text();
  } catch (err) {
    throw new PurolatorError(err.name === 'AbortError' ? `Purolator ${action} timed out` : `Purolator ${action} failed: ${err.message}`);
  } finally {
    clearTimeout(timer);
  }

  const parsed = parseXml(text);
  const soapBody = parsed?.Envelope?.Body || {};
  if (soapBody.Fault) {
    const fault = soapBody.Fault;
    throw new PurolatorError(`Purolator ${action} fault: ${fault.faultstring || 'unknown'}`);
  }
  if (!res.ok) {
    throw new PurolatorError(`Purolator ${action} HTTP ${res.status}${res.status === 401 ? ' (check PUROLATOR_KEY / PUROLATOR_PASSWORD)' : ''}`);
  }
  const container = soapBody[`${action}Response`] || {};
  const errors = list(container.ResponseInformation?.Errors?.Error)
    .map(e => ({ code: e.Code, description: e.Description }));
  if (errors.length) {
    throw new PurolatorError(`Purolator: ${errors.map(e => e.description).join(' ')}`, errors);
  }
  return container;
}

module.exports = { call, list, parseXml, toXml, PurolatorError };
