import type { Vault } from '../core/types'

// Password to key: PBKDF2-SHA-256. Encryption: AES-256-GCM, which also detects a wrong password or a changed file.
const ITERATIONS = 600_000
const FAIL = 'Parola yanlış veya dosya bozuk'

const toBase64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function deriveKey(password: string, salt: Uint8Array, iterations: number) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptVault(vault: Vault, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt, ITERATIONS)
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(vault)))
  return JSON.stringify({ v: 1, iterations: ITERATIONS, salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(data)) })
}

export async function decryptVault(file: string, password: string): Promise<Vault> {
  try {
    const { v, iterations, salt, iv, data } = JSON.parse(file)
    if (v !== 1 || !Number.isInteger(iterations) || iterations < 1 || iterations > 10_000_000) throw new Error()
    const key = await deriveKey(password, fromBase64(salt), iterations)
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(iv) }, key, fromBase64(data))
    const vault = JSON.parse(new TextDecoder().decode(plain))
    if (!Object.values(vault).every((x) => typeof x === 'string')) throw new Error()
    return vault
  } catch {
    throw new Error(FAIL)
  }
}
