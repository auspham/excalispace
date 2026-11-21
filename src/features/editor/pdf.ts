export interface PdfPage {
  png: Uint8Array;
  pixelRatio: number;
}

export const pngsToPdf = async (pages: readonly PdfPage[]): Promise<Uint8Array> => {
  const { PDFDocument } = await import("pdf-lib");
  const document = await PDFDocument.create();
  for (const { png, pixelRatio } of pages) {
    const image = await document.embedPng(png);
    const width = image.width / pixelRatio;
    const height = image.height / pixelRatio;
    const page = document.addPage([width, height]);
    page.drawImage(image, { x: 0, y: 0, width, height });
  }
  return document.save();
};
