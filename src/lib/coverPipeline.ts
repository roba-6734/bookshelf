import { compressCover, decode, samplePixels } from './image/canvas';
import { pickSpineColors } from './spine/color';

export interface ProcessedCover {
  blob: Blob;
  width: number;
  height: number;
  spineColor: string;
  spineTextColor: string;
}

/** Cover image in, compressed blob + spine colours out. Used by seed and add-book. */
export async function processCover(source: Blob): Promise<ProcessedCover> {
  const image = await decode(source);
  try {
    const { spineColor, spineTextColor } = pickSpineColors(samplePixels(image));
    const compressed = await compressCover(image);
    return { ...compressed, spineColor, spineTextColor };
  } finally {
    image.close();
  }
}
