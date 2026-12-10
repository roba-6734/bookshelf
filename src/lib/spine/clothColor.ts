import { pickTextColor } from './contrast';

/** Book-cloth colours for books added without a cover photo. */
const CLOTHS = ['#2F4A3A', '#6B2E2A', '#243B5A', '#7A5A2B', '#3E3550', '#55603A', '#8A3B4A', '#2E5560'];

export function clothFor(title: string): { spineColor: string; spineTextColor: string } {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  const spineColor = CLOTHS[h % CLOTHS.length]!;
  return { spineColor, spineTextColor: pickTextColor(spineColor, ['#D9C58A']) };
}
