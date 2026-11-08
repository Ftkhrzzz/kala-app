const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function createPng(width, height, getPixel) {
  // 1 scanline = 1 filter byte (0) + width * 4 bytes (RGBA)
  const rowStride = 1 + width * 4;
  const rawData = Buffer.alloc(rowStride * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowStride;
    rawData[rowOffset] = 0; // Filter type None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixel(x, y, width, height);
      const pixelOffset = rowOffset + 1 + x * 4;
      rawData[pixelOffset] = r;
      rawData[pixelOffset + 1] = g;
      rawData[pixelOffset + 2] = b;
      rawData[pixelOffset + 3] = a;
    }
  }

  const deflated = zlib.deflateSync(rawData);

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // 8-bit depth
  ihdrData[9] = 6; // Color type 6 (RGBA)
  ihdrData[10] = 0; // Compression
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // Interlace

  const ihdrChunk = makeChunk('IHDR', ihdrData);
  const idatChunk = makeChunk('IDAT', deflated);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function makeChunk(type, data) {
  const len = data.length;
  const header = Buffer.alloc(8);
  header.writeUInt32BE(len, 0);
  header.write(type, 4, 4, 'ascii');

  const crcData = Buffer.concat([header.subarray(4, 8), data]);
  const crc = zlib.crc32(crcData);

  const footer = Buffer.alloc(4);
  footer.writeUInt32BE(crc >>> 0, 0);

  return Buffer.concat([header, data, footer]);
}

// Generate Kala icon: rounded rect with violet-to-pink gradient and white heart
function renderKalaIcon(x, y, width, height) {
  const nx = x / width;
  const ny = y / height;

  // Background rounded rectangle
  const cornerRadius = 0.25; // 25% of size
  const dx = Math.max(0, Math.max(cornerRadius - nx, nx - (1 - cornerRadius)));
  const dy = Math.max(0, Math.max(cornerRadius - ny, ny - (1 - cornerRadius)));
  const distFromCorner = Math.sqrt(dx * dx + dy * dy);
  
  if (distFromCorner > cornerRadius) {
    return [0, 0, 0, 0]; // Transparent outside rounded corner
  }

  // Gradient: Primary #6B46C1 (107, 70, 193) to Accent #FF7B9C (255, 123, 156)
  const t = (nx + ny) / 2;
  let r = Math.round(107 + (255 - 107) * t);
  let g = Math.round(70 + (123 - 70) * t);
  let b = Math.round(193 + (156 - 193) * t);
  let a = 255;

  // Center heart coordinates (-1 to 1 space)
  const hx = (nx - 0.5) * 2.8;
  const hy = (0.52 - ny) * 2.8; // inverted Y

  // Heart formula: (x^2 + y^2 - 1)^3 - x^2 * y^3 <= 0
  const f = Math.pow(hx * hx + hy * hy - 1, 3) - hx * hx * Math.pow(hy, 3);
  if (f <= 0.05) {
    // White heart with slight smoothing
    return [255, 255, 255, 255];
  }

  return [r, g, b, a];
}

const outDir = path.join(__dirname, '..', 'public', 'icons');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

[192, 512].forEach((size) => {
  const png = createPng(size, size, renderKalaIcon);
  const outPath = path.join(outDir, `icon-${size}x${size}.png`);
  fs.writeFileSync(outPath, png);
  console.log(`Generated: ${outPath} (${png.length} bytes)`);
});
