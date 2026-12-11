type CloudinaryImageOptions = {
  width?: number;
  height?: number;
  crop?: "fill" | "limit" | "fit";
};

/** Returns true when the URL is served from Cloudinary. */
export function isCloudinaryUrl(url: string) {
  try {
    return new URL(url).hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
}

/**
 * Inserts Cloudinary delivery transforms so the CDN serves a resized,
 * auto-format image instead of the full original upload.
 */
export function withCloudinaryTransforms(
  url: string,
  options: CloudinaryImageOptions = {},
) {
  if (!isCloudinaryUrl(url) || !url.includes("/upload/")) return url;

  const uploadMarker = "/upload/";
  const uploadIndex = url.indexOf(uploadMarker);
  if (uploadIndex === -1) return url;

  const prefix = url.slice(0, uploadIndex + uploadMarker.length);
  const rest = url.slice(uploadIndex + uploadMarker.length);

  // Avoid stacking transforms if the URL already has a transformation segment.
  if (/^(?:[^/]+,)+[^/]+\//u.test(rest) || rest.startsWith("f_auto")) {
    return url;
  }

  const transforms = ["f_auto", "q_auto", "dpr_auto"];
  if (options.width) transforms.push(`w_${Math.round(options.width)}`);
  if (options.height) transforms.push(`h_${Math.round(options.height)}`);
  if (options.crop) transforms.push(`c_${options.crop}`);

  return `${prefix}${transforms.join(",")}/${rest}`;
}
