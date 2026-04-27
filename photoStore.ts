export function photoKey(route: string, name: string) {
  return `photo:${route}:${name}`;
}

export function loadPhoto(route: string, name: string): string | null {
  try { return localStorage.getItem(photoKey(route, name)); } catch { return null; }
}

export function savePhoto(route: string, name: string, dataUrl: string | null) {
  try {
    const key = photoKey(route, name);
    if (!dataUrl) localStorage.removeItem(key);
    else localStorage.setItem(key, dataUrl);
  } catch {}
}

export function resizeImage(file: File, maxSize = 480, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("canvas")); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => reject(new Error("load"));
    img.src = url;
  });
}
