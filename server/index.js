require('dotenv').config();
const express = require('express');
const fetch = require('node-fetch');
const crypto = require('crypto');
const cors = require('cors');

const app = express();

// capture raw body for webhook signature verification
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(cors({ origin: FRONTEND_URL }));

const PORT = process.env.PORT || 5000;
const BITNOB_SECRET = process.env.BITNOB_SECRET; 
const BITNOB_API_BASE = process.env.BITNOB_API_BASE || 'https://api.bitnob.com';

function bitnobHeaders() {
  return {
    'Authorization': `Bearer ${BITNOB_SECRET}`,
    'Content-Type': 'application/json'
  };
}

// Helper to build fetch URL safely
function makeUrl(path) {
  return BITNOB_API_BASE.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
}

// Create invoice / charge
app.post('/api/bitnob/create-invoice', async (req, res) => {
  try {
    const { amount, currency, metadata } = req.body;
    if (!amount) return res.status(400).json({ error: 'amount is required' });

    const payload = {
      amount,
      currency: currency || 'NGN',
      metadata: metadata || {},
      callback_url: process.env.BITNOB_CALLBACK_URL || `${FRONTEND_URL}/payment-callback`
    };

    // NOTE: Confirm the exact Bitnob create-invoice path in their docs.
    const endpoint = makeUrl('/v1/invoices');
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: bitnobHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json(data);
    res.json(data);
  } catch (err) {
    console.error('create-invoice error', err);
    res.status(500).json({ error: err.message });
  }
});

// Verify payment by reference/id
app.get('/api/bitnob/verify', async (req, res) => {
  try {
    const { reference } = req.query;
    if (!reference) return res.status(400).json({ error: 'reference required' });
    const endpoint = makeUrl(`/v1/invoices/${encodeURIComponent(reference)}`);
    const r = await fetch(endpoint, {
      method: 'GET',
      headers: bitnobHeaders()
    });
    const data = await r.json();
    res.status(r.ok ? 200 : r.status).json(data);
  } catch (err) {
    console.error('verify error', err);
    res.status(500).json({ error: err.message });
  }
});

// Webhook receiver — verify signature (HMAC SHA256) if header is present
app.post('/api/bitnob/webhook', (req, res) => {
  try {
    const signatureHeader = req.headers['x-bitnob-signature'] || req.headers['bitnob-signature'];
    if (signatureHeader) {
      const secret = process.env.BITNOB_WEBHOOK_SECRET || BITNOB_SECRET;
      const computed = crypto.createHmac('sha256', secret).update(req.rawBody || '').digest('hex');
      if (computed !== signatureHeader) {
        console.warn('Invalid webhook signature');
        return res.status(400).send('invalid signature');
      }
    }

    const event = req.body;
    console.log('Bitnob webhook event:', event);

    // TODO: update order / ticket status in DB based on event payload

    res.status(200).send('ok');
  } catch (err) {
    console.error('webhook error', err);
    res.status(500).send('server error');
  }
});

app.listen(PORT, () => console.log(`Server running on ${PORT}`));