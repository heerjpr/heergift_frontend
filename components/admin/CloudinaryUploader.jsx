'use client';
import Image from 'next/image';
import { useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { adminApi } from '@/lib/shopping';

const ALLOWED_HOSTS = new Set(['res.cloudinary.com', 'images.unsplash.com']);

function validImageUrl(raw) {
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' && ALLOWED_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

export default function CloudinaryUploader({ images = [], onChange, multiple = true, maxImages = 5, label = 'Images' }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [manualAlt, setManualAlt] = useState('');
  const limit = multiple ? maxImages : 1;

  async function handleFiles(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setError('');
    if (multiple && images.length >= limit) {
      setError(`Maximum ${limit} images allowed.`);
      return;
    }
    if (multiple && images.length + files.length > limit) {
      setError(`You can add up to ${limit} images (${limit - images.length} remaining).`);
      return;
    }
    setUploading(true);
    try {
      const sigRes = await adminApi('/admin/uploads/signature', { method: 'POST', body: '{}' });
      const sig = sigRes.data;
      const uploaded = [];
      for (const file of files) {
        const form = new FormData();
        form.append('file', file);
        form.append('api_key', sig.apiKey);
        form.append('timestamp', String(sig.timestamp));
        form.append('folder', sig.folder);
        form.append('signature', sig.signature);
        const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
          method: 'POST',
          body: form
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || 'Cloudinary upload failed');
        uploaded.push({
          url: data.secure_url,
          publicId: data.public_id,
          alt: file.name.replace(/\.[^.]+$/, '')
        });
      }
      onChange(multiple ? [...images, ...uploaded].slice(0, limit) : [uploaded[0]]);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  function addManualUrl() {
    setError('');
    if (multiple && images.length >= limit) {
      setError(`Maximum ${limit} images allowed.`);
      return;
    }
    if (!validImageUrl(manualUrl)) {
      setError('Enter an https://res.cloudinary.com/... or https://images.unsplash.com/... URL');
      return;
    }
    const next = { url: manualUrl.trim(), ...(manualAlt.trim() ? { alt: manualAlt.trim() } : {}) };
    onChange(multiple ? [...images, next].slice(0, limit) : [next]);
    setManualUrl('');
    setManualAlt('');
  }

  function updateAlt(index, alt) {
    onChange(images.map((img, i) => (i === index ? { ...img, alt } : img)));
  }

  function removeImage(index) {
    onChange(images.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-3 rounded border border-pink-100 bg-[#fff9fb] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}{multiple ? ` (${images.length}/${limit})` : ''}</span>
        <label className={`inline-flex items-center gap-2 rounded bg-[#b85c7a] px-3 py-2 text-xs text-white ${multiple && images.length >= limit ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-[#984762]'}`}>
          <Upload size={14} />
          {uploading ? 'Uploading to Cloudinary…' : multiple ? 'Upload images to Cloudinary' : 'Upload image to Cloudinary'}
          <input type="file" accept="image/*" multiple={multiple} disabled={uploading || (multiple && images.length >= limit)} onChange={handleFiles} className="hidden" />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="url"
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
          placeholder="Or paste Cloudinary / Unsplash https:// URL"
          className="min-w-56 flex-1 rounded border border-gray-300 bg-white p-2 text-sm"
        />
        <input
          type="text"
          value={manualAlt}
          onChange={(e) => setManualAlt(e.target.value)}
          placeholder="Alt text (optional)"
          className="w-44 rounded border border-gray-300 bg-white p-2 text-sm"
        />
        <button type="button" onClick={addManualUrl} className="inline-flex items-center gap-1 rounded border border-[#b85c7a] px-3 py-2 text-xs text-[#b85c7a]">
          <ImagePlus size={14} /> Add URL
        </button>
      </div>

      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}

      {images.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {images.map((img, i) => (
            <div key={`${img.url}-${i}`} className="flex items-start gap-3 rounded border border-pink-100 bg-white p-2">
              <Image src={img.url} alt={img.alt || 'Uploaded preview'} width={64} height={64} className="size-16 shrink-0 rounded bg-pink-50 object-cover" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-xs text-gray-500">{img.url}</p>
                <input
                  type="text"
                  value={img.alt || ''}
                  onChange={(e) => updateAlt(i, e.target.value)}
                  placeholder="Alt text"
                  className="w-full rounded border border-gray-200 px-2 py-1 text-xs"
                />
              </div>
              <button type="button" aria-label="Remove image" onClick={() => removeImage(i)} className="p-1 text-red-700">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
