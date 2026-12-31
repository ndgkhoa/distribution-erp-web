interface Signature {
  readonly mediaType: string
  readonly pattern: RegExp
}

const SIGNATURES: readonly Signature[] = [
  { mediaType: 'image/jpeg', pattern: /^\u00ff\u00d8\u00ff/ },
  { mediaType: 'image/png', pattern: /^\u0089PNG\r\n\u001a\n/ },
  { mediaType: 'image/webp', pattern: /^RIFF[\s\S]{4}WEBP/ },
]

const SIGNATURE_LENGTH = 12

export function recogniseImage(content: ArrayBuffer): string | undefined {
  const start = String.fromCharCode(...new Uint8Array(content).subarray(0, SIGNATURE_LENGTH))
  return SIGNATURES.find(({ pattern }) => pattern.test(start))?.mediaType
}
