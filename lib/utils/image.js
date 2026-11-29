// Client-side photo handling. No Cloud Storage on the free plan, so a
// photo is cropped to a square, downsized, and stored as a JPEG data URL
// directly inside the member's Firestore document. Keeping it at 240x240
// and ~0.72 quality lands most photos well under 40KB as a data URL,
// which keeps a Firestore document comfortably under the 1MiB limit.

const SIZE = 240;
const QUALITY = 0.72;

export function fileToSquareDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read that image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That file doesn't look like a valid image."));
      img.onload = () => {
        try {
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;

          const canvas = document.createElement("canvas");
          canvas.width = SIZE;
          canvas.height = SIZE;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);

          resolve(canvas.toDataURL("image/jpeg", QUALITY));
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function approxDataUrlKB(dataUrl) {
  return Math.round((dataUrl.length * 0.75) / 1024);
}
