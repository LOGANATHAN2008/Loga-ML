import { Bold, Code, Heading2, Italic, Link2, List, ListOrdered } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sanitizeHtml } from '../../../utils/sanitizeHtml';

export default function RichTextEditor({ label, value = '', onChange, placeholder = 'Write content...' }) {
  const editorRef = useRef(null);
  const [sourceMode, setSourceMode] = useState(false);

  useEffect(() => {
    if (!sourceMode && editorRef.current && editorRef.current.innerHTML !== (value || '')) {
      editorRef.current.innerHTML = sanitizeHtml(value || '');
    }
  }, [value, sourceMode]);

  const exec = (cmd, arg = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(cmd, false, arg);
    onChange(sanitizeHtml(editorRef.current.innerHTML));
  };

  const addLink = () => {
    const url = window.prompt('Enter link URL (https://... or /path):');
    if (url) exec('createLink', url);
  };

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-medium text-slate-700">{label}</label>}
      <div className="overflow-hidden rounded-xl border border-blue-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-blue-100 bg-blue-50/60 px-2.5 py-1.5">
          <div className="flex flex-wrap items-center gap-1">
            {[
              { icon: Bold, title: 'Bold', action: () => exec('bold') },
              { icon: Italic, title: 'Italic', action: () => exec('italic') },
              { icon: Heading2, title: 'Heading', action: () => exec('formatBlock', '<h2>') },
              { icon: List, title: 'Bullet list', action: () => exec('insertUnorderedList') },
              { icon: ListOrdered, title: 'Numbered list', action: () => exec('insertOrderedList') },
              { icon: Link2, title: 'Insert link', action: addLink },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.title}
                  type="button"
                  title={btn.title}
                  disabled={sourceMode}
                  onClick={btn.action}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-white hover:text-blue-600 disabled:opacity-40"
                >
                  <Icon size={15} />
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setSourceMode((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
              sourceMode ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-white'
            }`}
          >
            <Code size={13} />
            <span>HTML</span>
          </button>
        </div>

        {sourceMode ? (
          <textarea
            rows={5}
            value={value || ''}
            onChange={(e) => onChange(sanitizeHtml(e.target.value))}
            placeholder={placeholder}
            className="w-full p-3 font-mono text-xs text-slate-900 focus:outline-none"
          />
        ) : (
          <div
            ref={editorRef}
            contentEditable
            onInput={(e) => onChange(sanitizeHtml(e.currentTarget.innerHTML))}
            data-placeholder={placeholder}
            className="min-h-[120px] p-3 text-sm leading-relaxed text-slate-800 focus:outline-none [&_h2]:font-heading [&_h2]:text-lg [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-blue-600 [&_a]:underline"
          />
        )}
      </div>
    </div>
  );
}
