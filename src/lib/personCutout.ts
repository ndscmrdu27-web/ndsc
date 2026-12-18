/**
 * Client-side portrait background removal & tight person cutout utility.
 * Runs fully offline in browser Canvas using border-color clustering,
 * geodesic edge-aware flood segmentation, skin/foreground protection,
 * alpha matting + halo decontamination, and tight bottom-aligned cropping.
 */

export interface PersonCutoutResult {
  ok: true;
  dataUrl: string;
  isCutout: true;
}

export interface PersonCutoutError {
  ok: false;
  error: string;
}

const MAX_WORK_DIM = 360;
const MAX_OUTPUT_DIM = 420;
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB input file cap before client-side resize

interface ColorCluster {
  l: number;
  a: number;
  b: number;
  count: number;
}

function rgbToLabLike(r: number, g: number, b: number): [number, number, number] {
  // Fast perceptual opponent color space approximation (L, warm-cool, yellow-blue)
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  const a = (r - g) * 0.85;
  const cb = (0.5 * (r + g) - b) * 0.85;
  return [l, a, cb];
}

function labDist(
  l1: number,
  a1: number,
  b1: number,
  l2: number,
  a2: number,
  b2: number
): number {
  const dl = l1 - l2;
  const da = a1 - a2;
  const db = b1 - b2;
  return Math.sqrt(dl * dl * 0.55 + da * da * 1.2 + db * db * 1.15);
}

function isLikelySkin(r: number, g: number, b: number): boolean {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return y > 55 && cb >= 78 && cb <= 128 && cr >= 132 && cr <= 176 && r > b;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function encodeCanvasBestTransparency(canvas: HTMLCanvasElement): string {
  const webpUrl = canvas.toDataURL('image/webp', 0.9);
  if (webpUrl.startsWith('data:image/webp')) {
    return webpUrl;
  }
  return canvas.toDataURL('image/png');
}

function buildBorderClusters(
  data: Uint8ClampedArray,
  w: number,
  h: number
): ColorCluster[] {
  const samples: Array<[number, number, number]> = [];
  const stepX = Math.max(1, Math.floor(w / 48));
  const stepY = Math.max(1, Math.floor(h / 48));

  const pushPx = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 40) return;
    samples.push(rgbToLabLike(data[idx], data[idx + 1], data[idx + 2]));
  };

  // Top edge & upper-mid left/right borders
  for (let x = 0; x < w; x += stepX) {
    pushPx(x, 0);
    if (h > 4) pushPx(x, 2);
  }
  const sideLimit = Math.floor(h * 0.85);
  for (let y = 0; y < sideLimit; y += stepY) {
    pushPx(0, y);
    pushPx(w - 1, y);
    if (w > 4) {
      pushPx(2, y);
      pushPx(w - 3, y);
    }
  }
  // Outer bottom corners (avoid bottom center where torso meets edge)
  const cornerW = Math.floor(w * 0.14);
  for (let x = 0; x < cornerW; x += stepX) {
    pushPx(x, h - 1);
    pushPx(w - 1 - x, h - 1);
  }

  const clusters: ColorCluster[] = [];
  const mergeThresh = 22;

  for (const [l, a, b] of samples) {
    let matched: ColorCluster | null = null;
    let bestD = Infinity;
    for (const c of clusters) {
      const d = labDist(l, a, b, c.l, c.a, c.b);
      if (d < mergeThresh && d < bestD) {
        bestD = d;
        matched = c;
      }
    }
    if (matched) {
      const n = matched.count + 1;
      matched.l = (matched.l * matched.count + l) / n;
      matched.a = (matched.a * matched.count + a) / n;
      matched.b = (matched.b * matched.count + b) / n;
      matched.count = n;
    } else if (clusters.length < 16) {
      clusters.push({ l, a, b, count: 1 });
    }
  }

  clusters.sort((x, y) => y.count - x.count);
  const minSupport = Math.max(2, Math.floor(samples.length * 0.03));
  const dominant = clusters.filter((c) => c.count >= minSupport).slice(0, 6);
  return dominant.length > 0 ? dominant : clusters.slice(0, 3);
}

export async function removePersonBackground(
  file: File
): Promise<PersonCutoutResult | PersonCutoutError> {
  if (!file.type.startsWith('image/')) {
    return {
      ok: false,
      error: 'Please select a valid image file (PNG, JPG, WebP).',
    };
  }
  if (file.size > MAX_BYTES) {
    return {
      ok: false,
      error: 'Selected image is too large (max 10 MB). Please choose a smaller photo.',
    };
  }

  let img: HTMLImageElement;
  try {
    img = await loadImageElement(file);
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Unable to load the selected image.',
    };
  }

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) {
    return { ok: false, error: 'Image has invalid dimensions.' };
  }

  const workScale = Math.min(1, MAX_WORK_DIM / Math.max(naturalW, naturalH));
  const w = Math.max(32, Math.round(naturalW * workScale));
  const h = Math.max(32, Math.round(naturalH * workScale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { ok: false, error: 'Canvas 2D context is unavailable in this browser.' };
  }
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  // Detect if image already carries meaningful alpha transparency on borders
  let transparentBorderCount = 0;
  let checkedBorderCount = 0;
  for (let x = 0; x < w; x += 2) {
    checkedBorderCount++;
    if (data[x * 4 + 3] < 32) transparentBorderCount++;
  }
  for (let y = 0; y < h; y += 2) {
    checkedBorderCount += 2;
    if (data[y * w * 4 + 3] < 32) transparentBorderCount++;
    if (data[(y * w + (w - 1)) * 4 + 3] < 32) transparentBorderCount++;
  }
  const alreadyCutout =
    checkedBorderCount > 0 && transparentBorderCount / checkedBorderCount > 0.35;

  if (!alreadyCutout) {
    const clusters = buildBorderClusters(data, w, h);

    // Precompute Lab channels & gradient magnitude
    const labL = new Float32Array(total);
    const labA = new Float32Array(total);
    const labB = new Float32Array(total);
    const minBgDist = new Float32Array(total);
    const grad = new Float32Array(total);

    for (let i = 0; i < total; i++) {
      const idx = i * 4;
      const [l, a, b] = rgbToLabLike(data[idx], data[idx + 1], data[idx + 2]);
      labL[i] = l;
      labA[i] = a;
      labB[i] = b;

      let best = 255;
      for (let c = 0; c < clusters.length; c++) {
        const d = labDist(l, a, b, clusters[c].l, clusters[c].a, clusters[c].b);
        if (d < best) best = d;
      }
      minBgDist[i] = best;
    }

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const gx = Math.abs(labL[i + 1] - labL[i - 1]) + 0.5 * Math.abs(labA[i + 1] - labA[i - 1]);
        const gy = Math.abs(labL[i + w] - labL[i - w]) + 0.5 * Math.abs(labA[i + w] - labA[i - w]);
        grad[i] = Math.min(180, gx + gy);
      }
    }

    // Dial 512-bucket geodesic distance flood from background border seeds
    const MAX_COST = 511;
    const costMap = new Uint16Array(total);
    costMap.fill(MAX_COST);
    const buckets: number[][] = Array.from({ length: MAX_COST + 1 }, () => []);

    const seedIfBg = (x: number, y: number) => {
      const i = y * w + x;
      const d = Math.min(200, Math.round(minBgDist[i] * 1.4));
      if (d < 85 && d < costMap[i]) {
        costMap[i] = d;
        buckets[d].push(i);
      }
    };

    for (let x = 0; x < w; x++) {
      seedIfBg(x, 0);
    }
    const sideFloodH = Math.floor(h * 0.9);
    for (let y = 0; y < sideFloodH; y++) {
      seedIfBg(0, y);
      seedIfBg(w - 1, y);
    }
    const cornerBottomW = Math.floor(w * 0.16);
    for (let x = 0; x < cornerBottomW; x++) {
      seedIfBg(x, h - 1);
      seedIfBg(w - 1 - x, h - 1);
    }

    const dx = [-1, 1, 0, 0, -1, 1, -1, 1];
    const dy = [0, 0, -1, 1, -1, -1, 1, 1];
    const stepBase = [1, 1, 1, 1, 1.35, 1.35, 1.35, 1.35];

    for (let c = 0; c <= 290; c++) {
      const queue = buckets[c];
      for (let qIdx = 0; qIdx < queue.length; qIdx++) {
        const cur = queue[qIdx];
        if (costMap[cur] < c) continue;

        const cx = cur % w;
        const cy = (cur - cx) / w;

        for (let k = 0; k < 8; k++) {
          const nx = cx + dx[k];
          const ny = cy + dy[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const nb = ny * w + nx;

          const pIdx = nb * 4;
          const r = data[pIdx];
          const g = data[pIdx + 1];
          const b = data[pIdx + 2];

          const localDiff = labDist(
            labL[cur],
            labA[cur],
            labB[cur],
            labL[nb],
            labA[nb],
            labB[nb]
          );
          const bgDiff = minBgDist[nb];

          // Center portrait silhouette prior & skin tone protection
          const normX = (nx / w - 0.5) / 0.28;
          const normY = (ny / h - 0.56) / 0.42;
          const insidePortraitCore = normX * normX + normY * normY < 1;
          const skinBonus =
            insidePortraitCore && isLikelySkin(r, g, b) ? 45 : 0;

          const stepCost = Math.round(
            (0.95 * bgDiff + 1.05 * localDiff + 0.85 * grad[nb] + skinBonus) *
              0.24 *
              stepBase[k]
          );

          const nextCost = Math.min(MAX_COST, c + Math.max(1, stepCost));
          if (nextCost < costMap[nb]) {
            costMap[nb] = nextCost;
            buckets[nextCost].push(nb);
          }
        }
      }
    }

    // Threshold into soft alpha mask
    const alphaRaw = new Uint8ClampedArray(total);
    const lowCut = 128;
    const highCut = 192;
    for (let i = 0; i < total; i++) {
      const c = costMap[i];
      if (c <= lowCut) {
        alphaRaw[i] = 0;
      } else if (c >= highCut) {
        alphaRaw[i] = 255;
      } else {
        const t = (c - lowCut) / (highCut - lowCut);
        alphaRaw[i] = Math.round(t * t * (3 - 2 * t) * 255);
      }
    }

    // Keep significant connected foreground components touching central/lower portrait area
    const visited = new Uint8Array(total);
    const keepMask = new Uint8Array(total);
    const stack = new Int32Array(total);
    let keptAny = false;

    for (let i = 0; i < total; i++) {
      if (visited[i] || alphaRaw[i] < 64) continue;
      let sp = 0;
      stack[sp++] = i;
      visited[i] = 1;
      const comp: number[] = [];
      let sumX = 0;
      let sumY = 0;

      while (sp > 0) {
        const cur = stack[--sp];
        comp.push(cur);
        const cx = cur % w;
        const cy = (cur - cx) / w;
        sumX += cx;
        sumY += cy;

        for (let k = 0; k < 4; k++) {
          const nx = cx + dx[k];
          const ny = cy + dy[k];
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const nb = ny * w + nx;
          if (!visited[nb] && alphaRaw[nb] >= 64) {
            visited[nb] = 1;
            stack[sp++] = nb;
          }
        }
      }

      const areaRatio = comp.length / total;
      const meanX = sumX / comp.length / w;
      const meanY = sumY / comp.length / h;
      const nearCenter =
        meanX > 0.15 && meanX < 0.85 && meanY > 0.15 && meanY < 0.95;

      if (areaRatio >= 0.04 || (areaRatio >= 0.012 && nearCenter)) {
        keptAny = true;
        for (let m = 0; m < comp.length; m++) {
          keepMask[comp[m]] = 1;
        }
      }
    }

    // Safety fallback: if segmentation cleared almost everything, keep original image
    if (!keptAny) {
      keepMask.fill(1);
      alphaRaw.fill(255);
    }

    // Soft 3x3 alpha feathering + edge halo decontamination
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const idx = i * 4;
        if (!keepMask[i] && alphaRaw[i] < 64) {
          // Allow small soft halo near kept neighbors only
          let hasKeptNeighbor = false;
          for (let k = 0; k < 8; k++) {
            const nx = x + dx[k];
            const ny = y + dy[k];
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && keepMask[ny * w + nx]) {
              hasKeptNeighbor = true;
              break;
            }
          }
          if (!hasKeptNeighbor) {
            data[idx + 3] = 0;
            continue;
          }
        }

        let sum = 0;
        let cnt = 0;
        for (let oy = -1; oy <= 1; oy++) {
          const ny = y + oy;
          if (ny < 0 || ny >= h) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = x + ox;
            if (nx < 0 || nx >= w) continue;
            sum += keepMask[ny * w + nx] ? alphaRaw[ny * w + nx] : 0;
            cnt++;
          }
        }
        const smoothA = Math.round(sum / cnt);
        const origA = data[idx + 3];
        data[idx + 3] = Math.round((smoothA * origA) / 255);
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // Tightly crop around person cutout (flush bottom so torso anchors neatly to card bottom)
  const finalPixels = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (finalPixels[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const padX = Math.round((maxX - minX) * 0.04);
  const padTop = Math.round((maxY - minY) * 0.03);
  const cropX = Math.max(0, minX - padX);
  const cropY = Math.max(0, minY - padTop);
  const cropW = Math.min(w - cropX, maxX - cropX + 1 + padX);
  const cropH = Math.min(h - cropY, maxY - cropY + 1);

  const outScale = Math.min(1, MAX_OUTPUT_DIM / Math.max(cropW, cropH));
  const outW = Math.max(32, Math.round(cropW * outScale));
  const outH = Math.max(32, Math.round(cropH * outScale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    return { ok: false, error: 'Unable to create output cutout canvas.' };
  }
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(workCanvas, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

  return {
    ok: true,
    dataUrl: encodeCanvasBestTransparency(outCanvas),
    isCutout: true,
  };
}
