import { describe, expect, it } from 'vitest'
import { decryptVault, encryptVault } from './crypto'

const vault = { '[KISI_1]': 'Ahmet Yılmaz', '[TCKN_1]': '10000000146' }

describe('vault file', () => {
  it('round trips with the right password and hides the values in the file', async () => {
    const file = await encryptVault(vault, 'parola-12345')
    expect(file).not.toContain('Ahmet')
    expect(file).not.toContain('10000000146')
    expect(await decryptVault(file, 'parola-12345')).toEqual(vault)
  })

  it('rejects a wrong password', async () => {
    const file = await encryptVault(vault, 'parola-12345')
    await expect(decryptVault(file, 'baska-parola')).rejects.toThrow('Parola yanlış')
  })

  it('rejects files that are not vault files', async () => {
    await expect(decryptVault('{"merhaba": 1}', 'x')).rejects.toThrow('Parola yanlış veya dosya bozuk')
    await expect(decryptVault('bozuk', 'x')).rejects.toThrow('Parola yanlış veya dosya bozuk')
  })

  it('uses a fresh salt and nonce each time', async () => {
    expect(await encryptVault(vault, 'parola-12345')).not.toBe(await encryptVault(vault, 'parola-12345'))
  })
})
