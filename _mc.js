const BASE = 'https://cpaas.messagecentral.com';
let cached = { token: null, at: 0 };

async function getToken() {
  if (cached.token && Date.now() - cached.at < 30 * 60 * 1000) return cached.token;
  const { MC_CUSTOMER_ID, MC_PASSWORD, MC_EMAIL } = process.env;
  if (!MC_CUSTOMER_ID || !MC_PASSWORD) throw new Error('Server config missing');
  const key = Buffer.from(MC_PASSWORD).toString('base64');
  const url = `${BASE}/auth/v1/authentication/token?customerId=${encodeURIComponent(MC_CUSTOMER_ID)}&key=${encodeURIComponent(key)}&scope=NEW&country=91` + (MC_EMAIL ? `&email=${encodeURIComponent(MC_EMAIL)}` : '');
  const r = await fetch(url, { headers: { accept: '*/*' } });
  const j = await r.json();
  if (!j.token) throw new Error('Token nahi mila');
  cached = { token: j.token, at: Date.now() };
  return j.token;
}

module.exports = { BASE, getToken };
