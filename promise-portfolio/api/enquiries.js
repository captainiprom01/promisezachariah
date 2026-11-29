'use strict';

// The Vercel deployment has no database-backed enquiry store; reuse the
// configured Resend handler rather than allowing the form to fail with 404.
module.exports = require('./contact');
