/**
 * Built-in Festival Theme presets for Loga ML.
 * Nothing blocks admin overrides or custom uploaded backgrounds/banners stored in settings/festivals.
 */

export const FESTIVAL_PRESETS = [
  {
    id: 'diwali',
    name: 'Diwali',
    emoji: '🪔',
    effect: 'diwali',
    darkMode: true,
    defaultMonthDay: { start: '10-28', end: '11-04' },
    greetingTitle: '🪔 Happy Diwali to All!',
    greetingSubtitle: 'May your life shine with happiness, prosperity and success.',
    popupTitle: '🪔 HAPPY DIWALI TO ALL! 🪔',
    popupMessage:
      'May this festival of lights bring endless happiness, prosperity and digital success to your business.\n\n– Loganathan M | Web Developer',
    announcementText:
      '🪔 Happy Diwali! Celebrate the Festival of Lights with special festive offers on business websites!',
    badgeLabel: 'Diwali Special Theme',
    colors: {
      bg: '#0D0812',
      surface: '#1A1124',
      surface2: '#271936',
      primary: '#F59E0B',
      primaryLight: '#FCD34D',
      primaryDark: '#D97706',
      text: '#FEF3C7',
      muted: '#E2C693',
      border: '#78350F',
    },
    gradients: {
      button: 'linear-gradient(135deg, #FBBF24, #F59E0B 55%, #B45309)',
      accent: 'linear-gradient(90deg, #F59E0B, #EC4899, #FBBF24)',
    },
    bannerBg: '#92400E',
    bannerText: '#FEF3C7',
  },
  {
    id: 'christmas',
    name: 'Christmas',
    emoji: '🎄',
    effect: 'christmas',
    darkMode: false,
    defaultMonthDay: { start: '12-20', end: '12-26' },
    greetingTitle: '🎄 Merry Christmas!',
    greetingSubtitle: 'Wishing you warmth, joy, snowfall cheer, and a bright season ahead.',
    popupTitle: '🎄 MERRY CHRISTMAS! ❄️',
    popupMessage:
      'May your holidays sparkle with joy, warmth, and exciting growth opportunities for your brand.\n\n– Loganathan M | Web Developer',
    announcementText:
      '🎄 Merry Christmas! Launch your website this holiday season with festive packages & bonus support.',
    badgeLabel: 'Christmas Holiday Theme',
    colors: {
      bg: '#FFFBF7',
      surface: '#FFFFFF',
      surface2: '#ECFDF5',
      primary: '#DC2626',
      primaryLight: '#EF4444',
      primaryDark: '#991B1B',
      text: '#0F291E',
      muted: '#3F6251',
      border: '#BBF7D0',
    },
    gradients: {
      button: 'linear-gradient(135deg, #DC2626, #B91C1C 60%, #15803D)',
      accent: 'linear-gradient(90deg, #DC2626, #D4AF37, #15803D)',
    },
    bannerBg: '#991B1B',
    bannerText: '#FFFFFF',
  },
  {
    id: 'pongal',
    name: 'Pongal',
    emoji: '🌾',
    effect: 'pongal',
    darkMode: false,
    defaultMonthDay: { start: '01-13', end: '01-17' },
    greetingTitle: '🌾 Happy Pongal to All!',
    greetingSubtitle: 'May this harvest season bring abundance, gratitude, and sweet milestones.',
    popupTitle: '🌾 HAPPY PONGAL TO ALL! 🌞',
    popupMessage:
      'Thai Pirandhal Vazhi Pirakkum! Wishing your family and business an abundant, prosperous Pongal harvest.\n\n– Loganathan M | Web Developer',
    announcementText:
      '🌾 Happy Pongal! Traditional harvest greetings from Loga ML — grow your brand online today.',
    badgeLabel: 'Pongal Harvest Theme',
    colors: {
      bg: '#FFFBEB',
      surface: '#FFFFFF',
      surface2: '#FEF3C7',
      primary: '#D97706',
      primaryLight: '#F59E0B',
      primaryDark: '#92400E',
      text: '#291D0B',
      muted: '#6B4F28',
      border: '#FDE68A',
    },
    gradients: {
      button: 'linear-gradient(135deg, #F59E0B, #D97706 60%, #15803D)',
      accent: 'linear-gradient(90deg, #F59E0B, #EA580C, #16A34A)',
    },
    bannerBg: '#B45309',
    bannerText: '#FFFBEB',
  },
  {
    id: 'independence-day',
    name: 'Independence Day',
    emoji: '🇮🇳',
    effect: 'tricolour',
    darkMode: false,
    defaultMonthDay: { start: '08-14', end: '08-16' },
    greetingTitle: '🇮🇳 Happy Independence Day!',
    greetingSubtitle: 'Celebrating freedom, pride, and the spirit of Digital India.',
    popupTitle: '🇮🇳 HAPPY INDEPENDENCE DAY! 🇮🇳',
    popupMessage:
      'Saluting the spirit of unity, innovation, and freedom. Let us build empowering digital experiences together.\n\n– Loganathan M | Web Developer',
    announcementText:
      '🇮🇳 Happy Independence Day! Empowering Indian businesses with fast modern web platforms.',
    badgeLabel: 'Independence Day Tricolour',
    colors: {
      bg: '#F8FAFC',
      surface: '#FFFFFF',
      surface2: '#FFF7ED',
      primary: '#EA580C',
      primaryLight: '#FB923C',
      primaryDark: '#15803D',
      text: '#0F172A',
      muted: '#334155',
      border: '#FED7AA',
    },
    gradients: {
      button: 'linear-gradient(135deg, #FF9933, #1D4ED8 55%, #138808)',
      accent: 'linear-gradient(90deg, #FF9933, #000080, #138808)',
    },
    bannerBg: '#1E3A8A',
    bannerText: '#FFFFFF',
  },
  {
    id: 'republic-day',
    name: 'Republic Day',
    emoji: '🇮🇳',
    effect: 'tricolour',
    darkMode: false,
    defaultMonthDay: { start: '01-25', end: '01-27' },
    greetingTitle: '🇮🇳 Happy Republic Day!',
    greetingSubtitle: 'Honoring the Constitution and building forward with Digital India.',
    popupTitle: '🇮🇳 HAPPY REPUBLIC DAY! 🇮🇳',
    popupMessage:
      'Warm Republic Day wishes! Celebrating progress, integrity, and technology built in India.\n\n– Loganathan M | Web Developer',
    announcementText: '🇮🇳 Happy Republic Day! Launch your modern business presence with Loga ML.',
    badgeLabel: 'Republic Day Tricolour',
    colors: {
      bg: '#F8FAFC',
      surface: '#FFFFFF',
      surface2: '#ECFDF5',
      primary: '#1D4ED8',
      primaryLight: '#FF9933',
      primaryDark: '#138808',
      text: '#0F172A',
      muted: '#475569',
      border: '#BFDBFE',
    },
    gradients: {
      button: 'linear-gradient(135deg, #FF9933, #1D4ED8 55%, #138808)',
      accent: 'linear-gradient(90deg, #FF9933, #FFFFFF, #138808)',
    },
    bannerBg: '#1D4ED8',
    bannerText: '#FFFFFF',
  },
  {
    id: 'new-year',
    name: 'New Year',
    emoji: '🎆',
    effect: 'fireworks',
    darkMode: true,
    defaultMonthDay: { start: '12-30', end: '01-03' },
    greetingTitle: '🎆 Happy New Year!',
    greetingSubtitle: 'New goals, fresh momentum, and high-converting digital growth.',
    popupTitle: '🎆 HAPPY NEW YEAR! 🥂',
    popupMessage:
      'Wishing you an extraordinary year filled with bold launches, growth, and lasting success.\n\n– Loganathan M | Web Developer',
    announcementText: '🎆 Happy New Year! Start the year strong with a brand-new website from ₹599.',
    badgeLabel: 'New Year Fireworks Theme',
    colors: {
      bg: '#080E20',
      surface: '#111A34',
      surface2: '#1C294E',
      primary: '#EAB308',
      primaryLight: '#FDE047',
      primaryDark: '#CA8A04',
      text: '#F8FAFC',
      muted: '#94A3B8',
      border: '#334155',
    },
    gradients: {
      button: 'linear-gradient(135deg, #FDE047, #EAB308 55%, #0284C7)',
      accent: 'linear-gradient(90deg, #38BDF8, #FDE047, #A855F7)',
    },
    bannerBg: '#1E293B',
    bannerText: '#FDE047',
  },
  {
    id: 'tamil-new-year',
    name: 'Tamil New Year',
    emoji: '🪷',
    effect: 'pongal',
    darkMode: false,
    defaultMonthDay: { start: '04-13', end: '04-15' },
    greetingTitle: '🪷 இனிய தமிழ் புத்தாண்டு நல்வாழ்த்துக்கள்!',
    greetingSubtitle: 'Puthandu Vazthukal — Wishing prosperity, health, and new beginnings.',
    popupTitle: '🪷 HAPPY TAMIL NEW YEAR! 🪷',
    popupMessage:
      'இனிய தமிழ் புத்தாண்டு நல்வாழ்த்துக்கள்! May this Puthandu unlock fresh growth for your business.\n\n– Loganathan M | Web Developer',
    announcementText:
      '🪷 இனிய தமிழ் புத்தாண்டு நல்வாழ்த்துக்கள்! Launch your Tamil & English business website with Loga ML.',
    badgeLabel: 'Tamil Puthandu Theme',
    colors: {
      bg: '#FFFDF2',
      surface: '#FFFFFF',
      surface2: '#FEF9C3',
      primary: '#B45309',
      primaryLight: '#F59E0B',
      primaryDark: '#7C2D12',
      text: '#1C1917',
      muted: '#57534E',
      border: '#FDE68A',
    },
    gradients: {
      button: 'linear-gradient(135deg, #F59E0B, #B45309 60%, #15803D)',
      accent: 'linear-gradient(90deg, #F59E0B, #DC2626, #16A34A)',
    },
    bannerBg: '#92400E',
    bannerText: '#FEF3C7',
  },
  {
    id: 'holi',
    name: 'Holi',
    emoji: '🎨',
    effect: 'holi',
    darkMode: false,
    defaultMonthDay: { start: '03-13', end: '03-15' },
    greetingTitle: '🎨 Happy Holi!',
    greetingSubtitle: 'Celebrating vibrant colors, creativity, and joyful digital craft.',
    popupTitle: '🎨 HAPPY HOLI! 🌈',
    popupMessage:
      'May your life and brand be painted with bright colors of joy, creativity, and prosperity.\n\n– Loganathan M | Web Developer',
    announcementText: '🎨 Happy Holi! Bring colorful modern UI design to your business website.',
    badgeLabel: 'Holi Festival of Colors',
    colors: {
      bg: '#FFF9FC',
      surface: '#FFFFFF',
      surface2: '#FCE7F3',
      primary: '#DB2777',
      primaryLight: '#EC4899',
      primaryDark: '#9D174D',
      text: '#1E1B4B',
      muted: '#5B21B6',
      border: '#FBCFE8',
    },
    gradients: {
      button: 'linear-gradient(135deg, #EC4899, #8B5CF6 55%, #06B6D4)',
      accent: 'linear-gradient(90deg, #EC4899, #F59E0B, #10B981)',
    },
    bannerBg: '#BE185D',
    bannerText: '#FFFFFF',
  },
  {
    id: 'eid',
    name: 'Eid',
    emoji: '🌙',
    effect: 'crescent',
    darkMode: true,
    defaultMonthDay: { start: '03-30', end: '04-01' },
    greetingTitle: '🌙 Eid Mubarak!',
    greetingSubtitle: 'May peace, blessings, and harmony illuminate your journey.',
    popupTitle: '🌙 EID MUBARAK! ✨',
    popupMessage:
      'Wishing you and your loved ones joy, peace, and abundant success this Eid.\n\n– Loganathan M | Web Developer',
    announcementText: '🌙 Eid Mubarak! Wishing blessings & prosperity from Loga ML Studio.',
    badgeLabel: 'Eid Crescent Theme',
    colors: {
      bg: '#051A14',
      surface: '#0A2920',
      surface2: '#113A2D',
      primary: '#D4AF37',
      primaryLight: '#F3D06B',
      primaryDark: '#A17E19',
      text: '#ECFDF5',
      muted: '#A7F3D0',
      border: '#1E5442',
    },
    gradients: {
      button: 'linear-gradient(135deg, #F3D06B, #D4AF37 55%, #047857)',
      accent: 'linear-gradient(90deg, #059669, #D4AF37, #10B981)',
    },
    bannerBg: '#065F46',
    bannerText: '#FEF3C7',
  },
  {
    id: 'ramadan',
    name: 'Ramadan',
    emoji: '🏮',
    effect: 'crescent',
    darkMode: true,
    defaultMonthDay: { start: '03-01', end: '03-29' },
    greetingTitle: '🏮 Ramadan Kareem!',
    greetingSubtitle: 'May this blessed month bring reflection, kindness, and grace.',
    popupTitle: '🏮 RAMADAN KAREEM 🌙',
    popupMessage:
      'Wishing you a peaceful and blessed Ramadan filled with serenity and gratitude.\n\n– Loganathan M | Web Developer',
    announcementText: '🏮 Ramadan Kareem! Warm wishes from Loganathan M.',
    badgeLabel: 'Ramadan Lantern Theme',
    colors: {
      bg: '#0C1226',
      surface: '#162040',
      surface2: '#1E2C56',
      primary: '#F59E0B',
      primaryLight: '#FBBF24',
      primaryDark: '#B45309',
      text: '#F8FAFC',
      muted: '#CBD5E1',
      border: '#334155',
    },
    gradients: {
      button: 'linear-gradient(135deg, #FBBF24, #D97706 60%, #4F46E5)',
      accent: 'linear-gradient(90deg, #6366F1, #F59E0B, #38BDF8)',
    },
    bannerBg: '#1E1B4B',
    bannerText: '#FDE68A',
  },
  {
    id: 'onam',
    name: 'Onam',
    emoji: '🌼',
    effect: 'floral',
    darkMode: false,
    defaultMonthDay: { start: '09-04', end: '09-07' },
    greetingTitle: '🌼 Happy Onam!',
    greetingSubtitle: 'May the golden colors of Pookkalam bring joy and unity.',
    popupTitle: '🌼 HAPPY ONAM! ✨',
    popupMessage:
      'Wishing you a joyous Onam filled with prosperity, harmony, and bright celebrations.\n\n– Loganathan M | Web Developer',
    announcementText: '🌼 Happy Onam! Celebrate the harvest festival with Loga ML.',
    badgeLabel: 'Onam Kasavu & Gold',
    colors: {
      bg: '#FEFCE8',
      surface: '#FFFFFF',
      surface2: '#ECFDF5',
      primary: '#CA8A04',
      primaryLight: '#EAB308',
      primaryDark: '#15803D',
      text: '#1C1917',
      muted: '#57534E',
      border: '#FDE047',
    },
    gradients: {
      button: 'linear-gradient(135deg, #EAB308, #CA8A04 55%, #16A34A)',
      accent: 'linear-gradient(90deg, #EAB308, #F97316, #16A34A)',
    },
    bannerBg: '#854D0E',
    bannerText: '#FEF9C3',
  },
  {
    id: 'navaratri',
    name: 'Navaratri',
    emoji: '✨',
    effect: 'holi',
    darkMode: false,
    defaultMonthDay: { start: '10-02', end: '10-12' },
    greetingTitle: '✨ Happy Navaratri!',
    greetingSubtitle: 'Celebrating nine radiant nights of devotion, culture, and grace.',
    popupTitle: '✨ HAPPY NAVARATRI! 🪔',
    popupMessage:
      'Wishing you strength, wisdom, and joyous celebrations throughout Navaratri.\n\n– Loganathan M | Web Developer',
    announcementText: '✨ Happy Navaratri! Special festive packages available now.',
    badgeLabel: 'Navaratri Festive Theme',
    colors: {
      bg: '#FDF4FF',
      surface: '#FFFFFF',
      surface2: '#FAE8FF',
      primary: '#A21CAF',
      primaryLight: '#D946EF',
      primaryDark: '#701A75',
      text: '#2E1065',
      muted: '#6B21A8',
      border: '#F0ABFC',
    },
    gradients: {
      button: 'linear-gradient(135deg, #D946EF, #A21CAF 55%, #EA580C)',
      accent: 'linear-gradient(90deg, #A21CAF, #F59E0B, #EC4899)',
    },
    bannerBg: '#86198F',
    bannerText: '#FFFFFF',
  },
  {
    id: 'ganesh-chaturthi',
    name: 'Ganesh Chaturthi',
    emoji: '🙏',
    effect: 'pongal',
    darkMode: false,
    defaultMonthDay: { start: '09-06', end: '09-09' },
    greetingTitle: '🙏 Happy Ganesh Chaturthi!',
    greetingSubtitle: 'Wishing wisdom, auspicious beginnings, and obstacle-free success.',
    popupTitle: '🙏 GANPATI BAPPA MORYA! ✨',
    popupMessage:
      'May Lord Ganesha bless your new ventures with wisdom, prosperity, and steady growth.\n\n– Loganathan M | Web Developer',
    announcementText: '🙏 Happy Ganesh Chaturthi! Auspicious beginnings for your new website.',
    badgeLabel: 'Ganesh Chaturthi Theme',
    colors: {
      bg: '#FFF7ED',
      surface: '#FFFFFF',
      surface2: '#FFEDD5',
      primary: '#EA580C',
      primaryLight: '#F97316',
      primaryDark: '#9A3412',
      text: '#431407',
      muted: '#7C2D12',
      border: '#FED7AA',
    },
    gradients: {
      button: 'linear-gradient(135deg, #FB923C, #EA580C 55%, #B91C1C)',
      accent: 'linear-gradient(90deg, #EA580C, #F59E0B, #DC2626)',
    },
    bannerBg: '#9A3412',
    bannerText: '#FFF7ED',
  },
  {
    id: 'womens-day',
    name: "Women's Day",
    emoji: '💜',
    effect: 'floral',
    darkMode: false,
    defaultMonthDay: { start: '03-07', end: '03-09' },
    greetingTitle: "💜 Happy Women's Day!",
    greetingSubtitle: 'Celebrating women founders, creators, engineers, and changemakers.',
    popupTitle: "💜 HAPPY WOMEN'S DAY! ✨",
    popupMessage:
      'Honoring leadership, resilience, and creativity across every community and industry.\n\n– Loganathan M | Web Developer',
    announcementText: "💜 Happy International Women's Day! Special support for women-led brands.",
    badgeLabel: "Women's Day Theme",
    colors: {
      bg: '#FAF5FF',
      surface: '#FFFFFF',
      surface2: '#F3E8FF',
      primary: '#7E22CE',
      primaryLight: '#A855F7',
      primaryDark: '#581C87',
      text: '#2E1065',
      muted: '#6B21A8',
      border: '#E9D5FF',
    },
    gradients: {
      button: 'linear-gradient(135deg, #A855F7, #7E22CE 55%, #EC4899)',
      accent: 'linear-gradient(90deg, #7E22CE, #EC4899, #8B5CF6)',
    },
    bannerBg: '#6B21A8',
    bannerText: '#FFFFFF',
  },
  {
    id: 'valentines-day',
    name: "Valentine's Day",
    emoji: '❤️',
    effect: 'hearts',
    darkMode: false,
    defaultMonthDay: { start: '02-13', end: '02-15' },
    greetingTitle: '❤️ Happy Valentine’s Day!',
    greetingSubtitle: 'Crafted with care, passion, and thoughtful user experiences.',
    popupTitle: '❤️ HAPPY VALENTINE’S DAY! ✨',
    popupMessage:
      'Sending appreciation and warm wishes to every founder and partner who loves what we build together.\n\n– Loganathan M | Web Developer',
    announcementText: '❤️ Crafted with love for fast growing brands — Explore Packages.',
    badgeLabel: 'Valentine Theme',
    colors: {
      bg: '#FFF1F2',
      surface: '#FFFFFF',
      surface2: '#FFE4E6',
      primary: '#E11D48',
      primaryLight: '#F43F5E',
      primaryDark: '#9F1239',
      text: '#4C0519',
      muted: '#881337',
      border: '#FECDD3',
    },
    gradients: {
      button: 'linear-gradient(135deg, #F43F5E, #E11D48 55%, #BE123C)',
      accent: 'linear-gradient(90deg, #E11D48, #EC4899, #F43F5E)',
    },
    bannerBg: '#BE123C',
    bannerText: '#FFFFFF',
  },
  {
    id: 'teachers-day',
    name: "Teachers' Day",
    emoji: '📚',
    effect: 'floral',
    darkMode: false,
    defaultMonthDay: { start: '09-05', end: '09-05' },
    greetingTitle: "📚 Happy Teachers' Day!",
    greetingSubtitle: 'Grateful to every mentor and educator guiding the next generation.',
    popupTitle: "📚 HAPPY TEACHERS' DAY! ✨",
    popupMessage:
      'Saluting teachers and mentors who inspire lifelong curiosity and innovation.\n\n– Loganathan M | Web Developer',
    announcementText: "📚 Happy Teachers' Day! Special pricing for educators, coaching & EdTech sites.",
    badgeLabel: "Teachers' Day Theme",
    colors: {
      bg: '#F8FAFC',
      surface: '#FFFFFF',
      surface2: '#E0F2FE',
      primary: '#0369A1',
      primaryLight: '#0EA5E9',
      primaryDark: '#0C4A6E',
      text: '#0F172A',
      muted: '#475569',
      border: '#BAE6FD',
    },
    gradients: {
      button: 'linear-gradient(135deg, #0EA5E9, #0369A1 55%, #1D4ED8)',
      accent: 'linear-gradient(90deg, #0369A1, #F59E0B, #0EA5E9)',
    },
    bannerBg: '#0C4A6E',
    bannerText: '#FFFFFF',
  },
  {
    id: 'childrens-day',
    name: "Children's Day",
    emoji: '🎈',
    effect: 'holi',
    darkMode: false,
    defaultMonthDay: { start: '11-14', end: '11-14' },
    greetingTitle: "🎈 Happy Children's Day!",
    greetingSubtitle: 'Celebrating curiosity, imagination, and bright playful futures.',
    popupTitle: "🎈 HAPPY CHILDREN'S DAY! 🌟",
    popupMessage:
      'Keep dreaming boldly and creating playfully — warm Children’s Day wishes!\n\n– Loganathan M | Web Developer',
    announcementText: "🎈 Happy Children's Day! Creative designs for schools, clubs & brands.",
    badgeLabel: "Children's Day Theme",
    colors: {
      bg: '#F0F9FF',
      surface: '#FFFFFF',
      surface2: '#FEF3C7',
      primary: '#0284C7',
      primaryLight: '#38BDF8',
      primaryDark: '#0369A1',
      text: '#0F172A',
      muted: '#475569',
      border: '#BAE6FD',
    },
    gradients: {
      button: 'linear-gradient(135deg, #38BDF8, #0284C7 55%, #F59E0B)',
      accent: 'linear-gradient(90deg, #38BDF8, #F59E0B, #10B981)',
    },
    bannerBg: '#0369A1',
    bannerText: '#FFFFFF',
  },
];

export function getAllFestivalDefinitions(festivalSettings = {}) {
  const custom = Array.isArray(festivalSettings?.customFestivals)
    ? festivalSettings.customFestivals
    : [];
  const mergedBuiltIns = FESTIVAL_PRESETS.map((preset) => {
    const customOverride = festivalSettings?.overrides?.[preset.id];
    return customOverride ? { ...preset, ...customOverride } : preset;
  });
  return [...mergedBuiltIns, ...custom];
}

export function getTodayIstDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function isDateInMonthDayWindow(todayYmd, startMmDd, endMmDd) {
  if (!startMmDd || !endMmDd) return false;
  const mmdd = todayYmd.slice(5, 10);
  if (startMmDd <= endMmDd) {
    return mmdd >= startMmDd && mmdd <= endMmDd;
  }
  // Wrap around year-end (e.g. 12-30 to 01-03)
  return mmdd >= startMmDd || mmdd <= endMmDd;
}

export function resolveScheduledFestivalId(festivalSettings = {}, date = new Date()) {
  if (!festivalSettings?.autoSchedule) return '';
  const today = getTodayIstDateString(date);
  const schedules = festivalSettings?.schedules || {};
  const allDefs = getAllFestivalDefinitions(festivalSettings);

  // Explicit YYYY-MM-DD admin schedules take highest priority
  for (const def of allDefs) {
    const sch = schedules[def.id];
    if (sch && sch.enabled !== false && sch.startDate && sch.endDate) {
      if (today >= sch.startDate && today <= sch.endDate) {
        return def.id;
      }
    }
  }

  // Fallback: recurring default annual festival dates (if schedule not explicitly disabled)
  for (const def of allDefs) {
    const sch = schedules[def.id];
    if (sch && sch.enabled === false) continue;
    if (def.defaultMonthDay && isDateInMonthDayWindow(today, def.defaultMonthDay.start, def.defaultMonthDay.end)) {
      return def.id;
    }
  }

  return '';
}

export function resolveActiveFestival(festivalSettings = {}, urlSearch = '') {
  const params = new URLSearchParams(urlSearch || '');
  const previewParam = params.get('previewFestival') || '';
  const activeId =
    previewParam ||
    festivalSettings?.activeFestivalId ||
    resolveScheduledFestivalId(festivalSettings);

  if (!activeId) return null;
  const all = getAllFestivalDefinitions(festivalSettings);
  return all.find((f) => f.id === activeId) || null;
}
