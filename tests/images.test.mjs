import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { productImage } from "../lib/image.ts";
test("JPEG upload is decoded, resized and re-encoded to WebP", async () => {
  const jpeg = await sharp({
    create: { width: 1800, height: 900, channels: 3, background: "#eeeeee" },
  })
    .jpeg()
    .toBuffer();
  const bytes = await productImage(
    new File([jpeg], "photo.jpg", { type: "image/jpeg" }),
  );
  const m = await sharp(bytes).metadata();
  assert.equal(m.format, "webp");
  assert.equal(m.width, 1600);
  assert.equal(m.height, 800);
  assert.equal(m.exif, undefined);
});
test("disguised SVG and non-image uploads fail actual decoding", async () => {
  for (const body of [
    '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>',
    "This is plain text pretending to be a photograph.",
  ])
    await assert.rejects(
      productImage(new File([body], "bad.png", { type: "image/png" })),
    );
});
test("oversized uploads are rejected before decoding", async () =>
  await assert.rejects(
    productImage(new File([new Uint8Array(4 * 1024 * 1024 + 1)], "large.jpg")),
    /under 4 MB/,
  ));
