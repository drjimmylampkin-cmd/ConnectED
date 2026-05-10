/**
 * Lightweight magic-byte sniffing for the most common upload mime types.
 *
 * Browser-supplied `file.type` is trivially forgeable. This module reads the
 * first 16 bytes and confirms the actual file format matches the claimed
 * type for image, PDF, video, and Office formats. Plain text, MP3, and
 * audio/wav are best-effort: the function returns `true` (allowed) when
 * no magic-byte rule exists for the claimed type.
 */

const PREFIX_RULES: Array<{ mime: string; magic: number[] }> = [
  { mime: 'image/jpeg',                                                                      magic: [0xff, 0xd8, 0xff] },
  { mime: 'image/png',                                                                       magic: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: 'image/gif',                                                                       magic: [0x47, 0x49, 0x46, 0x38] },
  { mime: 'application/pdf',                                                                 magic: [0x25, 0x50, 0x44, 0x46] },
  { mime: 'application/msword',                                                              magic: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1] },
  { mime: 'application/vnd.ms-excel',                                                        magic: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1] },
  // DOCX / XLSX are ZIP containers — we can only verify ZIP framing.
  { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',         magic: [0x50, 0x4b, 0x03, 0x04] },
  { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',               magic: [0x50, 0x4b, 0x03, 0x04] },
  { mime: 'video/webm',                                                                      magic: [0x1a, 0x45, 0xdf, 0xa3] },
  { mime: 'audio/wav',                                                                       magic: [0x52, 0x49, 0x46, 0x46] }, // RIFF — followed by WAVE at offset 8
];

function matches(bytes: Uint8Array, magic: number[]): boolean {
  if (bytes.length < magic.length) return false;
  for (let i = 0; i < magic.length; i++) {
    if (bytes[i] !== magic[i]) return false;
  }
  return true;
}

/**
 * Return true if the first bytes of the file plausibly match the claimed
 * mime type. Returns true (allowed) for types that have no fixed magic
 * (text/plain, audio/mpeg, image/webp).
 *
 * For image/webp we check `RIFF....WEBP`.
 * For video/mp4 we check the `ftyp` box at offset 4.
 */
export function magicMatches(claimedMime: string, bytes: Uint8Array): boolean {
  if (claimedMime === 'image/webp') {
    return bytes.length >= 12 &&
      matches(bytes, [0x52, 0x49, 0x46, 0x46]) &&
      bytes[8]  === 0x57 && bytes[9]  === 0x45 &&
      bytes[10] === 0x42 && bytes[11] === 0x50;
  }
  if (claimedMime === 'video/mp4') {
    return bytes.length >= 12 &&
      bytes[4] === 0x66 && bytes[5] === 0x74 &&
      bytes[6] === 0x79 && bytes[7] === 0x70;
  }
  if (claimedMime === 'audio/wav') {
    return bytes.length >= 12 &&
      matches(bytes, [0x52, 0x49, 0x46, 0x46]) &&
      bytes[8]  === 0x57 && bytes[9]  === 0x41 &&
      bytes[10] === 0x56 && bytes[11] === 0x45;
  }

  const rule = PREFIX_RULES.find(r => r.mime === claimedMime);
  if (!rule) return true; // no rule → best-effort allow
  return matches(bytes, rule.magic);
}
