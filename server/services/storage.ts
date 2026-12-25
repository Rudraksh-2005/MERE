import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME?.trim();
const API_KEY = process.env.CLOUDINARY_API_KEY?.trim();
const API_SECRET = process.env.CLOUDINARY_API_SECRET?.trim();

export function isCloudinaryConfigured(): boolean {
  return Boolean(CLOUD_NAME && API_KEY && API_SECRET);
}

export async function uploadProductImage(
  filePath: string,
  originalName: string
): Promise<{ imageUrl: string; provider: 'cloudinary' | 'local' }> {
  if (isCloudinaryConfigured()) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'mere-marketplace';
    const sigBase = `folder=${folder}&timestamp=${timestamp}${API_SECRET}`;
    const signature = crypto.createHash('sha1').update(sigBase).digest('hex');

    const fileBytes = fs.readFileSync(filePath);
    const mime =
      originalName.toLowerCase().endsWith('.png')
        ? 'image/png'
        : originalName.toLowerCase().endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';

    const form = new FormData();
    form.append('file', new Blob([fileBytes], { type: mime }), originalName);
    form.append('api_key', API_KEY!);
    form.append('timestamp', String(timestamp));
    form.append('folder', folder);
    form.append('signature', signature);

    const resp = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
      method: 'POST',
      body: form,
    });

    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Cloudinary upload failed: ${txt}`);
    }
    const data = (await resp.json()) as { secure_url: string };

    // Remove temporary local file after durable cloud upload
    fs.unlink(filePath, () => {});
    return { imageUrl: data.secure_url, provider: 'cloudinary' };
  }

  return {
    imageUrl: `/uploads/${path.basename(filePath)}`,
    provider: 'local',
  };
}
