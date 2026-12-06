const { db, hashPassword, checkOtp, PHONE, OTP, validPw } = require('./_db');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const b = req.body || {};
    const mobile = String(b.mobile || '');
    const code = String(b.code || '');
    if (!PHONE.test(mobile) || !OTP.test(code) || !b.verificationId) return res.status(400).json({ error: 'Galat data' });
    if (!validPw(b.password)) return res.status(400).json({ error: 'Password 6 se 64 akshar ka rakho' });

    const ex = await db('GET', `?phone=eq.${mobile}&select=id&limit=1`);
    if (!ex.ok) throw new Error('DB read failed ' + ex.status);
    if (!ex.json || !ex.json.length) return res.status(404).json({ error: 'Ye number registered nahi hai' });

    if (!(await checkOtp(mobile, code, b.verificationId))) {
      return res.status(400).json({ error: 'OTP galat ya expire ho gaya' });
    }
    const up = await db('PATCH', `?phone=eq.${mobile}`, { password_hash: await hashPassword(b.password) }, { Prefer: 'return=minimal' });
    if (!up.ok) throw new Error('DB update failed ' + up.status);
    res.status(200).json({ reset: true });
  } catch (e) {
    console.error('reset error:', e);
    res.status(500).json({ error: 'Server error' });
  }
};
