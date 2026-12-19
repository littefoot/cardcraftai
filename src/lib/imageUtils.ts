/**
 * Client-side image compression utilities for CardCraft AI.
 *
 * Resizes and compresses user-uploaded reference photos (Character, Style,
 * and Scene images) in the browser using an offscreen HTML5 Canvas before
 * storing them in state, localStorage, or sending them as multimodal
 * `inlineData` payloads to Nano Banana / Gemini Image APIs.
 */

/**
 * Compresses a browser `File` image into a lightweight JPEG data URL.
 *
 * Logic flow:
 * 1. Reads the file as a base64 Data URL via `FileReader`.
 * 2. Loads the Data URL into an in-memory `Image` object to inspect its dimensions.
 * 3. Scales the image proportionally so neither width nor height exceeds `maxDim`
 *    (default 768px — crisp enough for AI likeness/style/scene extraction while
 *    keeping base64 payload sizes small and fast over mobile networks).
 * 4. Draws the scaled image onto a `<canvas>` and exports it as a JPEG Data URL.
 */
export function compressImageFile(
  file: File,
  maxDim = 768,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onload = () => {
        // Never upscale small images; only shrink images larger than maxDim
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        // Fill white background first so transparent PNGs flatten cleanly into JPEG
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = rawDataUrl;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
