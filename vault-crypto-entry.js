import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { randomBytes } from '@noble/ciphers/utils.js';

const PREFIX = 'HPJRMENC1:';
const encoder = new TextEncoder();
const decoder = new TextDecoder();
let activeKey = null;

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}
function base64ToBytes(value) {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}
function keyBytes(key = activeKey) {
  if (!key) throw new Error('La bóveda HPJRM está bloqueada.');
  const bytes = typeof key === 'string' ? base64ToBytes(key) : key;
  if (!(bytes instanceof Uint8Array) || bytes.length !== 32) throw new Error('Clave de bóveda inválida.');
  return bytes;
}
function encrypt(value, key = activeKey) {
  const nonce = randomBytes(24);
  const cipher = xchacha20poly1305(keyBytes(key), nonce);
  const sealed = cipher.encrypt(encoder.encode(String(value)));
  const packed = new Uint8Array(nonce.length + sealed.length);
  packed.set(nonce, 0); packed.set(sealed, nonce.length);
  return PREFIX + bytesToBase64(packed);
}
function decrypt(value, key = activeKey) {
  if (typeof value !== 'string' || !value.startsWith(PREFIX)) throw new Error('Formato cifrado no reconocido.');
  const packed = base64ToBytes(value.slice(PREFIX.length));
  if (packed.length < 40) throw new Error('Registro cifrado incompleto.');
  const nonce = packed.slice(0, 24), sealed = packed.slice(24);
  return decoder.decode(xchacha20poly1305(keyBytes(key), nonce).decrypt(sealed));
}
async function deriveKey(passphrase, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000}, material, 256);
  return new Uint8Array(bits);
}
window.HPJRMVaultCrypto = {
  prefix: PREFIX,
  randomKey: () => bytesToBase64(randomBytes(32)),
  randomSalt: () => bytesToBase64(randomBytes(16)),
  fromBase64: base64ToBytes,
  toBase64: bytesToBase64,
  deriveKey,
  encrypt,
  decrypt,
  setKey(key) { activeKey = keyBytes(key).slice(); },
  clearKey() { if (activeKey) activeKey.fill(0); activeKey = null; },
  isUnlocked() { return !!activeKey; }
};
