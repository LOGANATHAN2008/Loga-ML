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
  onUploaded,
}) {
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
      className="rounded-card border border-dashed border-blue-300 bg-blue-50/60 p-5 text-center transition-colors hover:border-blue-500"
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="sr-only"
        id={`uploader-${purpose}-${targetId}`}
      />
      <UploadCloud size={26} className="mx-auto mb-2 text-blue-600" aria-hidden="true" />
      <label
        htmlFor={`uploader-${purpose}-${targetId}`}
        className="cursor-pointer font-heading text-sm font-semibold text-blue-700 hover:underline"
      >
        {uploading ? `Uploading... ${progress}%` : label}
      </label>
      {helperText && <p className="mt-1 text-xs text-slate-600">{helperText}</p>}

      {uploading && (
        <div className="mx-auto mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full bg-blue-100">
          <div
            className="h-full bg-blue-600 transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}
