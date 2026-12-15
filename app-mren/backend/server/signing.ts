import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

/** Development key, made on first run and kept out of git. Production uses the platform secret store. */
export function loadKey(): { privateKey: KeyObject; publicKey: string } {
  const dir = new URL('../.keys/', import.meta.url);
  const file = new URL('id-ed25519.pem', dir);
  if (!existsSync(file)) {
    mkdirSync(dir, { recursive: true });
    const pair = generateKeyPairSync('ed25519');
    writeFileSync(file, pair.privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  }
  const privateKey = createPrivateKey(readFileSync(file));
  return { privateKey, publicKey: createPublicKey(privateKey).export({ type: 'spki', format: 'der' }).toString('base64') };
}

export function signToken(payload: object, key: KeyObject) {
  const body = Buffer.from(JSON.stringify(payload));
  return `${body.toString('base64url')}.${sign(null, body, key).toString('base64url')}`;
}
