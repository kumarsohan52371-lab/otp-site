const { BASE, getToken } = require('./_mc');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { mobile, code, verificationId } = req.body || {};
    if (!/^[6-9]\d{9}$/.test(String(mobile || '')) || !/^\d{4,8}$/.test(String(code || '')) || !verificationId) {
      return res.status(400).json({ error: 'Galat data' });
    }
    const token = await getToken();
    const url = `${BASE}/verification/v3/validateOtp?countryCode=91&mobileNumber=${mobile}&verificationId=${encodeURIComponent(verificationId)}&customerId=${encodeURIComponent(process.env.MC_CUSTOMER_ID)}&code=${code}`;
    const r = await fetch(url, { headers: { authToken: token } });
    const j = await r.json();
    const ok = j.responseCode === 200 && j.data && j.data.verificationStatus === 'VERIFICATION_COMPLETED';
    if (!ok) return res.status(400).json({ error: 'OTP galat ya expire ho gaya' });
    res.status(200).json({ verified: true });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
};
