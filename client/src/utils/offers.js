export function isOfferWindowActive(offer) {
  if (!offer || !offer.enabled) return false;
  const now = Date.now();
  if (offer.startsAt && new Date(offer.startsAt).getTime() > now) return false;
  if (offer.endsAt && new Date(offer.endsAt).getTime() < now) return false;
  return true;
}

export function getEffectivePackagePrice(pkg, offersSettings) {
  const basePricePaise = Number(pkg?.pricePaise ?? pkg?.price_paise ?? 0);
  const manualOriginalPaise = Number(pkg?.originalPricePaise || 0);
  const slug = pkg?.slug || pkg?.id;

  const fest = offersSettings?.festivalOffer;
  const applies =
    isOfferWindowActive(fest) &&
    fest.autoApply &&
    Number(fest.discountPercent || 0) > 0 &&
    (!Array.isArray(fest.appliesToSlugs) ||
      fest.appliesToSlugs.length === 0 ||
      fest.appliesToSlugs.includes(slug));

  if (applies) {
    const pct = Math.min(90, Math.max(0, Number(fest.discountPercent || 0)));
    const discountPaise = Math.floor((basePricePaise * pct) / 100);
    const effectivePaise = Math.max(100, basePricePaise - discountPaise);
    return {
      effectivePaise,
      strikePaise: manualOriginalPaise > basePricePaise ? manualOriginalPaise : basePricePaise,
      discountPercent: pct,
      offerBadge: fest.badgeText || `${pct}% OFF`,
      offerTitle: fest.title || 'Special Offer',
      isAutoDiscounted: true,
    };
  }

  return {
    effectivePaise: basePricePaise,
    strikePaise: manualOriginalPaise > basePricePaise ? manualOriginalPaise : 0,
    discountPercent: 0,
    offerBadge: '',
    offerTitle: '',
    isAutoDiscounted: false,
  };
}
