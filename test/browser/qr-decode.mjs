import jsQR from 'jsqr';

export async function decode(page, element = page.locator('#qr')) {
  const png = await element.locator('.frame').screenshot();
  const image = await page.evaluate(async base64 => {
    const image = new Image(); image.src = `data:image/png;base64,${base64}`; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext('2d'); context.drawImage(image, 0, 0);
    return { width: image.width, height: image.height, data: Array.from(context.getImageData(0, 0, image.width, image.height).data) };
  }, png.toString('base64'));
  return jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data;
}
