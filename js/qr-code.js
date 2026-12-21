/**
 * AAHL Lab — Offline ISO/IEC 18004 QR Code SVG Generator (js/qr-code.js)
 * Supports UTF-8 Byte Mode, Error Correction Level M (15% recovery),
 * Versions 1..12 (up to 287 UTF-8 bytes), full Reed-Solomon ECC,
 * and standard 8-mask penalty selection. Zero external dependencies.
 */
(function(global){
  'use strict';

  // GF(256) tables with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D)
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF(){
    let x = 1;
    for(let i = 0; i < 255; i++){
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if(x & 0x100) x ^= 0x11d;
    }
    for(let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b){
    if(a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree){
    let poly = [1];
    for(let i = 0; i < degree; i++){
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for(let j = 0; j < poly.length; j++){
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(data, ecCount){
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(ecCount);
    for(let i = 0; i < data.length; i++){
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecCount - 1] = 0;
      if(factor !== 0){
        for(let j = 0; j < ecCount; j++){
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  // ISO/IEC 18004 Version specs for Error Correction Level M (index = version 1..12)
  // Format: [totalDataCodewords, ecPerBlock, numBlocksGroup1, dataPerBlockG1, numBlocksGroup2, dataPerBlockG2]
  const VER_M = [
    null,
    [16,  10, 1, 16, 0,  0], // V1  (21x21)
    [28,  16, 1, 28, 0,  0], // V2  (25x25)
    [44,  26, 1, 44, 0,  0], // V3  (29x29)
    [64,  18, 2, 32, 0,  0], // V4  (33x33)
    [86,  24, 2, 43, 0,  0], // V5  (37x37)
    [108, 16, 4, 27, 0,  0], // V6  (41x41)
    [124, 18, 4, 31, 0,  0], // V7  (45x45)
    [154, 22, 2, 38, 2, 39], // V8  (49x49)
    [182, 22, 3, 36, 2, 37], // V9  (53x53)
    [216, 26, 4, 43, 1, 44], // V10 (57x57)
    [254, 30, 1, 50, 4, 51], // V11 (61x61)
    [290, 22, 6, 36, 2, 37]  // V12 (65x65)
  ];

  // Alignment pattern center coordinates per version (1..12)
  const ALIGN_POS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58]
  ];

  function toUtf8Bytes(str){
    const s = String(str == null ? '' : str);
    if(typeof TextEncoder !== 'undefined'){
      return Array.from(new TextEncoder().encode(s));
    }
    const bytes = [];
    for(let i = 0; i < s.length; i++){
      let c = s.charCodeAt(i);
      if(c < 0x80){
        bytes.push(c);
      }else if(c < 0x800){
        bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      }else if((c & 0xfc00) === 0xd800 && i + 1 < s.length){
        const next = s.charCodeAt(++i);
        c = 0x10000 + (((c & 0x3ff) << 10) | (next & 0x3ff));
        bytes.push(
          0xf0 | (c >> 18),
          0x80 | ((c >> 12) & 0x3f),
          0x80 | ((c >> 6) & 0x3f),
          0x80 | (c & 0x3f)
        );
      }else{
        bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return bytes;
  }

  function pickVersion(byteLen){
    for(let v = 1; v < VER_M.length; v++){
      const countBits = v <= 9 ? 8 : 16;
      const capBits = VER_M[v][0] * 8;
      const neededBits = 4 + countBits + byteLen * 8;
      if(neededBits <= capBits) return v;
    }
    return VER_M.length - 1;
  }

  function buildCodewords(bytes, version){
    const spec = VER_M[version];
    const totalData = spec[0];
    const countBits = version <= 9 ? 8 : 16;
    const maxBytes = Math.floor((totalData * 8 - 4 - countBits) / 8);
    const payload = bytes.length > maxBytes ? bytes.slice(0, maxBytes) : bytes;

    const bits = [];
    const pushBits = (val, len) => {
      for(let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    // Byte mode indicator (0100) + length + data
    pushBits(0b0100, 4);
    pushBits(payload.length, countBits);
    for(let i = 0; i < payload.length; i++) pushBits(payload[i], 8);

    // Terminator (up to 4 zero bits)
    const capBits = totalData * 8;
    const termLen = Math.min(4, capBits - bits.length);
    for(let i = 0; i < termLen; i++) bits.push(0);

    // Pad to byte boundary
    while(bits.length % 8 !== 0) bits.push(0);

    const dataCodewords = [];
    for(let i = 0; i < bits.length; i += 8){
      let b = 0;
      for(let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataCodewords.push(b);
    }

    // Pad bytes 0xEC, 0x11
    let padToggle = 0;
    while(dataCodewords.length < totalData){
      dataCodewords.push(padToggle === 0 ? 0xec : 0x11);
      padToggle ^= 1;
    }

    // Split into RS blocks & interleave
    const ecPerBlock = spec[1];
    const g1Blocks = spec[2], g1Data = spec[3];
    const g2Blocks = spec[4], g2Data = spec[5];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for(let i = 0; i < g1Blocks; i++){
      const blk = dataCodewords.slice(offset, offset + g1Data);
      offset += g1Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeRemainder(blk, ecPerBlock));
    }
    for(let i = 0; i < g2Blocks; i++){
      const blk = dataCodewords.slice(offset, offset + g2Data);
      offset += g2Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeRemainder(blk, ecPerBlock));
    }

    const out = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for(let i = 0; i < maxDataLen; i++){
      for(let b = 0; b < dataBlocks.length; b++){
        if(i < dataBlocks[b].length) out.push(dataBlocks[b][i]);
      }
    }
    for(let i = 0; i < ecPerBlock; i++){
      for(let b = 0; b < ecBlocks.length; b++){
        out.push(ecBlocks[b][i]);
      }
    }
    return out;
  }

  function makeFormatBits(maskPattern){
    // EC Level M = 0b00
    const data = (0b00 << 3) | (maskPattern & 7);
    let rem = data;
    for(let i = 0; i < 10; i++){
      rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function makeVersionBits(version){
    let rem = version;
    for(let i = 0; i < 12; i++){
      rem = (rem << 1) ^ (((rem >>> 11) & 1) * 0x1f25);
    }
    return (version << 12) | rem;
  }

  function drawFunctionPatterns(version){
    const size = version * 4 + 17;
    const mod = Array.from({length: size}, () => new Uint8Array(size));
    const isFunc = Array.from({length: size}, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if(r >= 0 && r < size && c >= 0 && c < size){
        mod[r][c] = dark ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    // Finder patterns + separators
    const drawFinder = (r0, c0) => {
      for(let dr = -1; dr <= 7; dr++){
        for(let dc = -1; dc <= 7; dc++){
          const r = r0 + dr, c = c0 + dc;
          if(r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inOuter && (
            dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          );
          setFunc(r, c, dark);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const pos = ALIGN_POS[version] || [];
    for(let i = 0; i < pos.length; i++){
      for(let j = 0; j < pos.length; j++){
        const cr = pos[i], cc = pos[j];
        if((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) continue;
        for(let dr = -2; dr <= 2; dr++){
          for(let dc = -2; dc <= 2; dc++){
            const d = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(cr + dr, cc + dc, d !== 1);
          }
        }
      }
    }

    // Timing patterns
    for(let i = 8; i < size - 8; i++){
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Reserve format info strips + fixed dark module
    for(let i = 0; i <= 8; i++){
      if(!isFunc[8][i]) setFunc(8, i, false);
      if(!isFunc[i][8]) setFunc(i, 8, false);
    }
    for(let i = size - 8; i < size; i++){
      if(!isFunc[8][i]) setFunc(8, i, false);
      if(!isFunc[i][8]) setFunc(i, 8, false);
    }
    setFunc(size - 8, 8, true);

    // Version info (V7+)
    if(version >= 7){
      const vBits = makeVersionBits(version);
      for(let i = 0; i < 18; i++){
        const dark = ((vBits >>> i) & 1) !== 0;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, dark);
        setFunc(b, a, dark);
      }
    }

    return { size, mod, isFunc };
  }

  function placeFormatBits(mod, size, maskPattern){
    const bits = makeFormatBits(maskPattern);
    // Around top-left finder
    for(let i = 0; i <= 5; i++) mod[8][i] = (bits >>> (14 - i)) & 1;
    mod[8][7] = (bits >>> 8) & 1;
    mod[8][8] = (bits >>> 7) & 1;
    mod[7][8] = (bits >>> 6) & 1;
    for(let i = 9; i < 15; i++) mod[14 - i][8] = (bits >>> (14 - i)) & 1;

    // Split between bottom-left (bits 14..8 bottom-to-top) and top-right (bits 7..0 left-to-right)
    for(let i = 0; i < 8; i++) mod[8][size - 1 - i] = (bits >>> i) & 1;
    for(let i = 0; i < 7; i++) mod[size - 1 - i][8] = (bits >>> (14 - i)) & 1;
  }

  function placeDataBits(mod, isFunc, size, codewords){
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;
    for(let right = size - 1; right >= 1; right -= 2){
      if(right === 6) right = 5;
      for(let vert = 0; vert < size; vert++){
        const r = upward ? (size - 1 - vert) : vert;
        for(let j = 0; j < 2; j++){
          const c = right - j;
          if(isFunc[r][c]) continue;
          let dark = 0;
          if(bitIdx < totalBits){
            dark = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          }
          mod[r][c] = dark;
          bitIdx++;
        }
      }
      upward = !upward;
    }
  }

  function maskBit(mask, r, c){
    switch(mask){
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function computePenalty(mod, size){
    let score = 0;
    // Rule 1: adjacent same-color runs >= 5
    for(let r = 0; r < size; r++){
      let runColor = mod[r][0], runLen = 1;
      for(let c = 1; c < size; c++){
        if(mod[r][c] === runColor){ runLen++; }
        else{
          if(runLen >= 5) score += 3 + (runLen - 5);
          runColor = mod[r][c]; runLen = 1;
        }
      }
      if(runLen >= 5) score += 3 + (runLen - 5);
    }
    for(let c = 0; c < size; c++){
      let runColor = mod[0][c], runLen = 1;
      for(let r = 1; r < size; r++){
        if(mod[r][c] === runColor){ runLen++; }
        else{
          if(runLen >= 5) score += 3 + (runLen - 5);
          runColor = mod[r][c]; runLen = 1;
        }
      }
      if(runLen >= 5) score += 3 + (runLen - 5);
    }
    // Rule 2: 2x2 blocks of same color
    for(let r = 0; r < size - 1; r++){
      for(let c = 0; c < size - 1; c++){
        const v = mod[r][c];
        if(v === mod[r][c + 1] && v === mod[r + 1][c] && v === mod[r + 1][c + 1]) score += 3;
      }
    }
    // Rule 3: finder-like patterns in rows/cols
    const checkPat = (arr) => {
      for(let i = 0; i <= arr.length - 11; i++){
        const p1 = arr[i]===1 && arr[i+1]===0 && arr[i+2]===1 && arr[i+3]===1 && arr[i+4]===1 && arr[i+5]===0 && arr[i+6]===1 && arr[i+7]===0 && arr[i+8]===0 && arr[i+9]===0 && arr[i+10]===0;
        const p2 = arr[i]===0 && arr[i+1]===0 && arr[i+2]===0 && arr[i+3]===0 && arr[i+4]===1 && arr[i+5]===0 && arr[i+6]===1 && arr[i+7]===1 && arr[i+8]===1 && arr[i+9]===0 && arr[i+10]===1;
        if(p1 || p2) score += 40;
      }
    };
    for(let r = 0; r < size; r++) checkPat(mod[r]);
    const colArr = new Uint8Array(size);
    for(let c = 0; c < size; c++){
      for(let r = 0; r < size; r++) colArr[r] = mod[r][c];
      checkPat(colArr);
    }
    // Rule 4: balance of dark modules
    let dark = 0;
    for(let r = 0; r < size; r++) for(let c = 0; c < size; c++) if(mod[r][c]) dark++;
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function encodeQRMatrix(text){
    const bytes = toUtf8Bytes(text);
    const version = pickVersion(bytes.length);
    const codewords = buildCodewords(bytes, version);
    const base = drawFunctionPatterns(version);
    placeDataBits(base.mod, base.isFunc, base.size, codewords);

    let bestMask = 0;
    let bestScore = Infinity;
    let bestMod = null;

    for(let mask = 0; mask < 8; mask++){
      const cand = base.mod.map(row => new Uint8Array(row));
      for(let r = 0; r < base.size; r++){
        for(let c = 0; c < base.size; c++){
          if(!base.isFunc[r][c] && maskBit(mask, r, c)) cand[r][c] ^= 1;
        }
      }
      placeFormatBits(cand, base.size, mask);
      const sc = computePenalty(cand, base.size);
      if(sc < bestScore){
        bestScore = sc;
        bestMask = mask;
        bestMod = cand;
      }
    }
    return { version, mask: bestMask, size: base.size, modules: bestMod };
  }

  function renderQRSvg(text, opts){
    const o = opts || {};
    const px = Number(o.sizePx) || 64;
    const quiet = Number(o.quietZone != null ? o.quietZone : 2);
    const fg = o.fg || '#0f2942';
    const bg = o.bg || '#ffffff';
    const qr = encodeQRMatrix(text);
    const dim = qr.size + quiet * 2;
    let pathD = '';
    for(let r = 0; r < qr.size; r++){
      for(let c = 0; c < qr.size; c++){
        if(qr.modules[r][c]){
          pathD += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return `<svg width="${px}" height="${px}" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" style="background:${bg};border:1px solid #cbd5e1;border-radius:4px"><rect width="100%" height="100%" fill="${bg}"/><path d="${pathD}" fill="${fg}"/></svg>`;
  }

  const api = { encodeQRMatrix, renderQRSvg };
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
  if(global) global.AAHLQR = api;
})(typeof window !== 'undefined' ? window : globalThis);
