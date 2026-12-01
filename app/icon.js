import { brandImage } from '@/lib/brand';

// Favicon: 192x192 (kelipatan 48, sesuai syarat Google)
export const size = { width: 192, height: 192 };
export const contentType = 'image/png';
export const revalidate = 3600;
export default function Icon() { return brandImage(192); }
