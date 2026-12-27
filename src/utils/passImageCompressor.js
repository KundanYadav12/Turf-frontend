/**
 * Client-side automatic image compression utility for Pass Background Images.
 * Guarantees uploaded images stay under 500 KB while preserving visual quality.
 */

const MAX_SIZE_BYTES_DEFAULT = 500 * 1024;
const TARGET_SIZE_BYTES = 460 * 1024;
const MAX_DIMENSION_DEFAULT = 1600;

export function getBase64ByteSize(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return 0;
  const commaIdx = dataUrl.indexOf(',');
  const base64Part = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const padding = base64Part.endsWith('==') ? 2 : base64Part.endsWith('=') ? 1 : 0;
  return Math.round((base64Part.length * 3) / 4 - padding);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, cleanup: () => URL.revokeObjectURL(objectUrl) });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Invalid or unsupported image file.'));
    };
    img.src = objectUrl;
  });
}

export async function compressPassBackgroundImage(file, options = {}) {
  const maxSizeBytes = options.maxSizeBytes || MAX_SIZE_BYTES_DEFAULT;
  const targetBytes = Math.min(maxSizeBytes - 15 * 1024, TARGET_SIZE_BYTES);
  const maxDimension = options.maxDimension || MAX_DIMENSION_DEFAULT;

  if (!file) {
    throw new Error('No image file provided.');
  }

  const originalSizeBytes = file.size;
  const { img, cleanup } = await loadImageFromFile(file);

  try {
    const origWidth = img.naturalWidth || img.width;
    const origHeight = img.naturalHeight || img.height;

    if (originalSizeBytes <= maxSizeBytes && origWidth <= maxDimension && origHeight <= maxDimension) {
      const dataUrl = await readFileAsDataUrl(file);
      const byteSize = getBase64ByteSize(dataUrl);
      if (byteSize <= maxSizeBytes) {
        return {
          dataUrl,
          sizeBytes: byteSize,
          originalSizeBytes,
          wasCompressed: false,
          width: origWidth,
          height: origHeight
        };
      }
    }

    let currentWidth = origWidth;
    let currentHeight = origHeight;
    if (currentWidth > maxDimension || currentHeight > maxDimension) {
      if (currentWidth > currentHeight) {
        currentHeight = Math.round((currentHeight * maxDimension) / currentWidth);
        currentWidth = maxDimension;
      } else {
        currentWidth = Math.round((currentWidth * maxDimension) / currentHeight);
        currentHeight = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    const qualitySteps = [0.92, 0.86, 0.80, 0.74, 0.68, 0.60, 0.52];

    let bestDataUrl = null;
    let bestSizeBytes = Infinity;

    for (let pass = 0; pass < 3; pass++) {
      canvas.width = currentWidth;
      canvas.height = currentHeight;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, currentWidth, currentHeight);
      ctx.drawImage(img, 0, 0, currentWidth, currentHeight);

      for (const quality of qualitySteps) {
        const candidate = canvas.toDataURL('image/jpeg', quality);
        const bytes = getBase64ByteSize(candidate);
        if (bytes < bestSizeBytes) {
          bestDataUrl = candidate;
          bestSizeBytes = bytes;
        }
        if (bytes <= targetBytes) {
          return {
            dataUrl: candidate,
            sizeBytes: bytes,
            originalSizeBytes,
            wasCompressed: true,
            width: currentWidth,
            height: currentHeight
          };
        }
      }

      currentWidth = Math.max(480, Math.round(currentWidth * 0.75));
      currentHeight = Math.max(320, Math.round(currentHeight * 0.75));
    }

    if (bestDataUrl && bestSizeBytes <= maxSizeBytes) {
      return {
        dataUrl: bestDataUrl,
        sizeBytes: bestSizeBytes,
        originalSizeBytes,
        wasCompressed: true,
        width: currentWidth,
        height: currentHeight
      };
    }

    throw new Error('Image could not be compressed under 500 KB. Please choose a smaller image.');
  } finally {
    cleanup();
  }
}

