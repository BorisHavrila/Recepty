import React, { useState, useEffect, useMemo } from 'react';
import {
  ChefHat,
  Search,
  Clock,
  Users,
  Heart,
  Plus,
  Edit3,
  Trash2,
  X,
  Check,
  Sparkles,
  BookOpen,
  Lightbulb,
  Filter,
  ChevronRight,
  Camera,
  Image as ImageIcon,
  Lock,
  Unlock,
  ArrowLeft,
  Flame,
  Utensils,
  RotateCcw,
  Download,
  Wand2,
  Upload
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';
import { uploadRecipeImages } from './lib/recipeImageUploads';

// --- SMART FILTER HLAVNÝCH SUROVÍN (BEZ SOLI, KORENIA, BYLINIEK, OLEJA A CIBUĽA/CESNAK ZÁKLADOV) ---
const SMART_FILTER_GROUPS = [
  {
    id: 'maso_bielkoviny',
    title: 'Mäso & Bielkoviny',
    emoji: '🥩',
    items: [
      { id: 'kuracie', label: 'Kuracie mäso', keywords: ['kurac', 'kuracie', 'kurča'] },
      { id: 'bravcove', label: 'Bravčové mäso', keywords: ['bravč', 'bravc', 'karé', 'krkovičk', 'plieck', 'bôčik', 'slanink', 'panenk'] },
      { id: 'hovadzie', label: 'Hovädzie mäso', keywords: ['hovädz', 'hovadz', 'sviečkovic', 'roštenk', 'lýtko', 'teľac'] },
      { id: 'ryby', label: 'Ryby & Morské plody', keywords: ['ryb', 'losos', 'tresk', 'pstruh', 'tunia', 'krevety'] },
      { id: 'vajcia', label: 'Vajcia', keywords: ['vajc', 'vajce', 'vajcia', 'žĺtk', 'bielk'] },
      { id: 'syr_tvaroh', label: 'Syr & Tvaroh', keywords: ['syr', 'tvaroh', 'mozzarell', 'parmezán', 'eidam', 'čedar', 'niva', 'bryndz'] }
    ]
  },
  {
    id: 'prilohy_zaklady',
    title: 'Prílohy & Základy',
    emoji: '🥔',
    items: [
      { id: 'zemiaky', label: 'Zemiaky', keywords: ['zemiak', 'pyré', 'hranol'] },
      { id: 'ryza', label: 'Ryža', keywords: ['ryž', 'rizot', 'basmati', 'jazmínov'] },
      { id: 'cestoviny', label: 'Cestoviny', keywords: ['cestovin', 'špaget', 'penne', 'lasagn', 'rezanc', 'makarón', 'gnocchi'] },
      { id: 'muka_pecivo', label: 'Múka, Krupica & Pečivo', keywords: ['múk', 'krupic', 'strúhank', 'chlieb', 'rožok', 'žemľ', 'knedľ', 'lístkov', 'piškót'] }
    ]
  },
  {
    id: 'mliecne_omacky',
    title: 'Mliečne & Omáčky',
    emoji: '🥛',
    items: [
      { id: 'smotana', label: 'Smotana', keywords: ['smotan', 'šľahačk'] },
      { id: 'mlieko_maslo', label: 'Mlieko & Maslo', keywords: ['mliek', 'masl', 'jogurt', 'kefír'] },
      { id: 'paradajkovy_zaklad', label: 'Paradajkový základ', keywords: ['passat', 'pretlak', 'lúpané paradajky', 'krájané paradajky', 'paradajkov'] }
    ]
  },
  {
    id: 'zelenina_ovocie',
    title: 'Zelenina, Huby & Ovocie',
    emoji: '🥦',
    items: [
      { id: 'zelenina', label: 'Zelenina', keywords: ['mrkv', 'petržlen', 'zeler', 'paprik', 'cuket', 'baklažán', 'karfiol', 'brokolic', 'kapust', 'špenát', 'hrášok', 'kukuric', 'uhork', 'pór', 'tekvic'] },
      { id: 'paradajky', label: 'Čerstvé paradajky', keywords: ['paradajk'] },
      { id: 'huby', label: 'Huby & Šampiňóny', keywords: ['hub', 'šampiňón', 'hríb', 'hliv'] },
      { id: 'ovocie', label: 'Ovocie', keywords: ['jablk', 'banán', 'jahod', 'čučoriedk', 'malin', 'čerešn', 'marhuľ', 'slivk', 'citrón', 'pomaranč'] }
    ]
  }
];

const ALL_SMART_TAGS = SMART_FILTER_GROUPS.flatMap((group) => group.items);

function detectSmartTagsFromIngredients(ingredients = []) {
  const flatIngredients = Array.isArray(ingredients)
    ? ingredients
    : [...(ingredients?.main || []), ...(ingredients?.side || [])];

  const combinedText = flatIngredients
    .map((ing) => (typeof ing === 'string' ? ing : ing?.name || ''))
    .join(' ')
    .toLowerCase();

  if (!combinedText.trim()) return [];

  const matchedIds = [];
  ALL_SMART_TAGS.forEach((tag) => {
    const hasMatch = tag.keywords.some((kw) => combinedText.includes(kw.toLowerCase()));
    if (hasMatch) {
      matchedIds.push(tag.id);
    }
  });
  return matchedIds;
}

function getAllIngredients(recipe) {
  if (Array.isArray(recipe?.ingredients)) {
    return recipe.ingredients;
  }
  return [...(recipe?.ingredients?.main || []), ...(recipe?.ingredients?.side || [])];
}

// --- VÝPOČET DÁTUMOV VEĽKEJ NOCI (ANONYMOUS GREGORIAN ALGORITHM) ---
function getEasterMondayDate(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = Marec, 4 = Apríl
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  // Easter Sunday + 1 day = Easter Monday
  const easterMonday = new Date(year, month - 1, day + 1);
  easterMonday.setHours(23, 59, 59, 999);
  return easterMonday;
}

function getEasterStartDate(year) {
  const easterMonday = getEasterMondayDate(year);
  // 3 týždne (21 dní) pred Veľkou nocou
  const start = new Date(easterMonday);
  start.setDate(easterMonday.getDate() - 21);
  start.setHours(0, 0, 0, 0);
  return start;
}

// --- AUTOMATICKÁ DETEKCIA SEZÓNNEJ TÉMY PODĽA DÁTUMU ---
function detectSeasonTheme(date = new Date()) {
  const year = date.getFullYear();
  const current = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);

  const jan10 = new Date(year, 0, 10, 23, 59, 59, 999);
  const easterStart = getEasterStartDate(year);
  const easterEnd = getEasterMondayDate(year);
  const june20 = new Date(year, 5, 20, 23, 59, 59, 999);
  const sept22 = new Date(year, 8, 22, 23, 59, 59, 999);
  const oct26 = new Date(year, 9, 26, 0, 0, 0, 0);
  const nov2 = new Date(year, 10, 2, 23, 59, 59, 999);
  const nov3 = new Date(year, 10, 3, 0, 0, 0, 0);
  const dec15 = new Date(year, 11, 15, 23, 59, 59, 999);

  // 1. Od začiatku roka (1.1.) do 10.1.: Ohňostroje / Nový rok
  if (current <= jan10) {
    return 'newyear';
  }

  // 2. Potom Zima až kým nezačne obdobie 3 týždňov pred Veľkou nocou
  if (current < easterStart) {
    return 'winter';
  }

  // 3. Veľká noc: 3 týždne pred Veľkou nocou až po Veľkonočný pondelok
  if (current >= easterStart && current <= easterEnd) {
    return 'easter';
  }

  // 4. Potom Jar až do 20.6.
  if (current <= june20) {
    return 'spring';
  }

  // 5. Potom Leto až do 22.9.
  if (current <= sept22) {
    return 'summer';
  }

  // 6. Potom Jeseň (do 25.10.)
  if (current < oct26) {
    return 'autumn';
  }

  // 7. Halloween (26.10. – 2.11.)
  if (current >= oct26 && current <= nov2) {
    return 'halloween';
  }
 // 8. Zima (3.11. - 15.12.)
  if (current >= nov3 && current <= dec15) {
    return 'winter';
  }
  
  // 9. Od 15.12. až do konca roka: Vianoce
  return 'christmas';
}

// --- VÝRAZNEJŠIE SEZÓNNE MOTÍVY POZADIA ---
const SEASON_THEMES = {
  newyear: {
    id: 'newyear',
    label: 'Ohňostroje & Nový rok',
    badgeEmoji: '🎆',
    bgStyle: {
      backgroundColor: '#0f172a',
      backgroundImage: `
        radial-gradient(circle at 15% 18%, rgba(250, 204, 21, 0.34), transparent 34%),
        radial-gradient(circle at 82% 22%, rgba(244, 63, 94, 0.30), transparent 36%),
        radial-gradient(circle at 50% 85%, rgba(56, 189, 248, 0.24), transparent 45%),
        linear-gradient(155deg, #0b1120 0%, #1e1b4b 52%, #0f172a 100%)
      `
    },
    surfaceClass: 'bg-white/92 backdrop-blur-md border-amber-200/80 shadow-xl',
    accentText: 'text-amber-600'
  },
  winter: {
    id: 'winter',
    label: 'Zima (Modrá, stromčeky & sánky)',
    badgeEmoji: '❄️',
    bgStyle: {
      backgroundColor: '#bae6fd',
      backgroundImage: `
        radial-gradient(circle at 18% 15%, rgba(255, 255, 255, 0.72), transparent 38%),
        radial-gradient(circle at 84% 20%, rgba(59, 130, 246, 0.28), transparent 42%),
        linear-gradient(180deg, #7dd3fc 0%, #bae6fd 45%, #e0f2fe 100%)
      `
    },
    surfaceClass: 'bg-white/88 backdrop-blur-md border-sky-200 shadow-xl',
    accentText: 'text-sky-700'
  },
  easter: {
    id: 'easter',
    label: 'Veľká noc',
    badgeEmoji: '🐣',
    bgStyle: {
      backgroundColor: '#fef9c3',
      backgroundImage: `
        radial-gradient(circle at 14% 20%, rgba(244, 114, 182, 0.28), transparent 36%),
        radial-gradient(circle at 85% 18%, rgba(74, 222, 128, 0.28), transparent 38%),
        linear-gradient(150deg, #fef9c3 0%, #dcfce7 52%, #fce7f3 100%)
      `
    },
    surfaceClass: 'bg-white/90 backdrop-blur-md border-emerald-200 shadow-xl',
    accentText: 'text-emerald-700'
  },
  spring: {
    id: 'spring',
    label: 'Jar',
    badgeEmoji: '🌷',
    bgStyle: {
      backgroundColor: '#dcfce7',
      backgroundImage: `
        radial-gradient(circle at 16% 18%, rgba(251, 113, 133, 0.25), transparent 36%),
        radial-gradient(circle at 85% 25%, rgba(52, 211, 153, 0.30), transparent 40%),
        linear-gradient(160deg, #d1fae5 0%, #ecfdf5 52%, #fce7f3 100%)
      `
    },
    surfaceClass: 'bg-white/90 backdrop-blur-md border-emerald-200 shadow-xl',
    accentText: 'text-emerald-700'
  },
  summer: {
    id: 'summer',
    label: 'Leto',
    badgeEmoji: '☀️',
    bgStyle: {
      backgroundColor: '#fef08a',
      backgroundImage: `
        radial-gradient(circle at 82% 14%, rgba(251, 146, 60, 0.38), transparent 36%),
        radial-gradient(circle at 15% 25%, rgba(56, 189, 248, 0.32), transparent 40%),
        linear-gradient(155deg, #bae6fd 0%, #fef9c3 52%, #fed7aa 100%)
      `
    },
    surfaceClass: 'bg-white/90 backdrop-blur-md border-amber-200 shadow-xl',
    accentText: 'text-amber-700'
  },
  autumn: {
    id: 'autumn',
    label: 'Jeseň',
    badgeEmoji: '🍂',
    bgStyle: {
      backgroundColor: '#ffedd5',
      backgroundImage: `
        radial-gradient(circle at 16% 18%, rgba(234, 88, 12, 0.28), transparent 38%),
        radial-gradient(circle at 86% 24%, rgba(202, 138, 4, 0.26), transparent 40%),
        linear-gradient(155deg, #fed7aa 0%, #fef3c7 52%, #fde68a 100%)
      `
    },
    surfaceClass: 'bg-white/90 backdrop-blur-md border-orange-200 shadow-xl',
    accentText: 'text-orange-700'
  },
  halloween: {
    id: 'halloween',
    label: 'Halloween',
    badgeEmoji: '🎃',
    bgStyle: {
      backgroundColor: '#1e1b4b',
      backgroundImage: `
        radial-gradient(circle at 18% 20%, rgba(249, 115, 22, 0.34), transparent 38%),
        radial-gradient(circle at 84% 22%, rgba(168, 85, 247, 0.32), transparent 40%),
        linear-gradient(160deg, #18181b 0%, #2e1065 55%, #431407 100%)
      `
    },
    surfaceClass: 'bg-white/92 backdrop-blur-md border-orange-300/80 shadow-xl',
    accentText: 'text-orange-600'
  },
  christmas: {
    id: 'christmas',
    label: 'Vianoce',
    badgeEmoji: '🎄',
    bgStyle: {
      backgroundColor: '#991b1b',
      backgroundImage: `
        radial-gradient(circle at 15% 16%, rgba(250, 204, 21, 0.34), transparent 36%),
        radial-gradient(circle at 85% 20%, rgba(34, 197, 94, 0.34), transparent 40%),
        linear-gradient(155deg, #7f1d1d 0%, #14532d 55%, #991b1b 100%)
      `
    },
    surfaceClass: 'bg-white/92 backdrop-blur-md border-red-200/80 shadow-xl',
    accentText: 'text-red-700'
  }
};

// --- VÝRAZNEJŠIE SVG DEKORÁCIE NA POZADÍ PRE KAŽDÚ TÉMU ---
function SeasonalBackgroundDecor({ themeId }) {
  if (themeId === 'winter') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
        {/* Veľké modré zimné stromčeky vľavo a vpravo */}
        <svg className="absolute -left-6 bottom-12 h-72 w-56 text-sky-700/35" viewBox="0 0 160 220" fill="currentColor">
          <polygon points="80,10 25,95 135,95" />
          <polygon points="80,55 15,145 145,145" />
          <polygon points="80,105 8,192 152,192" />
          <rect x="68" y="190" width="24" height="28" rx="3" fill="#0369a1" fillOpacity="0.55" />
          {/* Sneh na konároch */}
          <path d="M55 68 Q80 56 105 68" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" fill="none" strokeOpacity="0.85" />
          <path d="M40 122 Q80 108 120 122" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" fill="none" strokeOpacity="0.85" />
        </svg>

        <svg className="absolute right-6 top-16 h-64 w-52 text-blue-700/30" viewBox="0 0 160 220" fill="currentColor">
          <polygon points="80,12 28,96 132,96" />
          <polygon points="80,58 18,146 142,146" />
          <polygon points="80,108 10,192 150,192" />
          <rect x="68" y="190" width="24" height="28" rx="3" fill="#1d4ed8" fillOpacity="0.5" />
        </svg>

        {/* Výrazné sánky kĺžuce sa v dolnej časti */}
        <svg className="absolute right-12 bottom-6 h-36 w-56 text-blue-800/55" viewBox="0 0 220 120" fill="none">
          {/* Drevené latky sánok */}
          <rect x="38" y="42" width="118" height="10" rx="4" fill="#1d4ed8" />
          <rect x="42" y="56" width="118" height="10" rx="4" fill="#2563eb" />
          {/* Stojky */}
          <line x1="60" y1="66" x2="60" y2="90" stroke="#1e3a8a" strokeWidth="7" strokeLinecap="round" />
          <line x1="136" y1="66" x2="136" y2="90" stroke="#1e3a8a" strokeWidth="7" strokeLinecap="round" />
          {/* Zahnuté lyžiny */}
          <path d="M24 90 H164 C182 90 190 74 184 62" stroke="#0f172a" strokeOpacity="0.55" strokeWidth="8" strokeLinecap="round" />
          {/* Malý zasnežený stromček na sánkach */}
          <polygon points="96,10 78,34 114,34" fill="#0284c7" />
          <polygon points="96,22 72,44 120,44" fill="#0369a1" />
        </svg>

        {/* Snehové vločky */}
        <svg className="absolute left-1/4 top-14 h-20 w-20 text-white/80" viewBox="0 0 64 64" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
          <line x1="32" y1="6" x2="32" y2="58" />
          <line x1="6" y1="32" x2="58" y2="32" />
          <line x1="13" y1="13" x2="51" y2="51" />
          <line x1="51" y1="13" x2="13" y2="51" />
        </svg>
        <svg className="absolute right-1/3 top-44 h-14 w-14 text-sky-600/45" viewBox="0 0 64 64" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
          <line x1="32" y1="6" x2="32" y2="58" />
          <line x1="6" y1="32" x2="58" y2="32" />
          <line x1="13" y1="13" x2="51" y2="51" />
          <line x1="51" y1="13" x2="13" y2="51" />
        </svg>

        {/* Zasnežené modré kopce na spodku */}
        <svg className="absolute inset-x-0 bottom-0 h-44 w-full" viewBox="0 0 1440 220" preserveAspectRatio="none">
          <path d="M0,130 Q340,45 720,125 T1440,105 L1440,220 L0,220 Z" fill="#38bdf8" fillOpacity="0.35" />
          <path d="M0,165 Q420,95 880,160 T1440,140 L1440,220 L0,220 Z" fill="#ffffff" fillOpacity="0.72" />
        </svg>
      </div>
    );
  }

  if (themeId === 'christmas') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
        <svg className="absolute left-6 bottom-8 h-64 w-52 text-emerald-400/45" viewBox="0 0 160 220" fill="currentColor">
          <polygon points="80,10 26,95 134,95" />
          <polygon points="80,55 16,145 144,145" />
          <polygon points="80,105 8,192 152,192" />
          <rect x="68" y="190" width="24" height="28" rx="3" fill="#eab308" fillOpacity="0.65" />
          <circle cx="80" cy="8" r="8" fill="#facc15" />
        </svg>
        <svg className="absolute right-8 top-20 h-56 w-44 text-amber-300/45" viewBox="0 0 160 220" fill="currentColor">
          <polygon points="80,10 26,95 134,95" />
          <polygon points="80,55 16,145 144,145" />
          <polygon points="80,105 8,192 152,192" />
          <rect x="68" y="190" width="24" height="28" rx="3" fill="#ef4444" fillOpacity="0.6" />
        </svg>
        <svg className="absolute right-1/4 bottom-10 h-28 w-28 text-amber-300/55" viewBox="0 0 100 100" fill="currentColor">
          <polygon points="50,5 63,35 95,38 70,58 78,90 50,72 22,90 30,58 5,38 37,35" />
        </svg>
      </div>
    );
  }

  if (themeId === 'newyear') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
        <svg className="absolute left-10 top-20 h-44 w-44 text-amber-300/50" viewBox="0 0 120 120" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
          <circle cx="60" cy="60" r="8" fill="currentColor" />
          <line x1="60" y1="8" x2="60" y2="34" />
          <line x1="60" y1="86" x2="60" y2="112" />
          <line x1="8" y1="60" x2="34" y2="60" />
          <line x1="86" y1="60" x2="112" y2="60" />
          <line x1="23" y1="23" x2="41" y2="41" />
          <line x1="79" y1="79" x2="97" y2="97" />
          <line x1="97" y1="23" x2="79" y2="41" />
          <line x1="41" y1="79" x2="23" y2="97" />
        </svg>
        <svg className="absolute right-12 bottom-16 h-52 w-52 text-rose-400/45" viewBox="0 0 120 120" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
          <circle cx="60" cy="60" r="8" fill="currentColor" />
          <line x1="60" y1="8" x2="60" y2="34" />
          <line x1="60" y1="86" x2="60" y2="112" />
          <line x1="8" y1="60" x2="34" y2="60" />
          <line x1="86" y1="60" x2="112" y2="60" />
          <line x1="23" y1="23" x2="41" y2="41" />
          <line x1="79" y1="79" x2="97" y2="97" />
          <line x1="97" y1="23" x2="79" y2="41" />
          <line x1="41" y1="79" x2="23" y2="97" />
        </svg>
      </div>
    );
  }

  if (themeId === 'easter') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
        <svg className="absolute left-8 bottom-12 h-44 w-36" viewBox="0 0 100 130">
          <ellipse cx="50" cy="72" rx="34" ry="46" fill="#f472b6" fillOpacity="0.45" stroke="#db2777" strokeOpacity="0.4" strokeWidth="3" />
          <path d="M18 68 Q50 54 82 68" stroke="#fef08a" strokeWidth="6" fill="none" />
          <path d="M22 86 Q50 74 78 86" stroke="#4ade80" strokeWidth="6" fill="none" />
        </svg>
        <svg className="absolute right-10 bottom-14 h-44 w-36" viewBox="0 0 100 130">
          <ellipse cx="50" cy="72" rx="34" ry="46" fill="#4ade80" fillOpacity="0.45" stroke="#16a34a" strokeOpacity="0.4" strokeWidth="3" />
          <circle cx="50" cy="72" r="12" fill="#facc15" fillOpacity="0.7" />
        </svg>
      </div>
    );
  }

  if (themeId === 'spring') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
        <svg className="absolute left-8 bottom-10 h-44 w-32" viewBox="0 0 100 140">
          <line x1="50" y1="65" x2="50" y2="136" stroke="#16a34a" strokeOpacity="0.55" strokeWidth="6" strokeLinecap="round" />
          <path d="M22 30 H78 V52 C78 68 22 68 22 52 Z" fill="#fb7185" fillOpacity="0.55" />
          <path d="M36 30 L50 44 L64 30" fill="#f43f5e" fillOpacity="0.6" />
        </svg>
        <svg className="absolute right-10 top-24 h-36 w-36" viewBox="0 0 100 100">
          <circle cx="50" cy="24" r="16" fill="#f472b6" fillOpacity="0.45" />
          <circle cx="76" cy="44" r="16" fill="#fb7185" fillOpacity="0.45" />
          <circle cx="66" cy="74" r="16" fill="#f472b6" fillOpacity="0.45" />
          <circle cx="34" cy="74" r="16" fill="#fb7185" fillOpacity="0.45" />
          <circle cx="24" cy="44" r="16" fill="#f472b6" fillOpacity="0.45" />
          <circle cx="50" cy="50" r="14" fill="#facc15" fillOpacity="0.8" />
        </svg>
      </div>
    );
  }

  if (themeId === 'summer') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
        <svg className="absolute right-8 top-12 h-48 w-48 text-amber-400/55" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="28" fill="currentColor" />
          <line x1="60" y1="6" x2="60" y2="22" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <line x1="60" y1="98" x2="60" y2="114" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <line x1="6" y1="60" x2="22" y2="60" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <line x1="98" y1="60" x2="114" y2="60" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <svg className="absolute inset-x-0 bottom-0 h-32 w-full" viewBox="0 0 1440 140" preserveAspectRatio="none">
          <path d="M0,55 Q360,15 720,60 T1440,50 L1440,140 L0,140 Z" fill="#38bdf8" fillOpacity="0.32" />
        </svg>
      </div>
    );
  }

  if (themeId === 'autumn') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
        <svg className="absolute left-8 top-24 h-36 w-36 text-orange-500/45" viewBox="0 0 100 100" fill="currentColor">
          <path d="M50 10 L62 38 L92 35 L70 56 L82 84 L50 68 L18 84 L30 56 L8 35 L38 38 Z" />
        </svg>
        <svg className="absolute right-10 bottom-16 h-40 w-40 text-amber-600/40" viewBox="0 0 100 100" fill="currentColor">
          <path d="M50 10 L62 38 L92 35 L70 56 L82 84 L50 68 L18 84 L30 56 L8 35 L38 38 Z" />
        </svg>
      </div>
    );
  }

  if (themeId === 'halloween') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none">
        {/* Výrazná tekvica vľavo dole */}
        <svg className="absolute left-8 bottom-10 h-44 w-52" viewBox="0 0 160 130">
          <ellipse cx="48" cy="74" rx="28" ry="42" fill="#ea580c" fillOpacity="0.55" />
          <ellipse cx="112" cy="74" rx="28" ry="42" fill="#ea580c" fillOpacity="0.55" />
          <ellipse cx="80" cy="74" rx="34" ry="46" fill="#f97316" fillOpacity="0.65" />
          <path d="M74 28 Q80 10 92 14" stroke="#16a34a" strokeWidth="7" strokeLinecap="round" fill="none" />
          {/* Oči a úsmev */}
          <polygon points="62,62 54,74 70,74" fill="#18181b" fillOpacity="0.75" />
          <polygon points="98,62 90,74 106,74" fill="#18181b" fillOpacity="0.75" />
          <path d="M56 88 Q80 104 104 88" stroke="#18181b" strokeOpacity="0.75" strokeWidth="5" strokeLinecap="round" fill="none" />
        </svg>
        {/* Netopier vpravo hore */}
        <svg className="absolute right-10 top-20 h-28 w-48 text-purple-400/50" viewBox="0 0 180 90" fill="currentColor">
          <path d="M90 36 C65 10 25 14 6 42 C28 40 42 52 50 66 C66 56 78 58 90 72 C102 58 114 56 130 66 C138 52 152 40 174 42 C155 14 115 10 90 36 Z" />
        </svg>
      </div>
    );
  }

  return null;
}

// --- PREDNAHRATÉ OBĽÚBENÉ RECEPTY (13 receptov na testovanie) ---
const INITIAL_RECIPES = [
  {
    id: 'rec-1',
    title: 'Kuracie rezne v cestíčku so zemiakovým pyré',
    category: 'Hlavné jedlá',
    prepTime: 40,
    difficulty: 'Ľahká',
    servings: 4,
    likes: 76,
    isRecipeOfTheWeek: true,
    createdAt: '2026-12-03T08:30:00Z',
    description: 'Šťavnaté kuracie prsia obalené v nadýchanom cestíčku z vajec, múky a strúhaného syra, podávané s maslovým zemiakovým pyré.',
    coverImage: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['kuracie', 'vajcia', 'muka_pecivo', 'syr_tvaroh', 'zemiaky', 'mlieko_maslo'],
    ingredients: {
      main: [
        { id: 'i101', amount: 600, unit: 'g', name: 'kuracie prsia' },
        { id: 'i102', amount: 3, unit: 'ks', name: 'vajcia' },
        { id: 'i103', amount: 120, unit: 'g', name: 'hladká múka' },
        { id: 'i104', amount: 100, unit: 'ml', name: 'mlieko' },
        { id: 'i105', amount: 80, unit: 'g', name: 'strúhaný tvrdý syr' },
        { id: 'i108', amount: 1, unit: 'ČL', name: 'soľ, čierne korenie a olej na vyprážanie' }
      ],
      side: [
        { id: 'i106', amount: 800, unit: 'g', name: 'zemiaky (na pyré)' },
        { id: 'i107', amount: 50, unit: 'g', name: 'maslo' },
        { id: 'i109', amount: 120, unit: 'ml', name: 'horúce mlieko a soľ (do pyré)' }
      ]
    },
    steps: {
      main: [
        {
          id: 's101',
          text: 'Kuracie prsia očistíme, nakrájame na tenšie plátky, jemne naklepeme, osolíme a okoreníme.',
          photos: []
        },
        {
          id: 's102',
          text: 'V miske vyšľaháme vajcia s mliekom, hladkou múkou, štipkou soli a najemno nastrúhaným syrom do hladkého hustejšieho cestíčka.',
          photos: []
        },
        {
          id: 's103',
          text: 'Rezne namáčame v cestíčku a vyprážame v rozpálenom oleji z oboch strán dozlatista.',
          photos: [
            'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's104',
          text: 'Očistené zemiaky nakrájame na rovnomerné kocky, uvaríme v osolenej vode domäkka, scedíme, pridáme maslo, horúce mlieko a vyšľaháme na jemné pyré.',
          photos: []
        }
      ]
    }
  },
  {
    id: 'rec-2',
    title: 'Klasický vyprážaný bravčový rezeň v trojobale',
    category: 'Hlavné jedlá',
    prepTime: 35,
    difficulty: 'Ľahká',
    servings: 4,
    likes: 89,
    isRecipeOfTheWeek: false,
    createdAt: '2026-12-02T14:00:00Z',
    description: 'Nedeľná klasika z bravčového karé alebo krkovičky v chrumkavom trojobale z múky, vajec a strúhanky.',
    coverImage: 'https://images.unsplash.com/photo-1599921841143-819065a55cc6?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['bravcove', 'vajcia', 'muka_pecivo', 'zemiaky'],
    ingredients: {
      main: [
        { id: 'i201', amount: 600, unit: 'g', name: 'bravčové karé alebo krkovička' },
        { id: 'i202', amount: 2, unit: 'ks', name: 'vajcia' },
        { id: 'i203', amount: 100, unit: 'g', name: 'hladká múka' },
        { id: 'i204', amount: 150, unit: 'g', name: 'strúhanka' },
        { id: 'i206', amount: 1, unit: 'ČL', name: 'soľ a bravčová masť alebo olej' }
      ],
      side: [
        { id: 'i205', amount: 800, unit: 'g', name: 'zemiaky (varené alebo pečené)' },
        { id: 'i207', amount: 30, unit: 'g', name: 'maslo a petržlenová vňať na zemiaky' }
      ]
    },
    steps: {
      main: [
        {
          id: 's201',
          text: 'Bravčové mäso nakrájame na plátky, okraje jemne narežeme, aby sa pri vyprážaní nekrútili, naklepeme a osolíme.',
          photos: []
        },
        {
          id: 's202',
          text: 'Rezne postupne obalíme v hladkej múke, rozšľahaných vajciach a strúhanke (strúhanku zľahka pritlačíme) a vyprážame dozlatista.',
          photos: [
            'https://images.unsplash.com/photo-1599921841143-819065a55cc6?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's203',
          text: 'Zemiaky uvaríme v osolenej vode domäkka, zlejeme vodu a premiešame ich s kúskom masla a nasekanou petržlenovou vňaťou.',
          photos: []
        }
      ]
    }
  },
  {
    id: 'rec-3',
    title: 'Poctivý segedínsky guláš s kyslou kapustou a smotanou',
    category: 'Hlavné jedlá',
    prepTime: 75,
    difficulty: 'Stredná',
    servings: 5,
    likes: 84,
    isRecipeOfTheWeek: false,
    createdAt: '2026-12-01T18:00:00Z',
    description: 'Tradičný segedín z bravčového pliecka, kyslej kapusty, sladkej mletej papriky a jemnej smotany, najlepší s parenou knedľou.',
    coverImage: 'https://images.unsplash.com/photo-1534939561126-855b8675edd7?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['bravcove', 'zelenina', 'smotana', 'muka_pecivo'],
    ingredients: {
      main: [
        { id: 'i301', amount: 700, unit: 'g', name: 'bravčové pliecko alebo bôčik' },
        { id: 'i302', amount: 500, unit: 'g', name: 'kyslá kapusta' },
        { id: 'i303', amount: 250, unit: 'ml', name: 'smotana na šľahanie alebo kyslá smotana' },
        { id: 'i304', amount: 2, unit: 'ks', name: 'cibuľa' },
        { id: 'i305', amount: 2, unit: 'PL', name: 'hladká múka (na zahustenie)' },
        { id: 'i306', amount: 2, unit: 'PL', name: 'mletá sladká paprika, rasca a soľ' }
      ],
      side: [
        { id: 'i307', amount: 1, unit: 'ks', name: 'domáca alebo kupovaná parená knedľa' }
      ]
    },
    steps: {
      main: [
        {
          id: 's301',
          text: 'Nadrobno nakrájanú cibuľu orestujeme dozlatista, stiahneme z ohňa, vmiešame mletú papriku a pridáme na kocky nakrájané bravčové mäso.',
          photos: []
        },
        {
          id: 's302',
          text: 'Mäso zatiahneme, osolíme, pridáme rascu, podlejeme vodou a dusíme asi 35 minút. Potom pridáme pokrájanú kyslú kapustu a dusíme domäkka.',
          photos: []
        },
        {
          id: 's303',
          text: 'Nakoniec zahustíme smotanou rozmiešanou s hladkou múkou a necháme prejsť varom.',
          photos: [
            'https://images.unsplash.com/photo-1534939561126-855b8675edd7?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's304',
          text: 'Parnú knedľu prihrejeme nad parou (asi 8–10 minút) a nakrájame na plátky.',
          photos: []
        }
      ]
    }
  },
  {
    id: 'rec-4',
    title: 'Talianske Osso Buco alla Milanese',
    category: 'Hlavné jedlá',
    prepTime: 130,
    difficulty: 'Náročná',
    servings: 4,
    likes: 71,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-30T19:20:00Z',
    description: 'Pomaly dusené teľacie alebo hovädzie lýtko s kosťou v bohatej zeleninovo-paradajkovej omáčke s bielym vínom.',
    coverImage: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['hovadzie', 'zelenina', 'paradajky', 'paradajkovy_zaklad', 'muka_pecivo', 'mlieko_maslo'],
    ingredients: {
      main: [
        { id: 'i401', amount: 4, unit: 'ks', name: 'hovädzie alebo teľacie lýtko s kosťou (Osso Buco)' },
        { id: 'i402', amount: 2, unit: 'ks', name: 'mrkva' },
        { id: 'i403', amount: 2, unit: 'ks', name: 'stonkový zeler' },
        { id: 'i404', amount: 400, unit: 'g', name: 'lúpané krájané paradajky' },
        { id: 'i405', amount: 200, unit: 'ml', name: 'suché biele víno a hovädzí vývar' },
        { id: 'i406', amount: 40, unit: 'g', name: 'maslo a hladká múka na obalenie' }
      ],
      side: [
        { id: 'i407', amount: 250, unit: 'g', name: 'ryža alebo polenta (na podávanie)' }
      ]
    },
    steps: {
      main: [
        {
          id: 's401',
          text: 'Plátky lýtka po obvode narežeme, osolíme, okoreníme, zľahka obalíme v múke a sprudka opečieme na masle a olivovom oleji z oboch strán.',
          photos: []
        },
        {
          id: 's402',
          text: 'Mäso vyberieme, vo výpeku orestujeme nadrobno nakrájanú mrkvu, zeler a cibuľu. Podlejeme vínom, pridáme paradajky, vývar a vrátime mäso.',
          photos: []
        },
        {
          id: 's403',
          text: 'Zakryté dusíme v rúre pri 160 °C približne 2 hodiny, kým sa mäso úplne nerozpadáva od kosti.',
          photos: [
            'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's404',
          text: 'Pred dovarením mäsa pripravíme sypkú ryžu alebo krémovú polentu, na ktorej naservírujeme mäso s hustou omáčkou.',
          photos: []
        }
      ]
    }
  },
  {
    id: 'rec-5',
    title: 'Tradičné domáce Lasagne Bolognese s bešamelom',
    category: 'Hlavné jedlá',
    prepTime: 85,
    difficulty: 'Stredná',
    servings: 6,
    likes: 92,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-29T16:10:00Z',
    description: 'Vrstvené talianske cestoviny s pomaly vareným hovädzím ragú, krémovým maslovým bešamelom, mozzarellou a parmezánom.',
    coverImage: 'https://images.unsplash.com/photo-1709429790175-b02bb1b19207?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['cestoviny', 'hovadzie', 'paradajky', 'paradajkovy_zaklad', 'syr_tvaroh', 'mlieko_maslo', 'muka_pecivo', 'zelenina'],
    ingredients: {
      main: [
        { id: 'i501', amount: 250, unit: 'g', name: 'pláty na lasagne (cestoviny)' },
        { id: 'i502', amount: 600, unit: 'g', name: 'mleté hovädzie mäso' },
        { id: 'i503', amount: 500, unit: 'ml', name: 'paradajková passata' },
        { id: 'i504', amount: 1, unit: 'ks', name: 'mrkva a cibuľa' },
        { id: 'i505', amount: 500, unit: 'ml', name: 'mlieko (na bešamel)' },
        { id: 'i506', amount: 50, unit: 'g', name: 'maslo a hladká múka (na bešamel)' },
        { id: 'i507', amount: 200, unit: 'g', name: 'mozzarella a parmezán' }
      ],
      side: []
    },
    steps: {
      main: [
        {
          id: 's501',
          text: 'Pripravíme ragú: orestujeme cibuľku s mrkvou, pridáme mleté hovädzie mäso, opečieme, zalejeme paradajkovou passatou a dusíme aspoň 35 minút.',
          photos: []
        },
        {
          id: 's502',
          text: 'Pripravíme bešamel: z masla a múky urobíme svetlú zápražku, zalejeme teplým mliekom, osolíme, pridáme muškátový oriešok a uvaríme hladkú omáčku.',
          photos: []
        },
        {
          id: 's503',
          text: 'Do zapekacej misy vrstvíme ragú, pláty lasagní, bešamel a syr. Pečieme pri 180 °C asi 35–40 minút dozlatista.',
          photos: [
            'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: []
    }
  },
  {
    id: 'rec-6',
    title: 'Pravé špagety Carbonara so žĺtkami a parmezánom',
    category: 'Rýchlovky',
    prepTime: 20,
    difficulty: 'Stredná',
    servings: 2,
    likes: 79,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-28T17:45:00Z',
    description: 'Talianska klasika bez jedinej kvapky smotany. Dokonalú krémovosť vytvoria čerstvé žĺtky, parmezán, chrumkavá slaninka a voda z cestovín.',
    coverImage: 'https://images.unsplash.com/photo-1764586119076-61711e8ed25a?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['cestoviny', 'bravcove', 'vajcia', 'syr_tvaroh'],
    ingredients: {
      main: [
        { id: 'i601', amount: 250, unit: 'g', name: 'špagety' },
        { id: 'i602', amount: 120, unit: 'g', name: 'údená slaninka alebo guanciale' },
        { id: 'i603', amount: 3, unit: 'ks', name: 'vajcia (žĺtky)' },
        { id: 'i604', amount: 70, unit: 'g', name: 'parmezán alebo Pecorino' },
        { id: 'i605', amount: 1, unit: 'ČL', name: 'čerstvo mleté čierne korenie a soľ' }
      ],
      side: []
    },
    steps: {
      main: [
        {
          id: 's601',
          text: 'Špagety uvaríme v osolenej vode al dente. Medzitým na panvici opečieme kocky slaninky dochrumkava.',
          photos: []
        },
        {
          id: 's602',
          text: 'V miske rozšľaháme žĺtky s nastrúhaným syrom a čiernym korením. Horúce špagety presunieme na panvicu mimo ohňa, vmiešame žĺtkovú zmes a trošku vody z cestovín.',
          photos: [
            'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: []
    }
  },
  {
    id: 'rec-7',
    title: 'Hovädzí Stroganoff so šampiňónmi a smotanou',
    category: 'Hlavné jedlá',
    prepTime: 35,
    difficulty: 'Stredná',
    servings: 4,
    likes: 74,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-27T13:15:00Z',
    description: 'Rýchle rezančeky z hovädzej sviečkovice alebo roštenky v jemnej smotanovo-horčicovej omáčke so šampiňónmi a kyslými uhorkami.',
    coverImage: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['hovadzie', 'huby', 'smotana', 'ryza', 'mlieko_maslo'],
    ingredients: {
      main: [
        { id: 'i701', amount: 500, unit: 'g', name: 'hovädzia sviečkovica alebo roštenka' },
        { id: 'i702', amount: 200, unit: 'g', name: 'čerstvé šampiňóny' },
        { id: 'i703', amount: 200, unit: 'ml', name: 'smotana na šľahanie' },
        { id: 'i704', amount: 3, unit: 'ks', name: 'kyslé uhorky' },
        { id: 'i706', amount: 30, unit: 'g', name: 'maslo, dijonská horčica a cibuľa' }
      ],
      side: [
        { id: 'i705', amount: 300, unit: 'g', name: 'ryža' },
        { id: 'i707', amount: 1, unit: 'ČL', name: 'soľ a kúsok masla do ryže' }
      ]
    },
    steps: {
      main: [
        {
          id: 's701',
          text: 'Hovädzie mäso nakrájame na tenké rezančeky, osolíme, okoreníme a sprudka opečieme na rozohriatom masle s olejom (asi 3 minúty). Odložíme bokom.',
          photos: []
        },
        {
          id: 's702',
          text: 'Vo výpeku orestujeme cibuľku, plátky šampiňónov a nakrájané kyslé uhorky. Pridáme lyžičku horčice, zalejeme smotanou a vrátime mäso.',
          photos: [
            'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's703',
          text: 'Ryžu prepláchneme, orestujeme na troche masla, zalejeme vodou v pomere 1 : 1,5, osolíme a uvaríme pod pokrievkou domäkka.',
          photos: []
        }
      ]
    }
  },
  {
    id: 'rec-8',
    title: 'Jemné domáce palacinky s džemom a tvarohom',
    category: 'Dezerty',
    prepTime: 25,
    difficulty: 'Ľahká',
    servings: 4,
    likes: 88,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-26T09:00:00Z',
    description: 'Tenké, vláčne palacinky, ktoré sa netrhajú – naplnené sladkým tvarohom, domácim marhuľovým džemom alebo nutellou.',
    coverImage: 'https://images.unsplash.com/photo-1771250248306-3da13dac0a50?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['muka_pecivo', 'vajcia', 'mlieko_maslo', 'syr_tvaroh'],
    ingredients: {
      main: [
        { id: 'i801', amount: 250, unit: 'g', name: 'hladká múka' },
        { id: 'i802', amount: 500, unit: 'ml', name: 'mlieko' },
        { id: 'i803', amount: 2, unit: 'ks', name: 'vajcia' },
        { id: 'i805', amount: 2, unit: 'PL', name: 'rozpustené maslo a štipka soli' }
      ],
      side: [
        { id: 'i804', amount: 250, unit: 'g', name: 'jemný tvaroh (na plnku)' },
        { id: 'i806', amount: 4, unit: 'PL', name: 'obľúbený džem, cukor alebo čokoládová nátierka' }
      ]
    },
    steps: {
      main: [
        {
          id: 's801',
          text: 'V miske metličkou vymiešame mlieko, vajcia, hladkú múku, štipku soli a rozpustené maslo na hladké tekuté cesto.',
          photos: []
        },
        {
          id: 's802',
          text: 'Na rozohriatej panvici opekáme tenké palacinky z oboch strán dozlatista.',
          photos: [
            'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's803',
          text: 'Tvaroh vymiešame s vanilkovým a práškovým cukrom; hotové palacinky naplníme tvarohom alebo džemom a zvinieme.',
          photos: []
        }
      ]
    }
  },
  {
    id: 'rec-9',
    title: 'Vláčny dvojfarebný pudingový koláč so smotanou',
    category: 'Dezerty',
    prepTime: 50,
    difficulty: 'Ľahká',
    servings: 8,
    likes: 81,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-25T15:30:00Z',
    description: 'Obľúbený hrnčekový koláč s vanilkovým pudingom zapečeným priamo v kakaovom ceste a sviežou kyslou smotanou navrchu.',
    coverImage: 'https://images.unsplash.com/photo-1603983712146-c6e594563c70?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['muka_pecivo', 'vajcia', 'mlieko_maslo', 'smotana'],
    ingredients: {
      main: [
        { id: 'i901', amount: 300, unit: 'g', name: 'polohrubá múka' },
        { id: 'i902', amount: 4, unit: 'ks', name: 'vajcia' },
        { id: 'i903', amount: 750, unit: 'ml', name: 'mlieko (250 ml do cesta + 500 ml na puding)' },
        { id: 'i904', amount: 2, unit: 'ks', name: 'vanilkový puding (prášok)' },
        { id: 'i905', amount: 400, unit: 'g', name: 'kyslá smotana (na polevu)' },
        { id: 'i906', amount: 200, unit: 'g', name: 'cukor, kakao a kypriaci prášok' }
      ],
      side: []
    },
    steps: {
      main: [
        {
          id: 's901',
          text: 'Z mlieka, cukru a pudingových práškov uvaríme hustý vanilkový puding. Medzitým vyšľaháme vajcia s cukrom, mliekom, olejom, múkou a kakaom.',
          photos: []
        },
        {
          id: 's902',
          text: 'Kakaové cesto vylejeme na plech, lyžicou doň navrstvíme horúci puding a pečieme pri 180 °C asi 30 minút. Na ešte teplý koláč natrieme osladenú kyslú smotanu.',
          photos: [
            'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: []
    }
  },
  {
    id: 'rec-10',
    title: 'Silný domáci zeleninový vývar s rezancami',
    category: 'Polievky',
    prepTime: 60,
    difficulty: 'Ľahká',
    servings: 4,
    likes: 65,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-24T11:00:00Z',
    description: 'Číry, zlatistý vývar z koreňovej zeleniny, póru, cibule v šupke a byliniek, podávaný s domácimi rezancami.',
    coverImage: 'https://images.unsplash.com/photo-1470324161839-ce2bb6fa6bc3?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['zelenina', 'cestoviny', 'mlieko_maslo'],
    ingredients: {
      main: [
        { id: 'i1001', amount: 3, unit: 'ks', name: 'mrkva' },
        { id: 'i1002', amount: 2, unit: 'ks', name: 'petržlen' },
        { id: 'i1003', amount: 150, unit: 'g', name: 'zeler a pór' },
        { id: 'i1005', amount: 20, unit: 'g', name: 'maslo (na orestovanie zeleniny)' },
        { id: 'i1006', amount: 1, unit: 'ČL', name: 'soľ, celé čierne korenie a petržlenová vňať' }
      ],
      side: [
        { id: 'i1004', amount: 100, unit: 'g', name: 'polievkové rezance (cestoviny)' }
      ]
    },
    steps: {
      main: [
        {
          id: 's1001',
          text: 'Očistenú mrkvu, petržlen, zeler a pór krátko orestujeme na kúsku masla, aby vývar získal krásnu zlatistú farbu a plnú chuť.',
          photos: []
        },
        {
          id: 's1002',
          text: 'Zalejeme studenou vodou, pridáme cibuľu v šupke, celé korenie, osolíme a pomaly varíme 45 minút.',
          photos: [
            'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's1003',
          text: 'Polievkové rezance uvaríme bokom v osolenej vode, scedíme a vkladáme priamo do taniera pred naliatím horúceho vývaru.',
          photos: []
        }
      ]
    }
  },
  {
    id: 'rec-11',
    title: 'Zamatová mrkvová krémová polievka so zázvorom a smotanou',
    category: 'Polievky',
    prepTime: 30,
    difficulty: 'Ľahká',
    servings: 4,
    likes: 69,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-23T12:20:00Z',
    description: 'Sladkastá, krémová mrkvová polievka zjemnená smotanou a kvapkou citróna, doplnená o chrumkavé pečivo.',
    coverImage: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['zelenina', 'zemiaky', 'smotana', 'mlieko_maslo', 'muka_pecivo'],
    ingredients: {
      main: [
        { id: 'i1101', amount: 600, unit: 'g', name: 'mrkva' },
        { id: 'i1102', amount: 2, unit: 'ks', name: 'menšie zemiaky (na prirodzené zahustenie)' },
        { id: 'i1103', amount: 150, unit: 'ml', name: 'smotana na šľahanie' },
        { id: 'i1104', amount: 30, unit: 'g', name: 'maslo' },
        { id: 'i1105', amount: 1, unit: 'ks', name: 'cibuľa, kúsok zázvoru a soľ' }
      ],
      side: [
        { id: 'i1106', amount: 4, unit: 'ks', name: 'plátky čerstvého chleba alebo bagety' }
      ]
    },
    steps: {
      main: [
        {
          id: 's1101',
          text: 'Na masle speníme cibuľku, pridáme na kolieska nakrájanú mrkvu, zemiaky a nastrúhaný zázvor. Chvíľu orestujeme.',
          photos: []
        },
        {
          id: 's1102',
          text: 'Zalejeme vývarom alebo vodou, osolíme a varíme 20 minút domäkka. Rozmixujeme dohladka, zjemníme smotanou a dochutíme.',
          photos: [
            'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's1103',
          text: 'Chlieb alebo bagetu nakrájame na krajce a podávame čerstvé alebo nasucho opečené v hriankovači.',
          photos: []
        }
      ]
    }
  },
  {
    id: 'rec-12',
    title: 'Poctivá slovenská cesnaková polievka so syrom a krutónmi',
    category: 'Polievky',
    prepTime: 25,
    difficulty: 'Ľahká',
    servings: 4,
    likes: 85,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-22T18:00:00Z',
    description: 'Rýchla, voňavá cesnačka so zemiakmi, majoránkou, strúhaným syrom a na masle opečenými chlebovými krutónmi.',
    coverImage: 'https://images.unsplash.com/photo-1603105037880-880cd4edfb0d?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['zemiaky', 'syr_tvaroh', 'muka_pecivo', 'mlieko_maslo'],
    ingredients: {
      main: [
        { id: 'i1201', amount: 6, unit: 'strúčiky', name: 'cesnak' },
        { id: 'i1202', amount: 400, unit: 'g', name: 'zemiaky' },
        { id: 'i1203', amount: 100, unit: 'g', name: 'tvrdý syr (eidam alebo čedar)' },
        { id: 'i1205', amount: 20, unit: 'g', name: 'maslo' },
        { id: 'i1206', amount: 1, unit: 'ČL', name: 'majoránka, rasca a soľ' }
      ],
      side: [
        { id: 'i1204', amount: 3, unit: 'ks', name: 'krajce chleba (na krutóny)' },
        { id: 'i1207', amount: 15, unit: 'g', name: 'maslo na opraženie krutónov' }
      ]
    },
    steps: {
      main: [
        {
          id: 's1201',
          text: 'Na masle krátko orestujeme na kocky nakrájané zemiaky s rascou a polovicou pretlačeného cesnaku. Zalejeme vývarom alebo vodou a varíme 15 minút.',
          photos: []
        },
        {
          id: 's1202',
          text: 'Na záver pridáme zvyšný čerstvý cesnak a majoránku. Podávame v tanieri so strúhaným syrom.',
          photos: [
            'https://images.unsplash.com/photo-1603105037880-880cd4edfb0d?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's1203',
          text: 'Chlieb nakrájame na malé kocky a na panvici s roztopeným maslom ich opražíme dozlatista a dochrumkava.',
          photos: []
        }
      ]
    }
  },
  {
    id: 'rec-13',
    title: 'Tradičná karfiolová mlieková polievka s maslovými haluškami',
    category: 'Polievky',
    prepTime: 30,
    difficulty: 'Ľahká',
    servings: 4,
    likes: 64,
    isRecipeOfTheWeek: false,
    createdAt: '2026-11-21T12:00:00Z',
    description: 'Jemná domáca karfiolová polievka na masle zjemnená mliekom a smotanou, s nadýchanými krupicovými haluškami.',
    coverImage: 'https://images.unsplash.com/photo-1511910849309-0dffb8785146?auto=format&fit=crop&w=1200&q=80',
    filterTags: ['zelenina', 'mlieko_maslo', 'smotana', 'vajcia', 'muka_pecivo'],
    ingredients: {
      main: [
        { id: 'i1301', amount: 1, unit: 'ks', name: 'menší karfiol' },
        { id: 'i1302', amount: 400, unit: 'ml', name: 'mlieko' },
        { id: 'i1303', amount: 100, unit: 'ml', name: 'smotana na varenie' },
        { id: 'i1304', amount: 40, unit: 'g', name: 'maslo' }
      ],
      side: [
        { id: 'i1305', amount: 1, unit: 'ks', name: 'vajce (na halušky)' },
        { id: 'i1306', amount: 4, unit: 'PL', name: 'detská krupica alebo polohrubá múka' }
      ]
    },
    steps: {
      main: [
        {
          id: 's1301',
          text: 'Karfiol rozoberieme na malé ružičky, krátko orestujeme na masle, posypeme lyžicou hladkej múky, zalejeme vodou a varíme 10 minút.',
          photos: []
        },
        {
          id: 's1302',
          text: 'Prilejeme mlieko a smotanu a necháme jemne prebublávať.',
          photos: [
            'https://images.unsplash.com/photo-1511910849309-0dffb8785146?auto=format&fit=crop&w=800&q=80'
          ]
        }
      ],
      side: [
        {
          id: 's1303',
          text: 'V miske rozšľaháme vajíčko so štipkou soli a vmiešame krupicu (alebo múku). Lyžičkou zavaríme malé halušky do polievky a varíme ešte 5 minút.',
          photos: []
        }
      ]
    }
  }
];

const CATEGORIES = ['Všetky', 'Raňajky', 'Polievky', 'Hlavné jedlá', 'Dezerty', 'Rýchlovky'];
const DIFFICULTIES = ['Ľahká', 'Stredná', 'Náročná'];
const UNITS = ['g', 'kg', 'ml', 'l', 'ks', 'PL', 'ČL', 'strúčiky', 'štipka'];

function DifficultyIcons({ difficulty }) {
  const level = DIFFICULTIES.indexOf(difficulty) + 1;
  if (level === 0) {
    return <span>Náročnosť: {difficulty || 'neznáma'}</span>;
  }

  const label = `Náročnosť: ${difficulty}`;
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label} title={label}>
      {DIFFICULTIES.map((value, index) => (
        <ChefHat
          key={value}
          aria-hidden="true"
          className={`h-4 w-4 ${index < level ? 'text-amber-700' : 'text-slate-400'}`}
          strokeWidth={2.5}
        />
      ))}
    </span>
  );
}

const SAMPLE_IMAGES = [
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=1000&q=80'
];

function mapDbRowToRecipe(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category || 'Hlavné jedlá',
    prepTime: row.prep_time ?? 30,
    difficulty: row.difficulty || 'Ľahká',
    servings: row.servings ?? 4,
    likes: row.likes ?? 0,
    isRecipeOfTheWeek: Boolean(row.is_recipe_of_the_week),
    createdAt: row.created_at || new Date().toISOString(),
    description: row.description || '',
    coverImage: row.cover_image || '',
    filterTags: Array.isArray(row.filter_tags) ? row.filter_tags : [],
    ingredients: row.ingredients || { main: [], side: [] },
    steps: row.steps || { main: [], side: [] }
  };
}

function mapRecipeToDbRow(recipe) {
  return {
    id: recipe.id,
    title: recipe.title,
    category: recipe.category,
    prep_time: Number(recipe.prepTime) || 30,
    difficulty: recipe.difficulty,
    servings: Number(recipe.servings) || 4,
    likes: Number(recipe.likes) || 0,
    is_recipe_of_the_week: Boolean(recipe.isRecipeOfTheWeek),
    created_at: recipe.createdAt || new Date().toISOString(),
    description: recipe.description || '',
    cover_image: recipe.coverImage || '',
    filter_tags: recipe.filterTags || [],
    ingredients: recipe.ingredients || { main: [], side: [] },
    steps: recipe.steps || { main: [], side: [] }
  };
}

const STORAGE_KEY = 'moja_kucharka_recipes_v1';
const LIKED_KEY = 'moja_kucharka_liked_v1';
const IMAGE_BUCKET = 'recipe-images';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function StepPhotoPreview({ file, url, label, onRemove }) {
  const [fileUrl, setFileUrl] = useState('');
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setFileUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <div className="relative h-24 w-32 overflow-hidden rounded-lg bg-slate-200">
      {loadError ? (
        <span className="flex h-full items-center px-2 text-xs text-slate-600">Náhľad sa nepodarilo načítať.</span>
      ) : (
        <img src={file ? fileUrl || undefined : url} alt={label} onError={() => setLoadError(true)} className="h-full w-full object-cover" />
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Odstrániť ${label}`}
        className="absolute right-1 top-1 rounded-full bg-white p-1 text-slate-700 shadow hover:text-rose-700"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function StepPhotoEditor({ step, target, index, onAddFiles, onRemovePhoto, onRemoveFile, onFileError }) {
  const stepLabel = target === 'main' ? `kroku ${index + 1}` : `kroku prílohy ${index + 1}`;

  return (
    <div className="space-y-2 pl-8">
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-within:ring-2 focus-within:ring-amber-500">
        <Camera className="h-4 w-4" />
        <span>Pridať fotografie</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          aria-label={`Pridať fotografie ku ${stepLabel}`}
          className="sr-only"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = '';
            if (!files.length) return;
            if (files.some((file) => !IMAGE_TYPES.includes(file.type) || file.size === 0 || file.size > MAX_IMAGE_SIZE)) {
              onFileError('Vyberte iba obrázky JPG, PNG alebo WebP, každý najviac 5 MB.');
              return;
            }
            onFileError('');
            onAddFiles(files);
          }}
        />
      </label>
      <p className="text-xs text-slate-500">JPG, PNG alebo WebP do 5 MB. Fotografie sa nahrajú pri uložení receptu.</p>
      {step.fileError && (
        <div className="text-xs font-medium text-rose-700">
          <p role="alert">{step.fileError}</p>
          <button type="button" onClick={() => onFileError('')} className="mt-1 underline">
            Zrušiť neplatný výber
          </button>
        </div>
      )}
      {((step.photos || []).length > 0 || (step.pendingFiles || []).length > 0) && (
        <div className="flex flex-wrap gap-2">
          {(step.photos || []).map((url, photoIndex) => (
            <StepPhotoPreview
              key={`${url}-${photoIndex}`}
              url={url}
              label={`fotografiu ${photoIndex + 1} ${stepLabel}`}
              onRemove={() => onRemovePhoto(photoIndex)}
            />
          ))}
          {(step.pendingFiles || []).map(({ id, file }) => (
            <StepPhotoPreview
              key={id}
              file={file}
              label={`fotografiu ${file.name} ${stepLabel}`}
              onRemove={() => onRemoveFile(id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [recipes, setRecipes] = useState([]);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(true);
  const [dbStatus, setDbStatus] = useState('local');
  const [dbErrorMsg, setDbErrorMsg] = useState('');
  const [isSyncingDb, setIsSyncingDb] = useState(false);

  const [likedIds, setLikedIds] = useState(() => {
    try {
      const saved = localStorage.getItem(LIKED_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeTab, setActiveTab] = useState(
    () => window.history.state?.recipeAppNavigation?.tab || 'recipes'
  );
  const [selectedCategory, setSelectedCategory] = useState('Všetky');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSmartTags, setSelectedSmartTags] = useState([]);
  const [smartMatchMode, setSmartMatchMode] = useState('any');
  const [isSmartFilterOpen, setIsSmartFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState('newest');

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminUser, setAdminUser] = useState(null);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');
  const [isAdminLoginBusy, setIsAdminLoginBusy] = useState(false);

  const [selectedRecipeId, setSelectedRecipeId] = useState(
    () => window.history.state?.recipeAppNavigation?.recipeId ?? null
  );
  const [detailServings, setDetailServings] = useState(
    () => window.history.state?.recipeAppNavigation?.servings || 4
  );
  const [checkedIngredients, setCheckedIngredients] = useState({});

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRecipeId, setEditingRecipeId] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('Hlavné jedlá');
  const [formPrepTime, setFormPrepTime] = useState(30);
  const [formDifficulty, setFormDifficulty] = useState('Ľahká');
  const [formServings, setFormServings] = useState(4);
  const [formDescription, setFormDescription] = useState('');
  const [formCoverImage, setFormCoverImage] = useState('');
  const [formCoverFile, setFormCoverFile] = useState(null);
  const [formCoverFileError, setFormCoverFileError] = useState('');
  const [formCoverFilePreview, setFormCoverFilePreview] = useState('');
  const [coverPreviewError, setCoverPreviewError] = useState(false);
  const [isSavingRecipe, setIsSavingRecipe] = useState(false);
  const [formIsWeekly, setFormIsWeekly] = useState(false);
  const [formFilterTags, setFormFilterTags] = useState([]);

  const [formMainIngredients, setFormMainIngredients] = useState([
    { id: 'ing-1', amount: 500, unit: 'g', name: '' }
  ]);
  const [formSideIngredients, setFormSideIngredients] = useState([]);
  const [formMainSteps, setFormMainSteps] = useState([
    { id: 'step-1', text: '', photos: [] }
  ]);
  const [formSideSteps, setFormSideSteps] = useState([]);
  const [formError, setFormError] = useState('');

  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  // Automatický výpočet sezónnej témy podľa aktuálneho dátumu
  const activeSeasonId = useMemo(() => detectSeasonTheme(new Date()), []);
  const activeSeason = SEASON_THEMES[activeSeasonId] || SEASON_THEMES.winter;

  useEffect(() => {
    setCoverPreviewError(false);
    if (!editorOpen || !formCoverFile) {
      setFormCoverFilePreview('');
      return;
    }
    const preview = URL.createObjectURL(formCoverFile);
    setFormCoverFilePreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [editorOpen, formCoverFile]);

  useEffect(() => {
    setCoverPreviewError(false);
  }, [formCoverImage]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setAdminUser(session?.user || null);
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        console.error('Chyba pri načítaní prihlásenia:', error);
        setAdminLoginError('Nepodarilo sa overiť prihlásenie.');
      } else {
        setAdminUser(data.session?.user || null);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setIsAdmin(false);
    if (!adminUser || !supabase) return;
    supabase.from('recipe_admins').select('user_id').eq('user_id', adminUser.id).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error('Chyba pri overení správcu:', error);
          setAdminLoginError('Nepodarilo sa overiť oprávnenie správcu.');
        } else {
          setIsAdmin(Boolean(data));
        }
      });
    return () => { active = false; };
  }, [adminUser]);

  useEffect(() => {
    if (!window.history.state?.recipeAppNavigation) {
      window.history.replaceState(
        { ...window.history.state, recipeAppNavigation: { tab: 'recipes', recipeId: null, servings: 4 } },
        ''
      );
    }

    const handlePopState = (event) => {
      const navigation = event.state?.recipeAppNavigation || { tab: 'recipes', recipeId: null, servings: 4 };
      setActiveTab(navigation.tab);
      setSelectedRecipeId(navigation.recipeId);
      setDetailServings(navigation.servings || 4);
      setCheckedIngredients({});
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (tab, recipe = null, replace = false) => {
    const navigation = { tab, recipeId: recipe?.id ?? null, servings: recipe?.servings || 4 };
    const current = window.history.state?.recipeAppNavigation;
    const historyState = { ...window.history.state, recipeAppNavigation: navigation };
    if (replace || (current?.tab === tab && current?.recipeId === navigation.recipeId)) {
      window.history.replaceState(historyState, '');
    } else {
      window.history.pushState(historyState, '');
    }
    setActiveTab(tab);
    setSelectedRecipeId(navigation.recipeId);
  };

  useEffect(() => {
    let isMounted = true;

    async function loadRecipes() {
      setIsLoadingRecipes(true);
      setDbErrorMsg('');

      let localFallback = INITIAL_RECIPES;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            localFallback = parsed;
          }
        }
      } catch {
        // ignore storage errors
      }

      if (isSupabaseConfigured && supabase) {
        try {
          const { data, error } = await supabase
            .from('recipes')
            .select('*')
            .order('created_at', { ascending: false });

          if (error) throw error;

          if (!isMounted) return;

          if (data && data.length > 0) {
            const mapped = data.map(mapDbRowToRecipe);
            setRecipes(mapped);
            setDbStatus('connected');
            setDbErrorMsg('');
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
            } catch {
              // ignore
            }
          } else {
            setRecipes(INITIAL_RECIPES);
            setDbStatus('connected');
            setDbErrorMsg('');
          }
        } catch (err) {
          console.warn('Supabase load error, fallback to localStorage:', err);
          if (!isMounted) return;
          setRecipes(localFallback);
          setDbStatus('error');
          setDbErrorMsg(err?.message || 'Nepodarilo sa pripojiť na Supabase');
        }
      } else {
        if (!isMounted) return;
        setRecipes(localFallback);
        setDbStatus('local');
        setDbErrorMsg('');
      }

      if (isMounted) {
        setIsLoadingRecipes(false);
      }
    }

    loadRecipes();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
    } catch {
      // ignore storage quota errors
    }
  }, [recipes]);

  useEffect(() => {
    try {
      localStorage.setItem(LIKED_KEY, JSON.stringify(likedIds));
    } catch {
      // ignore
    }
  }, [likedIds]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(''), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handlePushLocalToSupabase = async () => {
    if (!isSupabaseConfigured || !supabase) {
      showToast('Supabase nie je nakonfigurovaný.');
      return;
    }
    if (recipes.length === 0) {
      showToast('Nie sú žiadne recepty na preklopenie.');
      return;
    }
    if (!window.confirm('Naozaj chcete preklopiť aktuálne recepty do databázy Supabase? Existujúce recepty s rovnakým ID sa prepíšu.')) return;

    setIsSyncingDb(true);
    try {
      const payload = recipes.map(mapRecipeToDbRow);
      const { error } = await supabase
        .from('recipes')
        .upsert(payload, { onConflict: 'id' });

      if (error) throw error;

      setDbStatus('connected');
      setDbErrorMsg('');
      showToast(`Preklopených ${payload.length} receptov do Supabase databázy.`);
    } catch (err) {
      console.error('Push to Supabase failed:', err);
      setDbStatus('error');
      setDbErrorMsg(err?.message || 'Chyba pri preklápaní do databázy');
      showToast('Nepodarilo sa preklopiť recepty do DB.');
    } finally {
      setIsSyncingDb(false);
    }
  };

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) || null,
    [recipes, selectedRecipeId]
  );

  const recipeOfTheWeek = useMemo(() => {
    const explicit = recipes.find((r) => r.isRecipeOfTheWeek);
    if (explicit) return explicit;
    if (recipes.length === 0) return null;
    return [...recipes].sort((a, b) => (b.likes || 0) - (a.likes || 0))[0];
  }, [recipes]);

  const toggleSmartTag = (tagId) => {
    setSelectedSmartTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const filteredRecipes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = recipes.filter((recipe) => {
      const matchesCategory =
        selectedCategory === 'Všetky' || recipe.category === selectedCategory;

      const allIngs = getAllIngredients(recipe);
      const matchesSearch =
        !query ||
        recipe.title.toLowerCase().includes(query) ||
        (recipe.description && recipe.description.toLowerCase().includes(query)) ||
        (recipe.category && recipe.category.toLowerCase().includes(query)) ||
        allIngs.some((ing) => ing.name && ing.name.toLowerCase().includes(query));

      const effectiveTags =
        recipe.filterTags && recipe.filterTags.length > 0
          ? recipe.filterTags
          : detectSmartTagsFromIngredients(allIngs);

      const matchesSmart =
        selectedSmartTags.length === 0 ||
        (smartMatchMode === 'all'
          ? selectedSmartTags.every((tagId) => effectiveTags.includes(tagId))
          : selectedSmartTags.some((tagId) => effectiveTags.includes(tagId)));

      return matchesCategory && matchesSearch && matchesSmart;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'likes') return (b.likes || 0) - (a.likes || 0);
      if (sortBy === 'prepTime') return (a.prepTime || 0) - (b.prepTime || 0);
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }, [recipes, selectedCategory, searchQuery, selectedSmartTags, smartMatchMode, sortBy]);

  const openRecipeDetail = (recipe) => {
    navigateTo('recipes', recipe);
    setDetailServings(recipe.servings || 4);
    setCheckedIngredients({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleLike = async (e, recipeId) => {
    e.stopPropagation();
    const alreadyLiked = likedIds.includes(recipeId);
    const delta = alreadyLiked ? -1 : 1;

    const currentRecipe = recipes.find((r) => r.id === recipeId);
    const nextLikes = Math.max(0, (currentRecipe?.likes || 0) + delta);

    setLikedIds((prev) =>
      alreadyLiked ? prev.filter((id) => id !== recipeId) : [...prev, recipeId]
    );

    setRecipes((prev) =>
      prev.map((r) => (r.id === recipeId ? { ...r, likes: nextLikes } : r))
    );

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.rpc('change_recipe_likes', {
          recipe_id: recipeId,
          change_by: delta
        });
        if (error) throw error;
        setRecipes((prev) =>
          prev.map((r) => (r.id === recipeId ? { ...r, likes: data } : r))
        );
      } catch (err) {
        console.warn('Nepodarilo sa uložiť like do Supabase:', err);
        setLikedIds((prev) =>
          alreadyLiked ? [...prev.filter((id) => id !== recipeId), recipeId] : prev.filter((id) => id !== recipeId)
        );
        setRecipes((prev) =>
          prev.map((r) => (r.id === recipeId ? { ...r, likes: currentRecipe?.likes || 0 } : r))
        );
        showToast('Hodnotenie sa nepodarilo uložiť.');
      }
    }
  };

  const handleAdminAuthSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) {
      setAdminLoginError('Supabase nie je nakonfigurovaný.');
      return;
    }
    setIsAdminLoginBusy(true);
    setAdminLoginError('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: adminEmailInput.trim(),
        password: adminPasswordInput
      });
      if (error) throw error;
      const { data: admin, error: adminError } = await supabase
        .from('recipe_admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
      if (adminError || !admin) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) console.error('Odhlásenie zlyhalo:', signOutError);
        if (adminError) throw adminError;
        throw new Error('Tento účet nemá oprávnenie správcu.');
      }
      setShowAdminLogin(false);
      setAdminPasswordInput('');
      showToast('Admin režim aktivovaný.');
    } catch (err) {
      console.error('Admin prihlásenie zlyhalo:', err);
      setAdminLoginError(err.message || 'Prihlásenie sa nepodarilo.');
    } finally {
      setIsAdminLoginBusy(false);
    }
  };

  const handleAdminSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Odhlásenie zlyhalo:', error);
      showToast('Odhlásenie sa nepodarilo.');
      return;
    }
    setEditorOpen(false);
    showToast('Admin režim bol vypnutý.');
  };

  const openNewRecipeEditor = () => {
    if (!isAdmin) {
      setShowAdminLogin(true);
      return;
    }
    setEditingRecipeId(null);
    setFormTitle('');
    setFormCategory('Hlavné jedlá');
    setFormPrepTime(30);
    setFormDifficulty('Ľahká');
    setFormServings(4);
    setFormDescription('');
    setFormCoverImage('');
    setFormCoverFile(null);
    setFormCoverFileError('');
    setFormIsWeekly(false);
    setFormFilterTags([]);
    setFormMainIngredients([{ id: `ing-${Date.now()}`, amount: 500, unit: 'g', name: '' }]);
    setFormSideIngredients([]);
    setFormMainSteps([{ id: `step-${Date.now()}`, text: '', photos: [] }]);
    setFormSideSteps([]);
    setFormError('');
    setEditorOpen(true);
  };

  const openEditRecipeEditor = (recipe) => {
    if (!isAdmin) {
      setShowAdminLogin(true);
      return;
    }
    const allIngs = getAllIngredients(recipe);
    const mainIngs = Array.isArray(recipe.ingredients)
      ? recipe.ingredients
      : recipe.ingredients?.main || [];
    const sideIngs = Array.isArray(recipe.ingredients)
      ? []
      : recipe.ingredients?.side || [];

    const mainSteps = Array.isArray(recipe.steps)
      ? recipe.steps
      : recipe.steps?.main || [];
    const sideSteps = Array.isArray(recipe.steps)
      ? []
      : recipe.steps?.side || [];

    setEditingRecipeId(recipe.id);
    setFormTitle(recipe.title || '');
    setFormCategory(recipe.category || 'Hlavné jedlá');
    setFormPrepTime(recipe.prepTime || 30);
    setFormDifficulty(recipe.difficulty || 'Ľahká');
    setFormServings(recipe.servings || 4);
    setFormDescription(recipe.description || '');
    setFormCoverImage(recipe.coverImage || '');
    setFormCoverFile(null);
    setFormCoverFileError('');
    setFormIsWeekly(Boolean(recipe.isRecipeOfTheWeek));
    setFormFilterTags(
      recipe.filterTags && recipe.filterTags.length > 0
        ? recipe.filterTags
        : detectSmartTagsFromIngredients(allIngs)
    );
    setFormMainIngredients(
      mainIngs.length > 0
        ? mainIngs.map((i, idx) => ({ ...i, id: i.id || `m-ing-${idx}` }))
        : [{ id: 'm-ing-0', amount: 200, unit: 'g', name: '' }]
    );
    setFormSideIngredients(
      sideIngs.map((i, idx) => ({ ...i, id: i.id || `s-ing-${idx}` }))
    );
    setFormMainSteps(
      mainSteps.length > 0
        ? mainSteps.map((s, idx) => ({ ...s, id: s.id || `m-step-${idx}`, photos: s.photos || [] }))
        : [{ id: 'm-step-0', text: '', photos: [] }]
    );
    setFormSideSteps(
      sideSteps.map((s, idx) => ({ ...s, id: s.id || `s-step-${idx}`, photos: s.photos || [] }))
    );
    setFormError('');
    setEditorOpen(true);
  };

  const handleAutoDetectFormTags = () => {
    const detected = detectSmartTagsFromIngredients([
      ...formMainIngredients,
      ...formSideIngredients
    ]);
    setFormFilterTags(detected);
    showToast(
      detected.length > 0
        ? `Rozpoznaných ${detected.length} hlavných surovín.`
        : 'Nenašli sa žiadne známe hlavné suroviny.'
    );
  };

  const toggleFormFilterTag = (tagId) => {
    setFormFilterTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSaveRecipe = async (e) => {
    e.preventDefault();
    if (!isAdmin || !supabase || isSavingRecipe) return;
    if (!formTitle.trim()) {
      setFormError('Prosím, zadajte názov receptu.');
      return;
    }
    if (formCoverFileError) {
      setFormError(formCoverFileError);
      return;
    }
    if ([...formMainSteps, ...formSideSteps].some((step) => step.fileError)) {
      setFormError('Opravte alebo zrušte neplatný výber fotografie pri kroku.');
      return;
    }
    if ([...formMainSteps, ...formSideSteps].some((step) =>
      !step.text?.trim() && ((step.photos || []).length || (step.pendingFiles || []).length)
    )) {
      setFormError('Ku kroku s fotografiou doplňte aj popis postupu.');
      return;
    }

    const cleanedMainIngs = formMainIngredients
      .filter((i) => i.name && i.name.trim() !== '')
      .map((i, idx) => ({
        id: i.id || `ing-m-${idx}-${Date.now()}`,
        amount: Number(i.amount) || 0,
        unit: i.unit || 'g',
        name: i.name.trim()
      }));

    const cleanedSideIngs = formSideIngredients
      .filter((i) => i.name && i.name.trim() !== '')
      .map((i, idx) => ({
        id: i.id || `ing-s-${idx}-${Date.now()}`,
        amount: Number(i.amount) || 0,
        unit: i.unit || 'g',
        name: i.name.trim()
      }));

    const cleanedMainSteps = formMainSteps
      .filter((s) => s.text && s.text.trim() !== '')
      .map((s, idx) => ({
        id: s.id || `step-m-${idx}-${Date.now()}`,
        text: s.text.trim(),
        photos: Array.isArray(s.photos) ? s.photos.filter(Boolean) : [],
        pendingFiles: s.pendingFiles || []
      }));

    const cleanedSideSteps = formSideSteps
      .filter((s) => s.text && s.text.trim() !== '')
      .map((s, idx) => ({
        id: s.id || `step-s-${idx}-${Date.now()}`,
        text: s.text.trim(),
        photos: Array.isArray(s.photos) ? s.photos.filter(Boolean) : [],
        pendingFiles: s.pendingFiles || []
      }));

    const computedTags =
      formFilterTags.length > 0
        ? formFilterTags
        : detectSmartTagsFromIngredients([...cleanedMainIngs, ...cleanedSideIngs]);

    const existing = editingRecipeId
      ? recipes.find((r) => r.id === editingRecipeId)
      : null;

    const recipePayload = {
      id: editingRecipeId || `rec-${Date.now()}`,
      title: formTitle.trim(),
      category: formCategory,
      prepTime: Number(formPrepTime) || 30,
      difficulty: formDifficulty,
      servings: Number(formServings) || 4,
      likes: existing ? existing.likes : 0,
      isRecipeOfTheWeek: Boolean(formIsWeekly),
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      description: formDescription.trim(),
      coverImage:
        formCoverImage.trim() ||
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80',
      filterTags: computedTags,
      ingredients: {
        main: cleanedMainIngs,
        side: cleanedSideIngs
      },
      steps: {
        main:
          cleanedMainSteps.length > 0
            ? cleanedMainSteps
            : [{ id: `step-default-${Date.now()}`, text: 'Postup prípravy podľa chuti.', photos: [] }],
        side: cleanedSideSteps
      }
    };

    let updatedRecipes;
    if (editingRecipeId) {
      updatedRecipes = recipes.map((r) => {
        if (r.id === editingRecipeId) return recipePayload;
        if (formIsWeekly && r.isRecipeOfTheWeek) {
          return { ...r, isRecipeOfTheWeek: false };
        }
        return r;
      });
    } else {
      updatedRecipes = [
        recipePayload,
        ...recipes.map((r) =>
          formIsWeekly && r.isRecipeOfTheWeek ? { ...r, isRecipeOfTheWeek: false } : r
        )
      ];
    }

    setFormError('');
    setIsSavingRecipe(true);
    setIsSyncingDb(true);
    let uploadedPaths = [];
    let upsertStarted = false;
    try {
      const uploaded = await uploadRecipeImages(
        supabase.storage.from(IMAGE_BUCKET), formCoverFile, recipePayload.steps
      );
      uploadedPaths = uploaded.uploadedPaths;
      if (uploaded.coverImage) recipePayload.coverImage = uploaded.coverImage;
      recipePayload.steps = uploaded.steps;

      const changedRecipes = [recipePayload];
      if (formIsWeekly) {
        changedRecipes.push(...updatedRecipes.filter((r) =>
          r.id !== recipePayload.id && recipes.some((old) => old.id === r.id && old.isRecipeOfTheWeek)
        ));
      }
      upsertStarted = true;
      const { error } = await supabase.from('recipes')
        .upsert(changedRecipes.map(mapRecipeToDbRow), { onConflict: 'id' });
      if (error) throw error;

      setRecipes(updatedRecipes);
      setEditorOpen(false);
      navigateTo(activeTab, recipePayload);
      setDetailServings(recipePayload.servings);
      setDbStatus('connected');
      setDbErrorMsg('');
      showToast(editingRecipeId ? 'Recept bol aktualizovaný.' : 'Nový recept bol uložený.');
    } catch (err) {
      console.error('Supabase save error:', err);
      const message = upsertStarted
        ? 'Uloženie sa nepodarilo overiť. Pred ďalším pokusom skontrolujte recept v zozname.'
        : 'Recept sa nepodarilo uložiť.';
      const storageWarning = upsertStarted && uploadedPaths.length
        ? ' Nahrané obrázky mohli zostať v Storage.'
        : '';
      setFormError(`${message} ${err?.message || 'Chyba Supabase'}${storageWarning}`);
    } finally {
      setIsSavingRecipe(false);
      setIsSyncingDb(false);
    }
  };

  const handleDeleteRecipe = async (recipeId) => {
    if (!isAdmin) {
      setShowAdminLogin(true);
      return;
    }

    const recipe = recipes.find((r) => r.id === recipeId);
    if (!recipe) {
      showToast('Recept sa nenašiel.');
      return;
    }
    if (!window.confirm(`Naozaj chcete zmazať recept „${recipe.title}“?`)) return;

    if (isSupabaseConfigured && supabase) {
      setIsSyncingDb(true);
      try {
        const { data, error } = await supabase.from('recipes').delete().eq('id', recipeId).select('id');
        if (error) throw error;
        if (!data.length) throw new Error('Recept sa nepodarilo zmazať alebo na to nemáte oprávnenie.');
        setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
        if (selectedRecipeId === recipeId) navigateTo(activeTab, null, true);
        setDbStatus('connected');
        setDbErrorMsg('');
        showToast('Recept bol vymazaný zo Supabase.');
      } catch (err) {
        console.error('Supabase delete error:', err);
        setDbStatus('error');
        setDbErrorMsg(err?.message || 'Chyba pri mazaní zo Supabase');
        showToast('Recept sa nepodarilo zmazať.');
      } finally {
        setIsSyncingDb(false);
      }
    } else {
      showToast('Supabase nie je nakonfigurovaný.');
    }
  };

  const handleResetDemoRecipes = () => {
    if (!isAdmin) return;
    if (!window.confirm('Naozaj chcete obnoviť 13 ukážkových receptov? Aktuálny zoznam a jeho lokálna kópia sa prepíšu. Recepty v Supabase sa nezmenia.')) return;
    setRecipes(INITIAL_RECIPES);
    navigateTo(activeTab, null, true);
    showToast('Obnovených 13 prednastavených receptov.');
  };

  const handleExportJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(recipes, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', 'domace-recepty.json');
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
    showToast('Recepty exportované do JSON.');
  };

  const addIngredientRow = (target) => {
    const newRow = {
      id: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      amount: 100,
      unit: 'g',
      name: ''
    };
    if (target === 'main') {
      setFormMainIngredients((prev) => [...prev, newRow]);
    } else {
      setFormSideIngredients((prev) => [...prev, newRow]);
    }
  };

  const updateIngredientRow = (target, id, field, value) => {
    const updater = (list) =>
      list.map((item) => (item.id === id ? { ...item, [field]: value } : item));
    if (target === 'main') {
      setFormMainIngredients(updater);
    } else {
      setFormSideIngredients(updater);
    }
  };

  const removeIngredientRow = (target, id) => {
    if (target === 'main') {
      setFormMainIngredients((prev) => prev.filter((item) => item.id !== id));
    } else {
      setFormSideIngredients((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const addStepRow = (target) => {
    const newStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: '',
      photos: []
    };
    if (target === 'main') {
      setFormMainSteps((prev) => [...prev, newStep]);
    } else {
      setFormSideSteps((prev) => [...prev, newStep]);
    }
  };

  const updateStepText = (target, id, text) => {
    const updater = (list) =>
      list.map((step) => (step.id === id ? { ...step, text } : step));
    if (target === 'main') {
      setFormMainSteps(updater);
    } else {
      setFormSideSteps(updater);
    }
  };

  const addStepFiles = (target, id, files) => {
    const newFiles = files.map((file) => ({ id: crypto.randomUUID(), file }));
    const updater = (list) =>
      list.map((step) =>
        step.id === id
          ? { ...step, pendingFiles: [...(step.pendingFiles || []), ...newFiles] }
          : step
      );
    if (target === 'main') {
      setFormMainSteps(updater);
    } else {
      setFormSideSteps(updater);
    }
  };

  const setStepFileError = (target, id, fileError) => {
    const updater = (list) =>
      list.map((step) => step.id === id ? { ...step, fileError } : step);
    if (target === 'main') {
      setFormMainSteps(updater);
    } else {
      setFormSideSteps(updater);
    }
  };

  const removeStepPhoto = (target, stepId, photoIndex) => {
    const updater = (list) =>
      list.map((step) =>
        step.id === stepId
          ? {
              ...step,
              photos: (step.photos || []).filter((_, idx) => idx !== photoIndex)
            }
          : step
      );
    if (target === 'main') {
      setFormMainSteps(updater);
    } else {
      setFormSideSteps(updater);
    }
  };

  const removeStepFile = (target, stepId, fileId) => {
    const updater = (list) =>
      list.map((step) =>
        step.id === stepId
          ? { ...step, pendingFiles: (step.pendingFiles || []).filter((item) => item.id !== fileId) }
          : step
      );
    if (target === 'main') {
      setFormMainSteps(updater);
    } else {
      setFormSideSteps(updater);
    }
  };

  const removeStepRow = (target, id) => {
    if (target === 'main') {
      setFormMainSteps((prev) => prev.filter((step) => step.id !== id));
    } else {
      setFormSideSteps((prev) => prev.filter((step) => step.id !== id));
    }
  };

  const formatScaledAmount = (baseAmount, baseServings, targetServings) => {
    const num = Number(baseAmount);
    if (!num || Number.isNaN(num)) return baseAmount;
    const ratio = (Number(targetServings) || 1) / (Number(baseServings) || 1);
    const scaled = num * ratio;
    const rounded = Math.round(scaled * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',');
  };

  const toggleCheckedIngredient = (key) => {
    setCheckedIngredients((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      className="relative min-h-screen text-slate-800 transition-colors duration-500"
      style={activeSeason.bgStyle}
    >
      <SeasonalBackgroundDecor themeId={activeSeason.id} />

      {/* Toast notifikácia */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Horná navigácia */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTo('recipes')}
            className="flex items-center gap-3 text-left group"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-sm transition group-hover:scale-105 group-hover:bg-amber-600">
              <ChefHat className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-slate-900">
                  Domáce recepty
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Rodinné recepty, suroviny a overené postupy
              </p>
            </div>
          </button>

          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => navigateTo('recipes')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                activeTab === 'recipes' && !selectedRecipe
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Utensils className="h-4 w-4" />
              <span>Recepty</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('tips')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                activeTab === 'tips'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lightbulb className="h-4 w-4" />
              <span>Tipy & Blog</span>
            </button>
          </nav>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={openNewRecipeEditor}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                <span>Pridať recept</span>
              </button>
            )}

            {isAdmin ? (
              <button
                type="button"
                onClick={handleAdminSignOut}
                className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 transition hover:bg-amber-100"
                title="Odhlásiť sa z admin režimu"
              >
                <Unlock className="h-4 w-4 text-amber-600" />
                <span className="hidden sm:inline">Admin aktívny</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAdminLogin(true)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                title="Prihlásiť sa ako správca"
              >
                <Lock className="h-4 w-4 text-slate-500" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Admin panel lišta ak je prihlásený */}
      {isAdmin && (
        <div className="relative z-20 border-b border-amber-200 bg-amber-50/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-amber-900">
              <span className="font-semibold">Správcovský režim:</span>
              <span>Môžete pridávať, upravovať, mazať recepty alebo preklopiť dáta do Supabase.</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isSupabaseConfigured && (
                <button
                  type="button"
                  onClick={handlePushLocalToSupabase}
                  disabled={isSyncingDb}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isSyncingDb ? 'Preklápanie...' : 'Preklopiť do DB'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-medium text-amber-900 hover:bg-amber-100"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={handleResetDemoRecipes}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-medium text-amber-900 hover:bg-amber-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Obnoviť 13 ukážkových</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hlavný obsah */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'tips' ? (
          <section className={`space-y-6 rounded-3xl border p-6 sm:p-8 ${activeSeason.surfaceClass}`}>
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Kulinársky sprievodca</span>
                </div>
                <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                  Tipy, triky a overené zásady z kuchyne
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Praktické rady, vďaka ktorým bude mäso šťavnaté, prílohy sypké a omáčky dokonale hladké.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('recipes')}
                className="inline-flex items-center gap-1.5 self-start rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Späť na recepty</span>
              </button>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <span className="inline-block rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  Mäso & vyprážanie
                </span>
                <h2 className="mt-3 text-lg font-bold text-slate-900">
                  Ako udržať rezne a soté krásne šťavnaté
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Mäso vyberte z chladničky aspoň 20 minút pred tepelnou úpravou a osušte ho papierovou utierkou. Pri trojobale strúhanku zľahka pritlačte, no nepritláčajte príliš silno, aby zostala vzdušná a chrumkavá.
                </p>
              </article>

              <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <span className="inline-block rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                  Prílohy
                </span>
                <h2 className="mt-3 text-lg font-bold text-slate-900">
                  Zlaté pravidlo pre ryžu a zemiakové pyré
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Na sypkú ryžu dodržte pomer tekutiny a po dovarení ju nechajte 10 minút dôjsť pod pokrievkou. Na pyré používajte varný typ C (múčnaté zemiaky) a pridávajte horúce mlieko spolu so zmäknutým maslom.
                </p>
              </article>

              <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <span className="inline-block rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-800">
                  Omáčky & vývary
                </span>
                <h2 className="mt-3 text-lg font-bold text-slate-900">
                  Hladké zahustenie bez hrudiek
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Ak zahusťujete smotanou s múkou alebo škrobom, vždy ich najprv dôkladne rozmiešajte v troche studenej tekutiny či smotany a za stáleho miešania vlejte do jemne prebublávajúceho základu.
                </p>
              </article>
            </div>
          </section>
        ) : selectedRecipe ? (
          /* DETAIL RECEPTU */
          <article className={`overflow-hidden rounded-3xl border ${activeSeason.surfaceClass}`}>
            <div className="relative h-64 w-full bg-slate-200 sm:h-80 md:h-96">
              {selectedRecipe.coverImage ? (
                <img
                  src={selectedRecipe.coverImage}
                  alt={selectedRecipe.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400">
                  <ImageIcon className="h-16 w-16" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />

              <div className="absolute left-4 top-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateTo('recipes')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3.5 py-2 text-sm font-semibold text-slate-900 shadow-md backdrop-blur-sm transition hover:bg-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Späť na prehľad</span>
                </button>
              </div>

              {isAdmin && (
                <div className="absolute right-4 top-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditRecipeEditor(selectedRecipe)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3.5 py-2 text-sm font-semibold text-slate-900 shadow-md transition hover:bg-white"
                  >
                    <Edit3 className="h-4 w-4 text-amber-600" />
                    <span>Upraviť</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRecipe(selectedRecipe.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600/95 px-3.5 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Zmazať</span>
                  </button>
                </div>
              )}

              <div className="absolute bottom-0 left-0 right-0 p-5 text-white sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white shadow-sm">
                    {selectedRecipe.category}
                  </span>
                  {selectedRecipe.isRecipeOfTheWeek && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
                      <Flame className="h-3.5 w-3.5" />
                      <span>Recept týždňa</span>
                    </span>
                  )}
                  <span className="inline-flex rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-slate-700">
                    <DifficultyIcons difficulty={selectedRecipe.difficulty} />
                  </span>
                </div>

                <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
                  {selectedRecipe.title}
                </h1>
                {selectedRecipe.description && (
                  <p className="mt-2 max-w-3xl text-sm text-slate-200 sm:text-base">
                    {selectedRecipe.description}
                  </p>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div className="flex flex-wrap items-center gap-6 text-sm text-slate-700">
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-amber-600" />
                    <div>
                      <span className="block text-xs text-slate-400">Čas prípravy</span>
                      <span className="font-semibold">{selectedRecipe.prepTime} min</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-amber-600" />
                    <div>
                      <span className="block text-xs text-slate-400">Počet porcií</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailServings((s) => Math.max(1, s - 1))}
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50"
                        >
                          -
                        </button>
                        <span className="font-semibold">{detailServings} porcie</span>
                        <button
                          type="button"
                          onClick={() => setDetailServings((s) => s + 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleToggleLike(e, selectedRecipe.id)}
                  className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
                    likedIds.includes(selectedRecipe.id)
                      ? 'border-rose-200 bg-rose-50 text-rose-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Heart
                    className={`h-5 w-5 ${
                      likedIds.includes(selectedRecipe.id) ? 'fill-rose-500 text-rose-500' : ''
                    }`}
                  />
                  <span>Páči sa mi ({selectedRecipe.likes || 0})</span>
                </button>
              </div>

              {(() => {
                const mainIngs = Array.isArray(selectedRecipe.ingredients)
                  ? selectedRecipe.ingredients
                  : selectedRecipe.ingredients?.main || [];
                const sideIngs = Array.isArray(selectedRecipe.ingredients)
                  ? []
                  : selectedRecipe.ingredients?.side || [];
                const mainSteps = Array.isArray(selectedRecipe.steps)
                  ? selectedRecipe.steps
                  : selectedRecipe.steps?.main || [];
                const sideSteps = Array.isArray(selectedRecipe.steps)
                  ? []
                  : selectedRecipe.steps?.side || [];

                const hasSideSection = sideIngs.length > 0 || sideSteps.length > 0;
                const sections = [
                  { id: 'main', label: 'Hlavné jedlo', ingredients: mainIngs, steps: mainSteps },
                  ...(hasSideSection
                    ? [{ id: 'side', label: 'Príloha / Doplnok', ingredients: sideIngs, steps: sideSteps }]
                    : [])
                ];

                return (
                  <div className="mt-6 space-y-8">
                    {sections.map((section) => (
                      <section key={section.id}>
                        {hasSideSection && (
                          <h2 className="mb-4 text-xl font-bold text-slate-900">{section.label}</h2>
                        )}
                        <div className="grid gap-8 lg:grid-cols-12">
                          {(section.id === 'main' || section.ingredients.length > 0) && (
                            <div className="lg:col-span-5">
                              <div className="rounded-2xl border border-amber-200/70 bg-amber-50/75 p-5">
                                <h3 className="flex items-center justify-between text-lg font-bold text-slate-900">
                                  <span>Ingrediencie</span>
                                  <span className="text-xs font-medium text-amber-800">
                                    Pre {detailServings} osôb
                                  </span>
                                </h3>
                                <p className="mt-1 text-xs text-slate-500">
                                  Kliknutím si suroviny môžete odškrtávať počas varenia.
                                </p>

                                <ul className="mt-4 space-y-2.5">
                                  {section.ingredients.map((ing, idx) => {
                                    const checkKey = `${selectedRecipe.id}-${section.id}-${ing.id || idx}`;
                                    const isChecked = Boolean(checkedIngredients[checkKey]);
                                    const scaledAmt = formatScaledAmount(
                                      ing.amount,
                                      selectedRecipe.servings || 4,
                                      detailServings
                                    );

                                    return (
                                      <li key={ing.id || idx}>
                                        <button
                                          type="button"
                                          onClick={() => toggleCheckedIngredient(checkKey)}
                                          className={`flex w-full items-start gap-3 rounded-xl border p-2.5 text-left text-sm transition ${
                                            isChecked
                                              ? 'border-emerald-200 bg-emerald-50/70 text-slate-400 line-through'
                                              : 'border-white bg-white text-slate-800 shadow-2xs hover:border-amber-200'
                                          }`}
                                        >
                                          <span
                                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                              isChecked
                                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                                : 'border-slate-300 bg-white'
                                            }`}
                                          >
                                            {isChecked && <Check className="h-3.5 w-3.5" />}
                                          </span>
                                          <span>
                                            {scaledAmt ? (
                                              <strong className="font-semibold text-slate-900">
                                                {scaledAmt} {ing.unit || ''}{' '}
                                              </strong>
                                            ) : null}
                                            <span>{ing.name}</span>
                                          </span>
                                        </button>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            </div>
                          )}

                          {(section.id === 'main' || section.steps.length > 0) && (
                            <div className="lg:col-span-7">
                              <h3 className="text-xl font-bold text-slate-900">
                                Postup prípravy
                              </h3>
                              <ol className="mt-4 space-y-5">
                                {section.steps.map((step, index) => (
                                  <li
                                    key={step.id || index}
                                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs"
                                  >
                                    <div className="flex items-start gap-3.5">
                                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-white">
                                        {index + 1}
                                      </span>
                                      <div className="flex-1 space-y-3">
                                        <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
                                          {step.text}
                                        </p>
                                        {Array.isArray(step.photos) && step.photos.length > 0 && (
                                          <div className="grid gap-3 sm:grid-cols-2">
                                            {step.photos.map((photoUrl, pIdx) => (
                                              <img
                                                key={pIdx}
                                                src={photoUrl}
                                                alt={`Krok ${index + 1} - foto ${pIdx + 1}`}
                                                className="h-44 w-full rounded-xl object-cover shadow-2xs"
                                              />
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </li>
                                ))}
                              </ol>
                            </div>
                          )}
                        </div>
                      </section>
                    ))}
                  </div>
                );
              })()}
            </div>
          </article>
        ) : (
          /* HLAVNÝ PREHĽAD RECEPTU */
          <div className="space-y-6">
            {recipeOfTheWeek && (
              <section
                onClick={() => openRecipeDetail(recipeOfTheWeek)}
                className={`group cursor-pointer overflow-hidden rounded-3xl border transition hover:shadow-xl ${activeSeason.surfaceClass}`}
              >
                <div className="grid md:grid-cols-12">
                  <div className="relative h-56 md:col-span-5 md:h-auto">
                    {recipeOfTheWeek.coverImage ? (
                      <img
                        src={recipeOfTheWeek.coverImage}
                        alt={recipeOfTheWeek.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-amber-100 text-amber-500">
                        <ChefHat className="h-14 w-14" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
                      <Flame className="h-3.5 w-3.5" />
                      <span>Recept týždňa</span>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between p-5 sm:p-7 md:col-span-7">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">
                          {recipeOfTheWeek.category}
                        </span>
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                          <DifficultyIcons difficulty={recipeOfTheWeek.difficulty} />
                        </span>
                      </div>

                      <h2 className="mt-3 text-xl font-extrabold text-slate-900 transition group-hover:text-amber-600 sm:text-2xl">
                        {recipeOfTheWeek.title}
                      </h2>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                        {recipeOfTheWeek.description}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                      <div className="flex items-center gap-4 text-xs font-medium text-slate-600 sm:text-sm">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-4 w-4 text-amber-600" />
                          {recipeOfTheWeek.prepTime} min
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-4 w-4 text-amber-600" />
                          {recipeOfTheWeek.servings} porcie
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-4 w-4 text-rose-500" />
                          {recipeOfTheWeek.likes || 0}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-600 group-hover:translate-x-0.5 transition">
                        <span>Otvoriť recept</span>
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Vyhľadávanie, kategórie a radenie */}
            <section className={`space-y-4 rounded-3xl border p-4 sm:p-6 ${activeSeason.surfaceClass}`}>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Hľadať recept, surovinu (napr. kuracie, ryža, syr, cesnak)..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-800 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label="Vymazať hľadanie"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="sortSelect" className="text-xs font-medium text-slate-500">
                    Zoradiť:
                  </label>
                  <select
                    id="sortSelect"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-amber-500 focus:outline-none"
                  >
                    <option value="newest">Najnovšie</option>
                    <option value="likes">Najobľúbenejšie</option>
                    <option value="prepTime">Najrýchlejšie</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  {CATEGORIES.map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
                          active
                            ? 'bg-amber-500 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setIsSmartFilterOpen((o) => !o)}
                  aria-label="Filter podľa hlavných surovín"
                  aria-expanded={isSmartFilterOpen}
                  aria-controls="smart-filter-options"
                  title="Filter podľa hlavných surovín"
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 text-amber-700 transition hover:bg-amber-100"
                >
                  <Filter className="h-5 w-5" aria-hidden="true" />
                  {selectedSmartTags.length > 0 && (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">
                      {selectedSmartTags.length}
                    </span>
                  )}
                </button>
              </div>
                {isSmartFilterOpen && (
                  <div id="smart-filter-options" className="mt-2 rounded-2xl border border-amber-200/80 bg-amber-50/75 p-4">
                    <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
                      {selectedSmartTags.length > 1 && (
                        <div className="flex items-center rounded-lg border border-amber-200 bg-white p-0.5">
                          <button
                            type="button"
                            onClick={() => setSmartMatchMode('any')}
                            className={`rounded-md px-2 py-1 font-medium ${
                              smartMatchMode === 'any'
                                ? 'bg-amber-500 text-white'
                                : 'text-slate-600'
                            }`}
                          >
                            Aspoň jedna
                          </button>
                          <button
                            type="button"
                            onClick={() => setSmartMatchMode('all')}
                            className={`rounded-md px-2 py-1 font-medium ${
                              smartMatchMode === 'all'
                                ? 'bg-amber-500 text-white'
                                : 'text-slate-600'
                            }`}
                          >
                            Všetky zvolené
                          </button>
                        </div>
                      )}
                      {selectedSmartTags.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedSmartTags([])}
                          className="font-semibold text-amber-700 hover:underline"
                        >
                          Zrušiť výber
                        </button>
                      )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {SMART_FILTER_GROUPS.map((group) => (
                        <div key={group.id} className="space-y-2">
                          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            {group.emoji} {group.title}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {group.items.map((item) => {
                              const isSelected = selectedSmartTags.includes(item.id);
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => toggleSmartTag(item.id)}
                                  aria-pressed={isSelected}
                                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                                    isSelected
                                      ? 'bg-amber-600 text-white shadow-2xs'
                                      : 'border border-amber-200/80 bg-white text-slate-700 hover:border-amber-400'
                                  }`}
                                >
                                  {item.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </section>

            {/* Zoznam receptov */}
            <section>
              {isLoadingRecipes ? (
                <div className={`rounded-3xl border p-12 text-center ${activeSeason.surfaceClass}`}>
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
                  <p className="mt-3 text-sm font-medium text-slate-600">
                    Načítavam recepty...
                  </p>
                </div>
              ) : filteredRecipes.length === 0 ? (
                <div className={`rounded-3xl border p-12 text-center ${activeSeason.surfaceClass}`}>
                  <ChefHat className="mx-auto h-12 w-12 text-slate-300" />
                  <h3 className="mt-3 text-lg font-bold text-slate-800">
                    Žiadne recepty nezodpovedajú filtrom
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Skúste zrušiť niektorý filter surovín alebo zmeniť hľadaný výraz.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('Všetky');
                      setSearchQuery('');
                      setSelectedSmartTags([]);
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Resetovať všetky filtre</span>
                  </button>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredRecipes.map((recipe) => {
                    const isLiked = likedIds.includes(recipe.id);
                    return (
                      <div
                        key={recipe.id}
                        onClick={() => openRecipeDetail(recipe)}
                        className={`group flex cursor-pointer flex-col overflow-hidden rounded-3xl border transition hover:-translate-y-0.5 hover:shadow-xl ${activeSeason.surfaceClass}`}
                      >
                        <div className="relative h-48 w-full overflow-hidden bg-slate-200">
                          {recipe.coverImage ? (
                            <img
                              src={recipe.coverImage}
                              alt={recipe.title}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <ImageIcon className="h-10 w-10" />
                            </div>
                          )}

                          <div className="absolute left-3 top-3 flex items-center gap-1.5">
                            <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-800 shadow-2xs backdrop-blur-xs">
                              {recipe.category}
                            </span>
                            {recipe.isRecipeOfTheWeek && (
                              <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow-2xs">
                                Týždňa
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handleToggleLike(e, recipe.id)}
                            aria-label="Označiť ako obľúbené"
                            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-md backdrop-blur-xs transition ${
                              isLiked
                                ? 'bg-rose-500 text-white'
                                : 'bg-white/95 text-slate-600 hover:text-rose-500'
                            }`}
                          >
                            <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            <div className="flex items-center justify-between text-xs text-slate-500">
                              <DifficultyIcons difficulty={recipe.difficulty} />
                              <span>{recipe.likes || 0} páči sa</span>
                            </div>

                            <h3 className="mt-1.5 line-clamp-2 text-lg font-bold text-slate-900 transition group-hover:text-amber-600">
                              {recipe.title}
                            </h3>

                            {recipe.description && (
                              <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                                {recipe.description}
                              </p>
                            )}
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-medium text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-amber-600" />
                              {recipe.prepTime} min
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3.5 w-3.5 text-amber-600" />
                              {recipe.servings} porcie
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                              <span>Recept</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Pätička */}
      <footer className="relative z-10 mt-12 border-t border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-600 sm:flex-row sm:px-6">
          <div>
            <strong>Domáce recepty</strong>{' '}
            <span
              className="inline-flex text-base"
              role="img"
              aria-label={activeSeason.label}
              title={activeSeason.label}
            >
              {activeSeason.badgeEmoji}
            </span>
          </div>
          <div className="text-right">
            {dbStatus === 'connected' && (
              <span
                className="inline-flex text-lg"
                role="img"
                aria-label="Pripojené na reálnu databázu (Supabase)"
                title="Pripojené na reálnu databázu (Supabase)"
              >
                🟢
              </span>
            )}
            {dbStatus === 'local' && (
              <span
                className="inline-flex text-lg"
                role="img"
                aria-label="Lokálny režim (localStorage)"
                title="Lokálny režim (localStorage)"
              >
                💾
              </span>
            )}
            {dbStatus === 'error' && (
              <span
                className="inline-flex text-lg"
                role="img"
                aria-label={`Chyba pripojenia na Supabase${dbErrorMsg ? `: ${dbErrorMsg}` : ''}`}
                title={`Chyba pripojenia na Supabase${dbErrorMsg ? `: ${dbErrorMsg}` : ''}`}
              >
                ⚠️
              </span>
            )}
          </div>
        </div>
      </footer>

      {/* Modálne okno prihlásenia do Admin režimu */}
      {showAdminLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Admin prihlásenie</h2>
                  <p className="text-xs text-slate-500">Správa receptov a databázy</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAdminLogin(false);
                  setAdminLoginError('');
                  setAdminPasswordInput('');
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdminAuthSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700">
                  E-mail správcu
                </label>
                <input
                  id="admin-email"
                  type="email"
                  value={adminEmailInput}
                  onChange={(e) => setAdminEmailInput(e.target.value)}
                  autoComplete="username"
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700">
                  Admin heslo
                </label>
                <input
                  id="admin-password"
                  type="password"
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  placeholder="Zadajte heslo..."
                  autoComplete="current-password"
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
                {adminLoginError && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{adminLoginError}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminLogin(false);
                    setAdminLoginError('');
                    setAdminPasswordInput('');
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Zrušiť
                </button>
                <button
                  type="submit"
                  disabled={isAdminLoginBusy}
                  className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
                >
                  {isAdminLoginBusy ? 'Prihlasovanie...' : 'Prihlásiť sa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Editor receptu (Pridanie / Úprava) */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs sm:p-6">
          <div className="mx-auto my-4 max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  {editingRecipeId ? 'Upraviť recept' : 'Pridať nový recept'}
                </h2>
                <p className="text-xs text-slate-500">
                  Vyplňte základné údaje, suroviny a postup prípravy
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                disabled={isSavingRecipe}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRecipe} className="mt-6 space-y-6">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <fieldset disabled={isSavingRecipe} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Názov receptu *
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="napr. Domáce bryndzové halušky so slaninkou"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Kategória</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    {CATEGORIES.filter((c) => c !== 'Všetky').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Náročnosť</label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  >
                    {DIFFICULTIES.map((diff) => (
                      <option key={diff} value={diff}>
                        {diff}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Čas prípravy (min)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formPrepTime}
                    onChange={(e) => setFormPrepTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Počet porcií
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formServings}
                    onChange={(e) => setFormServings(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Krátky popis
                  </label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Stručný popis jedla..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
                  <h3 className="text-sm font-bold text-slate-900">Hlavný obrázok</h3>
                  <p className="mt-1 text-xs text-slate-500">Fotografia, ktorá sa zobrazí pri recepte.</p>
                  <div className="mt-4 flex flex-col gap-4 sm:flex-row">
                    <div className="flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-200 sm:w-48">
                      {(formCoverFile ? formCoverFilePreview : formCoverImage.trim()) && !coverPreviewError ? (
                        <img
                          src={formCoverFile ? formCoverFilePreview : formCoverImage.trim()}
                          alt="Náhľad hlavného obrázka receptu"
                          onError={() => setCoverPreviewError(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="px-3 text-center text-xs text-slate-500">
                          <ImageIcon className="mx-auto mb-2 h-7 w-7" />
                          {coverPreviewError ? 'Náhľad sa nepodarilo načítať.' : 'Použije sa predvolený obrázok'}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 focus-within:ring-2 focus-within:ring-amber-700 focus-within:ring-offset-2">
                        <Upload className="h-4 w-4" />
                        <span>Vybrať fotografiu</span>
                        <input
                          id="cover-image-file"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_SIZE || file.size === 0) {
                              setFormCoverFile(null);
                              const message = 'Vyberte obrázok JPG, PNG alebo WebP s veľkosťou najviac 5 MB.';
                              setFormCoverFileError(message);
                              setFormError(message);
                              return;
                            }
                            setFormError('');
                            setFormCoverFileError('');
                            setFormCoverFile(file);
                          }}
                          className="sr-only"
                        />
                      </label>
                      <p className="mt-2 text-xs text-slate-500">JPG, PNG alebo WebP, najviac 5 MB. Súbor sa nahrá pri uložení receptu.</p>
                      {(formCoverFile || formCoverFileError) && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-700">
                          {formCoverFile && <span className="break-all">Vybrané: {formCoverFile.name}</span>}
                          <button
                            type="button"
                            onClick={() => {
                              setFormCoverFile(null);
                              if (formCoverFileError) setFormError('');
                              setFormCoverFileError('');
                            }}
                            className="font-semibold text-rose-700 hover:underline"
                          >
                            Zrušiť výber
                          </button>
                        </div>
                      )}
                      {formCoverFileError && (
                        <p role="alert" className="mt-2 text-xs font-medium text-rose-700">{formCoverFileError}</p>
                      )}
                    </div>
                  </div>
                  <details className="mt-4 border-t border-slate-200 pt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-slate-700">Použiť odkaz alebo ukážkový obrázok</summary>
                    <label htmlFor="cover-image-url" className="mt-3 block text-xs font-semibold text-slate-700">
                      Odkaz na obrázok
                    </label>
                    <input
                      id="cover-image-url"
                      type="text"
                      value={formCoverImage}
                      onChange={(e) => {
                        setFormCoverImage(e.target.value);
                        setFormCoverFile(null);
                        if (formCoverFileError) setFormError('');
                        setFormCoverFileError('');
                      }}
                      placeholder="https://..."
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    />
                    {formCoverFile && (
                      <p className="mt-1 text-xs text-slate-500">Zmenou odkazu zrušíte výber súboru.</p>
                    )}
                    <p className="mt-3 text-xs text-slate-500">Alebo vyberte ukážkový obrázok:</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {SAMPLE_IMAGES.map((url, idx) => (
                        <button
                          key={url}
                          type="button"
                          aria-label={`Použiť ukážkový obrázok ${idx + 1}`}
                          onClick={() => {
                            setFormCoverImage(url);
                            setFormCoverFile(null);
                            if (formCoverFileError) setFormError('');
                            setFormCoverFileError('');
                          }}
                          className="h-14 w-20 overflow-hidden rounded-lg border border-slate-300 hover:ring-2 hover:ring-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500"
                        >
                          <img src={url} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </details>
                </section>

                <div className="sm:col-span-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={formIsWeekly}
                      onChange={(e) => setFormIsWeekly(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span>Označiť ako Recept týždňa</span>
                  </label>
                </div>
              </div>

              {/* Smart Filter štítky */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                    Štítky pre Smart Filter
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoDetectFormTags}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-amber-800 shadow-2xs hover:bg-amber-100"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Rozpoznať zo surovín</span>
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {ALL_SMART_TAGS.map((tag) => {
                    const active = formFilterTags.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleFormFilterTag(tag.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'bg-amber-600 text-white'
                            : 'border border-amber-200 bg-white text-slate-700 hover:border-amber-400'
                        }`}
                      >
                        {tag.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ingrediencie - hlavné */}
              <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Ingrediencie – Hlavné jedlo
                  </h3>
                  <button
                    type="button"
                    onClick={() => addIngredientRow('main')}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Pridať surovinu</span>
                  </button>
                </div>

                {formMainIngredients.map((ing) => (
                  <div key={ing.id} className="grid grid-cols-12 gap-2">
                    <input
                      type="number"
                      step="any"
                      value={ing.amount}
                      onChange={(e) =>
                        updateIngredientRow('main', ing.id, 'amount', e.target.value)
                      }
                      placeholder="Množ."
                      className="col-span-3 rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm sm:col-span-2"
                    />
                    <select
                      value={ing.unit}
                      onChange={(e) =>
                        updateIngredientRow('main', ing.id, 'unit', e.target.value)
                      }
                      className="col-span-3 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-sm sm:col-span-2"
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={ing.name}
                      onChange={(e) =>
                        updateIngredientRow('main', ing.id, 'name', e.target.value)
                      }
                      placeholder="Názov suroviny"
                      className="col-span-5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm sm:col-span-7"
                    />
                    <button
                      type="button"
                      onClick={() => removeIngredientRow('main', ing.id)}
                      className="col-span-1 flex items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Odstrániť surovinu"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Ingrediencie - príloha */}
              <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Ingrediencie – Príloha / Doplnok (voliteľné)
                  </h3>
                  <button
                    type="button"
                    onClick={() => addIngredientRow('side')}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Pridať prílohu</span>
                  </button>
                </div>

                {formSideIngredients.map((ing) => (
                  <div key={ing.id} className="grid grid-cols-12 gap-2">
                    <input
                      type="number"
                      step="any"
                      value={ing.amount}
                      onChange={(e) =>
                        updateIngredientRow('side', ing.id, 'amount', e.target.value)
                      }
                      placeholder="Množ."
                      className="col-span-3 rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm sm:col-span-2"
                    />
                    <select
                      value={ing.unit}
                      onChange={(e) =>
                        updateIngredientRow('side', ing.id, 'unit', e.target.value)
                      }
                      className="col-span-3 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-sm sm:col-span-2"
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={ing.name}
                      onChange={(e) =>
                        updateIngredientRow('side', ing.id, 'name', e.target.value)
                      }
                      placeholder="Názov suroviny prílohy"
                      className="col-span-5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm sm:col-span-7"
                    />
                    <button
                      type="button"
                      onClick={() => removeIngredientRow('side', ing.id)}
                      className="col-span-1 flex items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Odstrániť prílohu"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Postup prípravy - hlavné */}
              <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Postup prípravy – Hlavné jedlo
                  </h3>
                  <button
                    type="button"
                    onClick={() => addStepRow('main')}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Pridať krok</span>
                  </button>
                </div>

                {formMainSteps.map((step, idx) => (
                  <div key={step.id} className="space-y-2 rounded-xl bg-slate-50 p-3">
                    <div className="flex items-start gap-2">
                      <span className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <textarea
                        rows={2}
                        value={step.text}
                        onChange={(e) => updateStepText('main', step.id, e.target.value)}
                        placeholder={`Popis ${idx + 1}. kroku...`}
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                      />
                      {formMainSteps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeStepRow('main', step.id)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <StepPhotoEditor
                      step={step}
                      target="main"
                      index={idx}
                      onAddFiles={(files) => addStepFiles('main', step.id, files)}
                      onRemovePhoto={(photoIndex) => removeStepPhoto('main', step.id, photoIndex)}
                      onRemoveFile={(fileId) => removeStepFile('main', step.id, fileId)}
                      onFileError={(message) => setStepFileError('main', step.id, message)}
                    />
                  </div>
                ))}
              </div>

              {/* Postup prípravy - príloha */}
              <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Postup prípravy – Príloha / Doplnok (voliteľné)
                  </h3>
                  <button
                    type="button"
                    onClick={() => addStepRow('side')}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Pridať krok prílohy</span>
                  </button>
                </div>

                {formSideSteps.map((step, idx) => (
                  <div key={step.id} className="space-y-2 rounded-xl bg-slate-50 p-3">
                    <div className="flex items-start gap-2">
                      <span className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-600 text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <textarea
                        rows={2}
                        value={step.text}
                        onChange={(e) => updateStepText('side', step.id, e.target.value)}
                        placeholder={`Postup prílohy ${idx + 1}...`}
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeStepRow('side', step.id)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <StepPhotoEditor
                      step={step}
                      target="side"
                      index={idx}
                      onAddFiles={(files) => addStepFiles('side', step.id, files)}
                      onRemovePhoto={(photoIndex) => removeStepPhoto('side', step.id, photoIndex)}
                      onRemoveFile={(fileId) => removeStepFile('side', step.id, fileId)}
                      onFileError={(message) => setStepFileError('side', step.id, message)}
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  disabled={isSavingRecipe}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Zrušiť
                </button>
                <button
                  type="submit"
                  disabled={isSavingRecipe}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isSavingRecipe ? 'Ukladanie...' : editingRecipeId ? 'Uložiť zmeny' : 'Uložiť recept'}
                </button>
              </div>
              </fieldset>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}