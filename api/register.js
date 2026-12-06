const { db, hashPassword, checkOtp, PHONE, OTP, NAME, validPw } = require('./_db');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const b = req.body || {};
    const username = String(b.username || '').trim();
    const mobile = String(b.mobile || '');
    const code = String(b.code || '');
    const invite = String(b.invite || '').trim().slice(0, 20);
    if (!NAME.test(username)) return res.status(400).json({ error: 'User name 3-20 akshar ka ho (letters, number, _)' });
    if (!validPw(b.password)) return res.status(400).json({ error: 'Password 6 se 64 akshar ka rakho' });
    if (!PHONE.test(mobile) || !OTP.test(code) || !b.verificationId) return res.status(400).json({ error: 'Galat data' });

    // Pehle check karo ki number/username pehle se to nahi hai (OTP waste na ho)
    const dup = await db('GET', `?or=(phone.eq.${mobile},username.ilike.${encodeURIComponent(username.replace(/_/g, '\\_'))})&select=phone,username&limit=2`);
    if (!dup.ok) throw new Error('DB check failed ' + dup.status);
    if (dup.json && dup.json.length) {
      const phoneTaken = dup.json.some((u) => u.phone === mobile);
      return res.status(409).json({ error: phoneTaken ? 'Ye number pehle se registered hai' : 'Ye User name pehle se liya hua hai' });
    }

    if (!(await checkOtp(mobile, code, b.verificationId))) {
      return res.status(400).json({ error: 'OTP galat ya expire ho gaya' });
    }

    const ins = await db('POST', '', {
      username,
      phone: mobile,
      password_hash: await hashPassword(b.password),
      invite_code: invite || null,
    }, { Prefer: 'return=minimal' });
    if (!ins.ok) {
      if (ins.status === 409) return res.status(409).json({ error: 'Ye number ya User name pehle se registered hai' });
      throw new Error('DB insert failed ' + ins.status + ' ' + JSON.stringify(ins.json));
    }
    res.status(200).json({ registered: true });
  } catch (e) {
    console.error('register error:', e);
    res.status(500).json({ error: 'Server error' });
  }
};
