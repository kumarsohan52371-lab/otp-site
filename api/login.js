const { db, checkPassword, PHONE } = require('./_db');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { mobile, password } = req.body || {};
    if (!PHONE.test(String(mobile || '')) || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Please enter a valid phone number and password' });
    }
    const r = await db('GET', `?phone=eq.${mobile}&select=username,password_hash&limit=1`);
    if (!r.ok) throw new Error('DB read failed ' + r.status);
    const u = r.json && r.json[0];
    // Same message whether user is not found or password is wrong
    if (!u || !(await checkPassword(password, u.password_hash))) {
      return res.status(401).json({ error: 'Invalid password' });
    }
    res.status(200).json({ ok: true, username: u.username });
  } catch (e) {
    console.error('login error:', e);
    res.status(500).json({ error: 'Server error' });
  }
};
