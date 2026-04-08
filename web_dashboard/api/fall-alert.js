/*
 * ═══════════════════════════════════════════════════════════════
 *  MedTelemetry — Fall Alert Webhook (Vercel Serverless Function)
 *
 *  This endpoint is called by ThingSpeak React when field3 = 1.
 *  It sends SMS via Twilio and can trigger push notifications.
 *
 *  SETUP:
 *  1. Set these environment variables in Vercel dashboard:
 *     - TWILIO_ACCOUNT_SID
 *     - TWILIO_AUTH_TOKEN
 *     - TWILIO_PHONE_NUMBER  (your Twilio phone number, e.g. +1234567890)
 *     - EMERGENCY_PHONE      (phone to SMS, e.g. +919876543210)
 *
 *  2. In ThingSpeak → Apps → React → New React:
 *     - Condition: field3 > 0
 *     - Action: ThingHTTP → POST to YOUR_VERCEL_URL/api/fall-alert
 * ═══════════════════════════════════════════════════════════════
 */

export default async function handler(req, res) {
  // Allow POST from ThingSpeak and GET for health check
  if (req.method === 'GET') {
    return res.status(200).json({ 
      status: 'ok', 
      service: 'MedTelemetry Fall Alert Webhook',
      timestamp: new Date().toISOString()
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  console.log('[Fall-Alert] Webhook triggered at', new Date().toISOString());
  console.log('[Fall-Alert] Body:', JSON.stringify(req.body));

  const results = { sms: null, timestamp: new Date().toISOString() };

  // ── Send SMS via Twilio ──
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, EMERGENCY_PHONE } = process.env;

  if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_PHONE_NUMBER && EMERGENCY_PHONE) {
    try {
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;
      const auth = Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64');

      const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      const message = `🚨 MEDTELEMETRY FALL ALERT\n\nA fall has been detected by the patient monitoring system.\n\nTime: ${now}\nChannel: 3317905\n\nPlease check on the patient immediately.\n\nDashboard: ${req.headers.host ? 'https://' + req.headers.host + '/dashboard.html' : 'Check your dashboard'}`;

      // Send to emergency phone
      const phones = EMERGENCY_PHONE.split(',').map(p => p.trim());
      
      for (const phone of phones) {
        const body = new URLSearchParams({
          To: phone,
          From: TWILIO_PHONE_NUMBER,
          Body: message
        });

        const resp = await fetch(twilioUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: body.toString()
        });

        const data = await resp.json();
        
        if (resp.ok) {
          console.log(`[Fall-Alert] SMS sent to ${phone} — SID: ${data.sid}`);
          results.sms = 'sent';
        } else {
          console.error(`[Fall-Alert] SMS failed for ${phone}:`, data.message);
          results.sms = 'failed: ' + data.message;
        }
      }
    } catch (err) {
      console.error('[Fall-Alert] Twilio error:', err);
      results.sms = 'error: ' + err.message;
    }
  } else {
    console.log('[Fall-Alert] Twilio not configured — skipping SMS');
    results.sms = 'not_configured';
  }

  return res.status(200).json({
    status: 'processed',
    alert: 'fall_detected',
    ...results
  });
}
