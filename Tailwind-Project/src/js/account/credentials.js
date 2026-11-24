const iterations = 210_000;
const bytes = (hex) => Uint8Array.from(hex.match(/../g), (pair) => Number.parseInt(pair, 16));
const hex = (value) => [...value].map((byte) => byte.toString(16).padStart(2, '0')).join('');

export async function makeVerifier(password, salt = hex(crypto.getRandomValues(new Uint8Array(16)))) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salt), iterations }, key, 256);
  return { salt, digest: hex(new Uint8Array(bits)) };
}

export async function matchesVerifier(password, verifier) {
  if (!verifier || !/^[a-f0-9]{32}$/.test(verifier.salt) || !/^[a-f0-9]{64}$/.test(verifier.digest)) return false;
  const actual = await makeVerifier(password, verifier.salt);
  return actual.digest === verifier.digest;
}

// This bundled verifier is for the frontend simulation. It is public client code.
export const administratorCredential = Object.freeze({
  email: 'studio.owner@glowspace.example',
  salt: 'db45c075315521d8d28e97e9e75f2aa8',
  digest: '85efc20a85ead13d05824226e89e8fd8a0a57b9044a4fad631165bba0c430bc3',
});
