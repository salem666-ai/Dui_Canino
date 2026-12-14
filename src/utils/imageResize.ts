/**
 * Resizes and center-crops an uploaded pet photo on an offscreen canvas
 * to max 400x400px JPEG (quality 0.8) so localStorage stays lean and fast.
 */
export function resizePetPhotoToJpeg(file: File, maxDimension = 400, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('No se pudo procesar la fotografía.'));
      img.onload = () => {
        // Center-crop square for crisp DUI portrait framing, capped at maxDimension x maxDimension
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const target = Math.min(maxDimension, side);

        const canvas = document.createElement('canvas');
        canvas.width = target;
        canvas.height = target;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas no disponible en este navegador.'));
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, target, target);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
