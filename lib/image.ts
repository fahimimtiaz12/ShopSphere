import sharp from "sharp";
export async function productImage(file: File): Promise<Buffer> {
  if (!(file instanceof File) || file.size > 4 * 1024 * 1024 || file.size < 12)
    throw Error("Choose an image under 4 MB.");
  const processor = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 20000000,
    failOn: "warning",
  });
  const meta = await processor.metadata();
  if (
    !["jpeg", "png", "webp"].includes(meta.format || "") ||
    (meta.pages || 1) > 1
  )
    throw Error("Choose a still JPEG, PNG or WebP image.");
  return processor
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 85 })
    .toBuffer();
}
