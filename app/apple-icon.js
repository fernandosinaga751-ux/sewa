import { brandImage } from '@/lib/brand';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';
export const revalidate = 3600;
export default function AppleIcon() { return brandImage(180, true); }
