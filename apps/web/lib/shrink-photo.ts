/**
 * A photo made small enough to send, in the browser: over `over` bytes it becomes a JPEG at most `longest` px on its longest
 * side, with the same name. The host refuses a request over 4.5 MB, which one phone photo can be (D-234). A file the
 * browser can't draw goes as it is, for the server to judge.
 */
export async function shrinkPhoto(file: File, { over, longest, quality }: { over: number; longest: number; quality: number }): Promise<File> {
  if (file.size <= over) return file;
  const image = await createImageBitmap(file);
  const scale = Math.min(1, longest / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));
  if (!blob) throw new Error('could not be made smaller');
  return new File([blob], file.name, { type: 'image/jpeg' });
}
