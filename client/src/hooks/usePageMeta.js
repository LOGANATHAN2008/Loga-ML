import { useEffect } from 'react';
import { SITE } from '../config/site';
import { useSettings } from '../context/SettingsContext';

function upsertMetaTag(attrName, attrValue, content) {
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href) {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Updates document title, description, robots, canonical URL, and Open Graph tags
 * cleanly using live Firestore SEO + Site settings.
 */
export function usePageMeta({
  title,
  description,
  canonicalPath = '/',
  robots = 'index,follow',
  rawTitle = false,
}) {
  const seo = useSettings('seo');
  const site = useSettings('site');

  useEffect(() => {
    const prevTitle = document.title;
    const base = (site?.siteUrl || SITE.siteUrl || SITE.website).replace(/\/$/, '');
    const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    const canonicalUrl =
      normalizedPath === '/' ? `${base}/` : `${base}${normalizedPath.replace(/\/+$/, '')}`;
    const pageOverride = seo?.perPage?.[normalizedPath];

    const resolvedTitleInput = pageOverride?.title || title;
    const resolvedBrand = site?.brand || SITE.brand;
    const template = seo?.titleTemplate || `{title} | ${resolvedBrand}`;
    const fullTitle = resolvedTitleInput
      ? rawTitle
        ? resolvedTitleInput
        : template.replace('{title}', resolvedTitleInput).replace('{brand}', resolvedBrand)
      : seo?.defaultTitle || `${resolvedBrand} — Premium Websites by ${site?.owner || SITE.owner}`;

    const resolvedDescription =
      pageOverride?.description || description || seo?.defaultDescription || '';
    const effectiveRobots =
      robots === 'noindex,nofollow'
        ? robots
        : seo?.robotsIndex === false
          ? 'noindex,nofollow'
          : robots;

    document.title = fullTitle;
    upsertMetaTag('property', 'og:site_name', resolvedBrand);
    upsertMetaTag('property', 'og:type', 'website');
    upsertMetaTag('property', 'og:title', fullTitle);
    upsertMetaTag('property', 'og:url', canonicalUrl);

    const ogImg = pageOverride?.ogImage || seo?.ogImage || site?.ogImage;
    if (ogImg) {
      upsertMetaTag('property', 'og:image', ogImg);
    }

    if (resolvedDescription) {
      upsertMetaTag('name', 'description', resolvedDescription);
      upsertMetaTag('property', 'og:description', resolvedDescription);
    }
    if (effectiveRobots) {
      upsertMetaTag('name', 'robots', effectiveRobots);
    }
    if (seo?.googleVerification) {
      upsertMetaTag('name', 'google-site-verification', seo.googleVerification);
    }
    upsertCanonical(canonicalUrl);

    return () => {
      document.title = prevTitle;
    };
  }, [title, description, canonicalPath, robots, rawTitle, seo, site]);
}
