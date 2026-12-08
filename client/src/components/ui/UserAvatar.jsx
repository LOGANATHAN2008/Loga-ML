import { useEffect, useState } from 'react';
import { cldImg } from '../../utils/cloudinary';

/**
 * Displays the user's Cloudinary avatar, Firestore/Google photoURL (with no-referrer so
 * Google lh3.googleusercontent.com images load reliably), or a clean circular initial badge.
 */
export default function UserAvatar({
  profile,
  firebaseUser,
  src: explicitSrc,
  name: explicitName,
  size = 32,
  className = '',
  textClassName = 'text-xs',
}) {
  const [imgError, setImgError] = useState(false);

  const numericSize =
    typeof size === 'number' && !Number.isNaN(size)
      ? size
      : size === 'lg'
        ? 48
        : size === 'md'
          ? 40
          : 32;

  const cldSize = numericSize > 48 ? 200 : 96;
  const src = profile?.avatarPublicId
    ? cldImg(profile.avatarPublicId, { w: cldSize, h: cldSize })
    : profile?.avatarUrl || firebaseUser?.photoURL || explicitSrc || '';

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const displayName =
    profile?.name ||
    firebaseUser?.displayName ||
    explicitName ||
    firebaseUser?.email ||
    'Account';
  const initial = (displayName.trim()[0] || 'U').toUpperCase();

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt=""
        width={numericSize}
        height={numericSize}
        style={{ width: numericSize, height: numericSize }}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`rounded-full object-cover shrink-0 ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ width: numericSize, height: numericSize }}
      className={`flex items-center justify-center rounded-full bg-blue-600 font-heading font-bold text-white shrink-0 ${textClassName} ${className}`}
    >
      {initial}
    </span>
  );
}
