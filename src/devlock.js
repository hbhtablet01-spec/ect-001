// Developer Mode lock (dev-47): a long developer passphrase, asked once on each
// device, then a PIN of up to 8 digits kept on that device (no minimum: user decision).
// Only a slow scrambled form (PBKDF2-SHA-256) of the passphrase is in the code
// (src/devpass.js, written by a script on the developer's own PC), so the code
// can stay public. The PIN never leaves the device.

import { DEV_PASSPHRASE } from './devpass.js';

export const PIN_ITER = 210000;
export const MIN_PASS_ITER = 600000;
const HEX = (n) => new RegExp(`^[0-9a-f]{${n}}$`);

const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (s) => new Uint8Array(s.match(/../g).map((h) => parseInt(h, 16)));

/** Same tidying as the PC script: case, extra spaces and look-alike characters ignored. */
export const normPass = (s) => String(s ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

export async function pbkdf2(text, saltHex, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(text), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(saltHex), iterations: iter }, key, 256));
}
async function sha(text, salt) { // the old (before dev-47) developer code
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${text}`)));
}
const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));

/** A usable passphrase record, or null when none has been set in src/devpass.js. */
export function passRecord(rec = DEV_PASSPHRASE) {
  return rec && HEX(32).test(rec.salt) && HEX(64).test(rec.hash) && Number.isInteger(rec.iter) && rec.iter >= MIN_PASS_ITER ? rec : null;
}
export async function checkPassphrase(text, rec = passRecord()) {
  if (!rec) return false;
  return (await pbkdf2(normPass(text), rec.salt, rec.iter)) === rec.hash;
}

export const okPin = (pin) => /^\d{1,8}$/.test(String(pin ?? ''));
export async function makePin(pin) {
  const salt = newSalt();
  return { salt, iter: PIN_ITER, hash: await pbkdf2(String(pin), salt, PIN_ITER) };
}
/** Checks a PIN against this device's record (old records: plain salted SHA-256). */
export async function checkPin(pin, rec) {
  if (!rec?.salt || !rec?.hash) return false;
  return (rec.iter ? await pbkdf2(String(pin), rec.salt, rec.iter) : await sha(String(pin), rec.salt)) === rec.hash;
}
