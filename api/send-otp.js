const { BASE, getToken } = require('./_mc');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const mobile = String((req.body && req.body.mobile) || '').trim();
    if (!/^[6-9]\d{9}$/.test(mobile)) return res.status(400).json({ error: 'Galat phone number' });
    const token = await getToken();
    const url = `${BASE}/verification/v3/send?countryCode=91&customerId=${encodeURIComponent(process.env.MC_CUSTOMER_ID)}&flowType=SMS&mobileNumber=${mobile}&otpLength=4`;
    const r = await fetch(url, { method: 'POST', headers: { authToken: token } });
    const j = await r.json();
    if (j.responseCode !== 200 || !j.data || !j.data.verificationId) {
      return res.status(502).json({ error: 'OTP bhejne mein dikkat: ' + (j.message || 'unknown') });
    }
    res.status(200).json({ verificationId: j.data.verificationId });
  } catch (e) {
    console.error(e); res.status(500).json({ error: 'Server error: ' + e.message });
  }
};
