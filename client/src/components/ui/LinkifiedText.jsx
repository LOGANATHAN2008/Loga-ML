const URL_OR_DOMAIN_REGEX =
  /(?:https?:\/\/|www\.)[^\s<>"']+|(?:[a-zA-Z0-9-]+\.)+(?:in|com|org|net|io|dev|co|ai|app|me|edu|gov|info|biz|tech|shop|online|site|store|xyz)(?:\/[^\s<>"']*)?/gi;

function splitTrailingPunctuation(raw) {
  let clean = raw;
  let suffix = '';
  while (clean.length > 1 && /[.,!?;:)\]]$/.test(clean)) {
    suffix = clean.slice(-1) + suffix;
    clean = clean.slice(0, -1);
  }
  return { clean, suffix };
}

function toSafeHref(token) {
  const lower = token.toLowerCase();
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return token;
  }
  return `https://${token}`;
}

export default function LinkifiedText({ text, onBlueBubble = false }) {
  if (!text) return null;

  const str = String(text);
  const nodes = [];
  let lastIndex = 0;
  URL_OR_DOMAIN_REGEX.lastIndex = 0;

  let match = URL_OR_DOMAIN_REGEX.exec(str);
  while (match !== null) {
    const start = match.index;
    const rawToken = match[0];
    const hasScheme = /^(https?:\/\/|www\.)/i.test(rawToken);

    // Avoid linking email hostnames (e.g. name@domain.com) or mid-word fragments
    if (!hasScheme && start > 0 && /[@\w/.-]/.test(str[start - 1])) {
      match = URL_OR_DOMAIN_REGEX.exec(str);
      continue;
    }

    if (start > lastIndex) {
      nodes.push(str.slice(lastIndex, start));
    }

    const { clean, suffix } = splitTrailingPunctuation(rawToken);
    const href = toSafeHref(clean);

    nodes.push(
      <a
        key={`${start}-${clean}`}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`underline underline-offset-2 font-medium [overflow-wrap:anywhere] transition-opacity hover:opacity-80 ${
          onBlueBubble ? 'text-white' : 'text-blue-600'
        }`}
      >
        {clean}
      </a>
    );

    if (suffix) nodes.push(suffix);
    lastIndex = start + rawToken.length;
    match = URL_OR_DOMAIN_REGEX.exec(str);
  }

  if (lastIndex < str.length) {
    nodes.push(str.slice(lastIndex));
  }

  return <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{nodes}</p>;
}
