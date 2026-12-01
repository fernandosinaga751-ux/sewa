import { brandImage } from '@/lib/brand';

// Logo 512x512 di alamat tetap /logo.png (dipakai data terstruktur Google & manifest)
export const revalidate = 3600;
export async function GET() { return brandImage(512); }
