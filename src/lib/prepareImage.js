/** Keep original upload bytes identical across browsers and processing modes. */
export async function prepareImage(file) {
  // Validation owns the shared 10 MB limit. Do not use browser canvas decoding
  // or JPEG encoding: those can change the input before either engine sees it.
  return file
}
