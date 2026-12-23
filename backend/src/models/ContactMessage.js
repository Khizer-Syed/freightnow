const mongoose = require('mongoose');
const { Schema } = mongoose;

// A message from the "Send us a message" form on the home page. Kept so no enquiry is lost even
// if the notice email to IFF goes astray.
const contactMessageSchema = new Schema({
  firstName: { type: String, required: true },
  lastName: String,
  email: { type: String, required: true },
  phone: String,
  service: String,
  message: { type: String, required: true },
  // Consent given on the form: terms (required) and marketing emails (optional, CASL)
  termsAcceptedAt: Date,
  marketingOptIn: { type: Boolean, default: false },
  consentIp: String,
  status: { type: String, enum: ['new', 'replied', 'closed'], default: 'new' },
}, { timestamps: true });

contactMessageSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
