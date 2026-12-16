import { UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { uploadFileSigned } from '../../utils/cloudinary';

export default function FileUploader({
  purpose,
  targetId = '',
  accept = '*',
  label = 'Upload File',
  helperText = '',
  theme = 'light',
  onUploaded,
}) {
  const isDark = theme === 'dark';
  const { getToken } = useAuth();
  const inputRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    try {
      const token = await getToken();
      const result = await uploadFileSigned({
        file,
        purpose,
        targetId,
        token,
        onProgress: setProgress,
      });
      toast.success('File uploaded successfully.');
      onUploaded?.(result);
    } catch (err) {
      toast.error(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const dropped = e.dataTransfer.files?.[0];
        if (dropped) handleFile(dropped);
      }}
      className={`rounded-card border border-dashed p-5 text-center transition-colors ${
        isDark
          ? 'border-cyan-500/40 bg-slate-900/70 hover:border-cyan-400'
          : 'border-blue-300 bg-blue-50/60 hover:border-blue-500'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="sr-only"
        id={`uploader-${purpose}-${targetId}`}
      />
      <UploadCloud
        size={26}
        className={`mx-auto mb-2 ${isDark ? 'text-cyan-400' : 'text-blue-600'}`}
        aria-hidden="true"
      />
      <label
        htmlFor={`uploader-${purpose}-${targetId}`}
        className={`cursor-pointer font-heading text-sm font-semibold hover:underline ${
          isDark ? 'text-cyan-300' : 'text-blue-700'
        }`}
      >
        {uploading ? `Uploading... ${progress}%` : label}
      </label>
      {helperText && (
        <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          {helperText}
        </p>
      )}

      {uploading && (
        <div
          className={`mx-auto mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full ${
            isDark ? 'bg-slate-800' : 'bg-blue-100'
          }`}
        >
          <div
            className={`h-full transition-all duration-150 ${
              isDark ? 'bg-cyan-400' : 'bg-blue-600'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}
