import { describe, it, expect } from 'vitest';
import { magicMatches } from '@/lib/storage/sniff';

function bytes(...b: number[]): Uint8Array {
  return Uint8Array.from(b);
}

describe('storage.magicMatches', () => {
  it('accepts a real PNG header', () => {
    expect(magicMatches('image/png', bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00))).toBe(true);
  });

  it('rejects when bytes claim PNG but are JPEG', () => {
    expect(magicMatches('image/png', bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(false);
  });

  it('accepts a real JPEG header', () => {
    expect(magicMatches('image/jpeg', bytes(0xff, 0xd8, 0xff, 0xe0, 0x00))).toBe(true);
  });

  it('accepts WEBP only when both RIFF and WEBP markers are present', () => {
    const valid = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50);
    expect(magicMatches('image/webp', valid)).toBe(true);
    const wrongMarker = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45);
    expect(magicMatches('image/webp', wrongMarker)).toBe(false); // WAVE, not WEBP
  });

  it('accepts WAV with RIFF + WAVE', () => {
    const valid = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45);
    expect(magicMatches('audio/wav', valid)).toBe(true);
  });

  it('accepts MP4 with ftyp box at offset 4', () => {
    const valid = bytes(0, 0, 0, 32, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32);
    expect(magicMatches('video/mp4', valid)).toBe(true);
    const noFtyp = bytes(0, 0, 0, 32, 0xaa, 0xbb, 0xcc, 0xdd, 0, 0, 0, 0);
    expect(magicMatches('video/mp4', noFtyp)).toBe(false);
  });

  it('accepts PDF', () => {
    expect(magicMatches('application/pdf', bytes(0x25, 0x50, 0x44, 0x46, 0x2d))).toBe(true);
    expect(magicMatches('application/pdf', bytes(0xff, 0xd8, 0xff))).toBe(false);
  });

  it('accepts DOCX (ZIP magic)', () => {
    const docx = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    expect(magicMatches(docx, bytes(0x50, 0x4b, 0x03, 0x04))).toBe(true);
    expect(magicMatches(docx, bytes(0x00, 0x00, 0x00, 0x00))).toBe(false);
  });

  it('best-effort allows types with no fixed magic', () => {
    expect(magicMatches('text/plain', bytes(0x48, 0x69))).toBe(true);
    expect(magicMatches('audio/mpeg', bytes(0x00))).toBe(true); // MP3 has no fixed magic
  });
});
