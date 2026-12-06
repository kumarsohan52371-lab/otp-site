const crypto = require('crypto');
const { BASE, getToken } = require('./_mc');

// ---- Supabase (REST) ----
function dbConf() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error('Server config missing');
  const h = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) h.Authorization = 'Bearer ' + key; // purani JWT key ke liye
  return { url: url.replace(/\/+$/, ''), h };
}

async function db(method, query, body, extra) {
  const { url, h } = dbConf();
  const r = await fetch(url + '/rest/v1/users' + query, {
    method,
    headers: Object.assign({}, h, extra || {}),
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch (e) {}
  return { ok: r.ok, status: r.status, json };
}

// ---- Password hashing (Node built-in scrypt, koi extra package nahi) ----
function scrypt(pw, salt) {
  return new Promise((res, rej) =>
    crypto.scrypt(pw, salt, 64, (e, k) => (e ? rej(e) : res(k)))
  );
}
async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const k = await scrypt(pw, salt);
  return 'scrypt$' + salt.toString('hex') + '$' + k.toString('hex');
}
async function checkPassword(pw, stored) {
  const [alg, saltHex, hashHex] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const k = await scrypt(pw, Buffer.from(saltHex, 'hex'));
  const want = Buffer.from(hashHex, 'hex');
  return k.length === want.length && crypto.timingSafeEqual(k, want);
}

// ---- OTP check (Message Central) ----
async function checkOtp(mobile, code, verificationId) {
  const token = await getToken();
  const url = `${BASE}/verification/v3/validateOtp?countryCode=91&mobileNumber=${mobile}&verificationId=${encodeURIComponent(verificationId)}&customerId=${encodeURIComponent(process.env.MC_CUSTOMER_ID)}&code=${code}`;
  const r = await fetch(url, { headers: { authToken: token } });
  const j = await r.json();
  return j.responseCode === 200 && j.data && j.data.verificationStatus === 'VERIFICATION_COMPLETED';
}

const PHONE = /^[6-9]\d{9}$/;
const OTP = /^\d{4,8}$/;
const NAME = /^[A-Za-z0-9_]{3,20}$/;
const validPw = (p) => typeof p === 'string' && p.length >= 6 && p.length <= 64;

module.exports = { db, hashPassword, checkPassword, checkOtp, PHONE, OTP, NAME, validPw };
