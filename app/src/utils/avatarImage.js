const SIZE = 256;

// Turns any photo the browser can open into a small square JPEG (about 15 KB) as a data URL.
export async function fileToAvatar(file) {
  let img;
  try {
    img = await createImageBitmap(file); // applies the photo's rotation
  } catch {
    throw new Error('No se pudo leer la imagen. Usa una foto JPG o PNG.');
  }
  const side = Math.min(img.width, img.height);
  const x = (img.width - side) / 2;
  const y = (img.height - side) * 0.3; // faces sit in the upper part of portrait photos

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x, y, side, side, 0, 0, SIZE, SIZE);
  img.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
