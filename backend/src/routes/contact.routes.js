const { Router } = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const ContactMessage = require('../models/ContactMessage');
const email = require('../services/email.service');
const { rateLimit } = require('../utils/rateLimit');

// ─── Public: "Send us a message" on the home page (no account) ──────────────

// Same abuse protection as guest quote requests: a hidden "website" field and a per-IP limit.
const limitMessages = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: 'Too many messages from this connection. Please try again later or call us at 416 798 4151.',
});

const SERVICES = ['courier', 'ltl', 'ftl', 'air', 'ocean_lcl', 'ocean_fcl', 'customs', 'insurance', 'drayage', 'other'];

const contactSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().max(60).optional(),
  email: z.string().trim().email(),
  phone: z.string().trim().regex(/^[+\d\s().-]{7,20}$/, 'Enter a valid phone number').optional().or(z.literal('')),
  service: z.enum(SERVICES).optional().or(z.literal('')),
  message: z.string().trim().min(1).max(3000),
  website: z.string().optional(), // honeypot — must stay empty
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the Terms and Conditions' }) }),
  marketingOptIn: z.boolean().optional(),
});

const router = Router();
router.post('/', limitMessages, validate(contactSchema), async (req, res, next) => {
  try {
    // Honeypot filled in: answer as if it worked, store nothing.
    if (req.validated.website) return res.status(201).json({ ok: true });
    const { website, phone, service, acceptTerms, marketingOptIn, ...data } = req.validated;
    const msg = await ContactMessage.create({
      ...data, ...(phone && { phone }), ...(service && { service }),
      termsAcceptedAt: new Date(), marketingOptIn: !!marketingOptIn,
      consentIp: req.headers['x-forwarded-for'] || req.socket.remoteAddress || null,
    });
    email.sendContactMessageNotice(msg);
    res.status(201).json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
