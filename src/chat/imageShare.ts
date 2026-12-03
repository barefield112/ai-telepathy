/**
 * Share and save for generated images.
 *
 * The built-in art is SVG, which Photos can't store, so every image is turned into a PNG
 * (uploaded photos that already are PNG/JPEG are used as they are). Safari only opens the
 * share sheet straight from a tap, so the file is prepared ahead of time with `prepare()`
 * and the tap handlers use it without waiting whenever it's ready.
 *
 * On iPhone/iPad a web app can't write to Photos directly: "Save" opens the share sheet,
 * whose first option is "Save Image". Elsewhere "Save" downloads the PNG.
 */

export type ShareResult = 'shared' | 'saved' | 'cancelled' | 'failed';

const files = new Map<string, Promise<Blob>>();
const ready = new Map<string, Blob>();

async function toPng(src: string): Promise<Blob> {
  if (!src.startsWith('data:image/svg')) {
    const blob = await (await fetch(src)).blob();
    if (/^image\/(png|jpeg)$/.test(blob.type)) return blob;
  }
  const img = new Image();
  img.src = src;
  await img.decode();
  const w = img.naturalWidth || 1024;
  const h = img.naturalHeight || 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'));
}

/** Start making the shareable file for `src` (cached). */
export function prepare(src: string): Promise<Blob> {
  let p = files.get(src);
  if (!p) {
    p = toPng(src).then((b) => {
      ready.set(src, b);
      return b;
    });
    p.catch(() => files.delete(src));
    files.set(src, p);
  }
  return p;
}

export function isAppleTouch(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function imageFileName(assistantName: string): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${assistantName} Image ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}.${pad(d.getMinutes())}.${pad(d.getSeconds())}.png`;
}

function extFor(blob: Blob, name: string): string {
  return blob.type === 'image/jpeg' ? name.replace(/\.png$/, '.jpg') : name;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function viaShareSheet(blob: Blob, name: string, text?: string): Promise<ShareResult | null> {
  const file = new File([blob], extFor(blob, name), { type: blob.type });
  const data: ShareData = text ? { files: [file], text } : { files: [file] };
  if (!navigator.canShare?.(data)) return null;
  try {
    await navigator.share(data);
    return 'shared';
  } catch (e) {
    return (e as DOMException)?.name === 'AbortError' ? 'cancelled' : null;
  }
}

/** Share button: the system share sheet, or a download where there is none. */
export async function shareImage(src: string, name: string): Promise<ShareResult> {
  try {
    const blob = ready.get(src) ?? (await prepare(src));
    const r = await viaShareSheet(blob, name);
    if (r) return r;
    download(blob, extFor(blob, name));
    return 'saved';
  } catch {
    return 'failed';
  }
}

/** Save button: download, or on iPhone/iPad the share sheet (its "Save Image" goes to Photos). */
export async function saveImage(src: string, name: string): Promise<ShareResult> {
  try {
    const blob = ready.get(src) ?? (await prepare(src));
    if (isAppleTouch()) {
      const r = await viaShareSheet(blob, name);
      if (r) return r;
    }
    download(blob, extFor(blob, name));
    return 'saved';
  } catch {
    return 'failed';
  }
}

/** Share a text answer: share sheet, else copy to the clipboard. */
export async function shareText(text: string): Promise<ShareResult> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'saved';
  } catch {
    return 'failed';
  }
}
