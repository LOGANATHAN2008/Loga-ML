import { ImagePlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { uploadFileSigned } from '../../../utils/cloudinary';

export default function ImageUploader({
  label = 'Upload Image',
  value = '',
  altValue = '',
  purpose = 'portfolio',
  targetId = 'settings',
  onChange,
  onAltChange,
  hint = 'PNG, JPG, WEBP or paste direct URL',
}) {
  const { getToken } = useAuth();
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const token = await getToken();
      const uploaded = await uploadFileSigned({ file, purpose, targetId, token });
      onChange(uploaded.url);
      toast.success('Image uploaded to Cloudinary!');
    } catch (err) {
      toast.error(err.message || 'Image upload failed (or Cloudinary not configured).');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-blue-200 bg-slate-50/60 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
          >
            <Trash2 size={13} />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {value ? (
          <img
            src={value}
            alt={altValue || label}
            className="h-16 w-24 shrink-0 rounded-lg border border-blue-200 bg-white object-contain p-1"
          />
        ) : (
          <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg border border-dashed border-blue-300 bg-white text-[11px] text-slate-400">
            No image
          </div>
        )}

        <div className="flex-1 space-y-2">
          <input
            type="url"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://... or upload below"
            className="min-h-[38px] w-full rounded-btn border border-blue-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="btn-gold-outline min-h-[34px] cursor-pointer px-3 py-1 text-xs gap-1.5">
              <ImagePlus size={14} />
              <span>{uploading ? 'Uploading...' : 'Upload file'}</span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                disabled={uploading}
                onChange={handleFile}
                className="sr-only"
              />
            </label>
            <span className="text-[11px] text-slate-500">{hint}</span>
          </div>
        </div>
      </div>

      {typeof onAltChange === 'function' && (
        <input
          type="text"
          value={altValue || ''}
          onChange={(e) => onAltChange(e.target.value)}
          placeholder="Accessible image alt text"
          className="min-h-[36px] w-full rounded-btn border border-blue-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
        />
      )}
    </div>
  );
}
