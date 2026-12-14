#!/usr/bin/env node
// Verifies binary integrity of all web fonts under src/assets/ and font entries in src/theme-assets.json.
// Catches CRLF corruption, truncated tables, and invalid WOFF/WOFF2 streams in CI and local checks.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FONT_EXT_RE = /\.(ttf|otf|woff2?)$/i;

function sfntChecksum(buf, offset, length) {
  let sum = 0;
  const end = offset + length;
  let i = offset;
  while (i + 4 <= end) {
    sum = (sum + buf.readUInt32BE(i)) >>> 0;
    i += 4;
  }
  if (i < end) {
    let tail = 0;
    for (let shift = 24; i < end; i++, shift -= 8) {
      tail |= buf[i] << shift;
    }
    sum = (sum + (tail >>> 0)) >>> 0;
  }
  return sum >>> 0;
}

function readUIntBase128(buf, pos) {
  let accum = 0;
  for (let i = 0; i < 5; i++) {
    if (pos >= buf.length) throw new Error('truncated UIntBase128');
    const b = buf[pos++];
    if (i === 0 && b === 0x80) throw new Error('non-minimal UIntBase128');
    if (accum & 0xfe000000) throw new Error('UIntBase128 overflow');
    accum = ((accum << 7) | (b & 0x7f)) >>> 0;
    if ((b & 0x80) === 0) return [accum, pos];
  }
  throw new Error('UIntBase128 exceeds 5 bytes');
}

export function validateFontBuffer(buf, label = 'font') {
  if (!Buffer.isBuffer(buf) || buf.length < 12) {
    return `${label}: file too small (${buf?.length ?? 0} bytes)`;
  }
  const sig = buf.toString('latin1', 0, 4);

  if (sig === 'wOF2') {
    if (buf.length < 48) return `${label}: WOFF2 header truncated`;
    const declaredLen = buf.readUInt32BE(8);
    const numTables = buf.readUInt16BE(12);
    const reserved = buf.readUInt16BE(14);
    const totalSfntSize = buf.readUInt32BE(16);
    const totalCompressedSize = buf.readUInt32BE(20);
    if (declaredLen !== buf.length) {
      return `${label}: WOFF2 declared length ${declaredLen} != actual ${buf.length}`;
    }
    if (numTables === 0 || reserved !== 0 || totalSfntSize === 0 || totalCompressedSize === 0) {
      return `${label}: invalid WOFF2 header metadata`;
    }
    // Walk WOFF2 table directory to locate the compressed Brotli stream.
    let pos = 48;
    try {
      for (let i = 0; i < numTables; i++) {
        if (pos >= buf.length) return `${label}: WOFF2 table directory truncated`;
        const flags = buf[pos++];
        const tagIdx = flags & 0x3f;
        const transformVer = (flags >>> 6) & 0x03;
        if (tagIdx === 63) {
          if (pos + 4 > buf.length) return `${label}: WOFF2 custom tag truncated`;
          pos += 4;
        }
        const [, nextPos] = readUIntBase128(buf, pos);
        pos = nextPos;
        // glyf (idx 10) and loca (idx 11) have transformLength when transformVer === 0;
        // other tables have transformLength when transformVer !== 0.
        const isGlyfOrLoca = tagIdx === 10 || tagIdx === 11;
        const hasTransformLen = isGlyfOrLoca ? transformVer === 0 : transformVer !== 0;
        if (hasTransformLen) {
          const [, nextPos2] = readUIntBase128(buf, pos);
          pos = nextPos2;
        }
      }
    } catch (err) {
      return `${label}: WOFF2 directory parse failed (${err.message})`;
    }
    if (pos + totalCompressedSize > buf.length) {
      return `${label}: WOFF2 compressed stream out of bounds (${pos + totalCompressedSize} > ${buf.length})`;
    }
    try {
      const decompressed = zlib.brotliDecompressSync(buf.subarray(pos, pos + totalCompressedSize));
      if (!decompressed.length) return `${label}: WOFF2 Brotli stream decompressed to 0 bytes`;
    } catch (err) {
      return `${label}: WOFF2 Brotli decompression failed (${err.message})`;
    }
    return null;
  }

  if (sig === 'wOFF') {
    if (buf.length < 44) return `${label}: WOFF header truncated`;
    const declaredLen = buf.readUInt32BE(8);
    const numTables = buf.readUInt16BE(12);
    if (declaredLen !== buf.length) {
      return `${label}: WOFF declared length ${declaredLen} != actual ${buf.length}`;
    }
    if (numTables === 0 || 44 + numTables * 20 > buf.length) {
      return `${label}: WOFF table directory truncated`;
    }
    for (let i = 0; i < numTables; i++) {
      const base = 44 + i * 20;
      const tag = buf.toString('latin1', base, base + 4);
      const off = buf.readUInt32BE(base + 4);
      const compLen = buf.readUInt32BE(base + 8);
      const origLen = buf.readUInt32BE(base + 12);
      if (off + compLen > buf.length) {
        return `${label}: WOFF table ${tag} exceeds file length`;
      }
      if (compLen < origLen) {
        try {
          const inflated = zlib.inflateSync(buf.subarray(off, off + compLen));
          if (inflated.length !== origLen) {
            return `${label}: WOFF table ${tag} inflated length ${inflated.length} != ${origLen}`;
          }
        } catch (err) {
          return `${label}: WOFF table ${tag} zlib inflate failed (${err.message})`;
        }
      }
    }
    return null;
  }

  const sfntHex = buf.subarray(0, 4).toString('hex');
  if (sfntHex !== '00010000' && sig !== 'OTTO' && sig !== 'true') {
    return `${label}: unsupported font signature (${sfntHex})`;
  }
  const numTables = buf.readUInt16BE(4);
  if (numTables === 0 || 12 + numTables * 16 > buf.length) {
    return `${label}: SFNT table directory truncated`;
  }
  for (let i = 0; i < numTables; i++) {
    const base = 12 + i * 16;
    const tag = buf.toString('latin1', base, base + 4);
    const expectedSum = buf.readUInt32BE(base + 4);
    const off = buf.readUInt32BE(base + 8);
    const len = buf.readUInt32BE(base + 12);
    if (off + len > buf.length) {
      return `${label}: SFNT table ${tag} out of bounds (${off + len} > ${buf.length})`;
    }
    if (tag !== 'head') {
      const actualSum = sfntChecksum(buf, off, len);
      if (actualSum !== expectedSum) {
        return `${label}: SFNT table ${tag} checksum mismatch (got 0x${actualSum.toString(16)}, want 0x${expectedSum.toString(16)})`;
      }
    }
  }
  const wholeSum = sfntChecksum(buf, 0, buf.length);
  if (wholeSum !== 0xb1b0afba) {
    return `${label}: SFNT whole-font checksum 0x${wholeSum.toString(16)} != 0xb1b0afba`;
  }
  return null;
}

export function checkFonts(rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')) {
  const assetsDir = path.join(rootDir, 'src/assets');
  const errors = [];
  const checked = [];

  const entries = fs.readdirSync(assetsDir, { recursive: true })
    .filter((rel) => FONT_EXT_RE.test(rel))
    .sort();

  for (const rel of entries) {
    const full = path.join(assetsDir, rel);
    const label = path.posix.join('src/assets', rel.replace(/\\/g, '/'));
    const buf = fs.readFileSync(full);
    const err = validateFontBuffer(buf, label);
    if (err) errors.push(err);
    checked.push({ file: label, bytes: buf.length, ok: !err });
  }

  const manifestPath = path.join(rootDir, 'src/theme-assets.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const [key, item] of Object.entries(manifest)) {
    const isFont = String(item?.type || '').startsWith('font/') || FONT_EXT_RE.test(String(item?.file || ''));
    if (!isFont) continue;
    const full = path.join(assetsDir, item.file);
    if (!fs.existsSync(full)) {
      errors.push(`theme-assets.json[${key}]: missing font file src/assets/${item.file}`);
    }
  }

  return { ok: errors.length === 0, checked, errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = checkFonts();
  if (!result.ok) {
    console.error('Font integrity check FAILED:\n - ' + result.errors.join('\n - '));
    process.exit(1);
  }
  console.log(`PASS fonts: ${result.checked.length} font file(s) verified (${result.checked.map(f => `${f.file} ${f.bytes}B`).join(', ')})`);
}
