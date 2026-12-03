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
  Wand2
} from 'lucide-react';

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
    coverImage: 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=1200&q=80',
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
    coverImage: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=1200&q=80',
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
    coverImage: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=1200&q=80',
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
    coverImage: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=80',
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
    coverImage: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=1200&q=80',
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

const SAMPLE_IMAGES = [
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=1000&q=80'
];

export default function App() {
  const [recipes, setRecipes] = useState(() => {
    try {
      const saved = localStorage.getItem('moja_kucharka_recipes_v4');
      return saved ? JSON.parse(saved) : INITIAL_RECIPES;
    } catch {
      return INITIAL_RECIPES;
    }
  });

  const [likedIds, setLikedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('moja_kucharka_likes_v4');
      return saved ? JSON.parse(saved) : ['rec-2', 'rec-5', 'rec-8'];
    } catch {
      return [];
    }
  });

  const [activeTab, setActiveTab] = useState('domov');
  const [isAdmin, setIsAdmin] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Všetky');
  const [selectedSmartTags, setSelectedSmartTags] = useState([]);

  const [selectedRecipeId, setSelectedRecipeId] = useState(null);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('moja_kucharka_recipes_v4', JSON.stringify(recipes));
    } catch (e) {
      showToast('Upozornenie: Pamäť prehliadača je plná (príliš veľké fotky).');
    }
  }, [recipes]);

  useEffect(() => {
    try {
      localStorage.setItem('moja_kucharka_likes_v4', JSON.stringify(likedIds));
    } catch {}
  }, [likedIds]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const recipeOfTheWeek = useMemo(() => {
    return recipes.find((r) => r.isRecipeOfTheWeek) || recipes[0];
  }, [recipes]);

  const latestRecipe = useMemo(() => {
    if (recipes.length === 0) return null;
    return [...recipes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  }, [recipes]);

  const popularRecipes = useMemo(() => {
    return [...recipes].sort((a, b) => b.likes - a.likes).slice(0, 3);
  }, [recipes]);

  const getRecipeEffectiveTags = (rec) => {
    if (Array.isArray(rec.filterTags) && rec.filterTags.length > 0) {
      return rec.filterTags;
    }
    return detectSmartTagsFromIngredients(rec.ingredients);
  };

  const tagCounts = useMemo(() => {
    const counts = {};
    ALL_SMART_TAGS.forEach((tag) => {
      counts[tag.id] = 0;
    });

    recipes.forEach((rec) => {
      if (selectedCategory !== 'Všetky' && rec.category !== selectedCategory) return;
      const tags = getRecipeEffectiveTags(rec);
      tags.forEach((tId) => {
        if (counts[tId] !== undefined) {
          counts[tId] += 1;
        }
      });
    });

    return counts;
  }, [recipes, selectedCategory]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((rec) => {
      if (selectedCategory !== 'Všetky' && rec.category !== selectedCategory) {
        return false;
      }

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const inTitle = rec.title.toLowerCase().includes(q);
        const inDesc = rec.description?.toLowerCase().includes(q);
        const allIngs = getAllIngredients(rec);
        const inIng = allIngs.some((i) => i.name.toLowerCase().includes(q));
        if (!inTitle && !inDesc && !inIng) return false;
      }

      if (selectedSmartTags.length > 0) {
        const recTags = getRecipeEffectiveTags(rec);
        const hasAllSelectedTags = selectedSmartTags.every((tagId) => recTags.includes(tagId));
        if (!hasAllSelectedTags) return false;
      }

      return true;
    });
  }, [recipes, selectedCategory, searchQuery, selectedSmartTags]);

  const handleToggleLike = (e, recipeId) => {
    if (e) e.stopPropagation();
    const isAlreadyLiked = likedIds.includes(recipeId);
    setLikedIds((prev) =>
      isAlreadyLiked ? prev.filter((id) => id !== recipeId) : [...prev, recipeId]
    );
    setRecipes((prev) =>
      prev.map((r) =>
        r.id === recipeId ? { ...r, likes: Math.max(0, r.likes + (isAlreadyLiked ? -1 : 1)) } : r
      )
    );
  };

  const toggleSmartTagFilter = (tagId) => {
    setSelectedSmartTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const openNewRecipeModal = () => {
    setEditingRecipe({
      id: null,
      title: '',
      category: 'Hlavné jedlá',
      prepTime: 30,
      difficulty: 'Ľahká',
      servings: 4,
      likes: 0,
      isRecipeOfTheWeek: false,
      description: '',
      coverImage: SAMPLE_IMAGES[0],
      filterTags: [],
      ingredients: {
        main: [{ id: `ing-m-${Date.now()}`, amount: 200, unit: 'g', name: '' }],
        side: []
      },
      steps: {
        main: [{ id: `step-m-${Date.now()}`, text: '', photos: [] }],
        side: []
      }
    });
  };

  const handleSaveRecipe = (recipeData) => {
    if (!recipeData.title.trim()) {
      showToast('Zadaj prosím názov receptu.');
      return;
    }

    const rawMainIngs = Array.isArray(recipeData.ingredients)
      ? recipeData.ingredients
      : recipeData.ingredients?.main || [];
    const rawSideIngs = Array.isArray(recipeData.ingredients)
      ? []
      : recipeData.ingredients?.side || [];

    const cleanedMainIngs = rawMainIngs.filter((i) => i.name.trim() !== '');
    const cleanedSideIngs = rawSideIngs.filter((i) => i.name.trim() !== '');

    const rawMainSteps = Array.isArray(recipeData.steps)
      ? recipeData.steps
      : recipeData.steps?.main || [];
    const rawSideSteps = Array.isArray(recipeData.steps)
      ? []
      : recipeData.steps?.side || [];

    const cleanedMainSteps = rawMainSteps.filter((s) => s.text.trim() !== '');
    const cleanedSideSteps = rawSideSteps.filter((s) => s.text.trim() !== '');

    if (cleanedMainIngs.length === 0 || cleanedMainSteps.length === 0) {
      showToast('Pridaj aspoň jednu ingredienciu a jeden krok postupu pre hlavnú zložku.');
      return;
    }

    const structuredIngredients = {
      main: cleanedMainIngs,
      side: cleanedSideIngs
    };

    const structuredSteps = {
      main: cleanedMainSteps,
      side: cleanedSideSteps
    };

    const finalTags =
      recipeData.filterTags && recipeData.filterTags.length > 0
        ? recipeData.filterTags
        : detectSmartTagsFromIngredients(structuredIngredients);

    const finalRecipe = {
      ...recipeData,
      ingredients: structuredIngredients,
      steps: structuredSteps,
      filterTags: finalTags,
      createdAt: recipeData.createdAt || new Date().toISOString()
    };

    setRecipes((prev) => {
      let updated = [...prev];
      if (finalRecipe.isRecipeOfTheWeek) {
        updated = updated.map((r) => ({ ...r, isRecipeOfTheWeek: false }));
      }

      if (finalRecipe.id) {
        updated = updated.map((r) => (r.id === finalRecipe.id ? finalRecipe : r));
        showToast('Recept bol úspešne upravený!');
      } else {
        finalRecipe.id = `rec-${Date.now()}`;
        updated = [finalRecipe, ...updated];
        showToast('Nový recept bol pridaný do databázy!');
      }
      return updated;
    });

    setEditingRecipe(null);
  };

  const handleDeleteRecipe = (recipeId) => {
    setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    if (selectedRecipeId === recipeId) setSelectedRecipeId(null);
    showToast('Recept bol odstránený.');
  };

  const handleResetDemoData = () => {
    setRecipes(INITIAL_RECIPES);
    setLikedIds(['rec-2', 'rec-5', 'rec-8']);
    setSelectedSmartTags([]);
    setSearchQuery('');
    setSelectedCategory('Všetky');
    showToast('Tvoja databáza obľúbených receptov bola obnovená.');
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(recipes, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'moja-kucharka-databaza.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Databáza bola exportovaná do JSON súboru.');
  };

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) || null,
    [recipes, selectedRecipeId]
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-800 font-sans selection:bg-amber-200 selection:text-stone-900 flex flex-col">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-stone-900 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 animate-bounce">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {isAdmin && (
        <div className="bg-amber-600 text-white px-4 py-2 text-xs sm:text-sm">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-medium">
              <Unlock className="w-4 h-4" />
              <span>Admin režim je aktívny – môžeš pridávať, upravovať a mazať recepty.</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={openNewRecipeModal}
                className="bg-white text-amber-800 hover:bg-amber-50 px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition shadow-sm"
              >
                <Plus className="w-4 h-4" /> Pridať recept
              </button>
              <button
                onClick={handleExportJSON}
                title="Stiahnuť dáta vo formáte JSON (pripravené pre Supabase)"
                className="bg-amber-700 hover:bg-amber-800 text-white px-2.5 py-1 rounded-lg flex items-center gap-1 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export JSON</span>
              </button>
              <button
                onClick={handleResetDemoData}
                title="Obnoviť pôvodné ukážkové recepty"
                className="bg-amber-700 hover:bg-amber-800 text-white px-2.5 py-1 rounded-lg flex items-center gap-1 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset dát</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            <button
              onClick={() => {
                setActiveTab('domov');
                setSelectedRecipeId(null);
              }}
              className="flex items-center gap-3 text-left group focus:outline-none"
            >
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
                <svg
                  viewBox="0 0 24 24"
                  className="w-6 h-6 fill-none stroke-current"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" />
                  <line x1="6" y1="17" x2="18" y2="17" />
                </svg>
              </div>
              <div>
                <span className="block text-lg sm:text-xl font-extrabold tracking-tight text-stone-900">
                  Moja <span className="text-amber-600">Kuchárka</span>
                </span>
                <span className="hidden sm:block text-[11px] text-stone-400 font-medium tracking-wider uppercase">
                  Databáza receptov
                </span>
              </div>
            </button>

            <nav className="hidden md:flex items-center gap-1 bg-stone-100/80 p-1.5 rounded-2xl border border-stone-200/60">
              {[
                { id: 'domov', label: 'Domov' },
                { id: 'recepty', label: `Recepty (${recipes.length})` },
                { id: 'tipy', label: 'Tipy a triky' },
                { id: 'blog', label: 'Blog' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSelectedRecipeId(null);
                  }}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                    activeTab === tab.id
                      ? 'bg-white text-amber-700 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  onClick={openNewRecipeModal}
                  className="hidden sm:flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 rounded-xl text-sm font-semibold transition shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Pridať</span>
                </button>
              )}
              <button
                onClick={() => setIsAdmin((prev) => !prev)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border transition ${
                  isAdmin
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                }`}
              >
                {isAdmin ? <Unlock className="w-4 h-4 text-amber-600" /> : <Lock className="w-4 h-4" />}
                <span className="hidden sm:inline">{isAdmin ? 'Admin ZAP' : 'Admin režim'}</span>
              </button>
            </div>
          </div>

          <div className="flex md:hidden items-center justify-between gap-1 pb-3 overflow-x-auto">
            {[
              { id: 'domov', label: 'Domov' },
              { id: 'recepty', label: `Recepty (${recipes.length})` },
              { id: 'tipy', label: 'Tipy a triky' },
              { id: 'blog', label: 'Blog' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSelectedRecipeId(null);
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  activeTab === tab.id
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'domov' && (
          <div className="space-y-12">
            {recipeOfTheWeek && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-amber-100 text-amber-700 rounded-xl">
                      <Sparkles className="w-5 h-5" />
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold text-stone-900">Recept týždňa</h2>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-100/80 px-3 py-1 rounded-full">
                    Odporúčame vyskúšať
                  </span>
                </div>

                <div
                  onClick={() => setSelectedRecipeId(recipeOfTheWeek.id)}
                  className="group cursor-pointer bg-white rounded-3xl overflow-hidden border border-stone-200/80 shadow-sm hover:shadow-xl transition-all duration-300 grid grid-cols-1 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7 relative h-72 sm:h-96 lg:h-[430px] overflow-hidden">
                    <img
                      src={recipeOfTheWeek.coverImage}
                      alt={recipeOfTheWeek.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-4 left-4 flex gap-2">
                      <span className="bg-amber-600 text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow-md">
                        ★ Recept týždňa
                      </span>
                      <span className="bg-white/95 backdrop-blur-xs text-stone-800 text-xs font-semibold px-3 py-1.5 rounded-full shadow-sm">
                        {recipeOfTheWeek.category}
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between bg-gradient-to-br from-white to-amber-50/40">
                    <div>
                      <div className="flex items-center gap-4 text-sm text-stone-500 mb-4">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Clock className="w-4 h-4 text-amber-600" />
                          {recipeOfTheWeek.prepTime} min
                        </span>
                        <span className="flex items-center gap-1.5 font-medium">
                          <Flame className="w-4 h-4 text-orange-500" />
                          {recipeOfTheWeek.difficulty}
                        </span>
                        <span className="flex items-center gap-1.5 font-medium">
                          <Users className="w-4 h-4 text-stone-400" />
                          {recipeOfTheWeek.servings} porcie
                        </span>
                      </div>

                      <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 leading-tight mb-4 group-hover:text-amber-700 transition-colors">
                        {recipeOfTheWeek.title}
                      </h1>

                      <p className="text-stone-600 leading-relaxed mb-6 line-clamp-3">
                        {recipeOfTheWeek.description}
                      </p>

                      <div className="mb-6">
                        <p className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">
                          Hlavné suroviny:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {getRecipeEffectiveTags(recipeOfTheWeek).map((tagId) => {
                            const tagObj = ALL_SMART_TAGS.find((t) => t.id === tagId);
                            if (!tagObj) return null;
                            return (
                              <span
                                key={tagId}
                                className="text-xs bg-amber-100/70 text-amber-900 px-2.5 py-1 rounded-lg font-semibold"
                              >
                                {tagObj.label}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-stone-200/70">
                      <span className="inline-flex items-center gap-2 bg-stone-900 group-hover:bg-amber-600 text-white px-5 py-3 rounded-xl font-semibold text-sm transition-colors">
                        Otvoriť recept
                        <ChevronRight className="w-4 h-4" />
                      </span>

                      <button
                        onClick={(e) => handleToggleLike(e, recipeOfTheWeek.id)}
                        className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl border font-semibold text-sm transition ${
                          likedIds.includes(recipeOfTheWeek.id)
                            ? 'bg-rose-50 border-rose-200 text-rose-600'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            likedIds.includes(recipeOfTheWeek.id) ? 'fill-rose-500 text-rose-500' : ''
                          }`}
                        />
                        <span>{recipeOfTheWeek.likes}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {latestRecipe && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <span className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                    <ChefHat className="w-5 h-5" />
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-stone-900">Najnovší pridaný recept</h2>
                </div>

                <div
                  onClick={() => setSelectedRecipeId(latestRecipe.id)}
                  className="group cursor-pointer bg-white rounded-2xl p-4 sm:p-6 border border-stone-200/80 shadow-xs hover:shadow-md transition flex flex-col sm:flex-row items-center gap-6"
                >
                  <div className="w-full sm:w-64 h-48 rounded-xl overflow-hidden shrink-0 relative">
                    <img
                      src={latestRecipe.coverImage}
                      alt={latestRecipe.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2.5 left-2.5 bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-xs">
                      NOVINKA
                    </span>
                  </div>

                  <div className="flex-1 w-full">
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-stone-500 mb-2">
                      <span className="text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md">
                        {latestRecipe.category}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {latestRecipe.prepTime} min
                      </span>
                      <span className="flex items-center gap-1">
                        <Utensils className="w-3.5 h-3.5" /> {getAllIngredients(latestRecipe).length} ingrediencií
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-stone-900 group-hover:text-amber-700 transition-colors mb-2">
                      {latestRecipe.title}
                    </h3>
                    <p className="text-stone-600 text-sm line-clamp-2 mb-4">{latestRecipe.description}</p>

                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-amber-700 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                        Zobraziť postup <ChevronRight className="w-4 h-4" />
                      </span>
                      <span className="text-xs text-stone-400">
                        Pridané: {new Date(latestRecipe.createdAt).toLocaleDateString('sk-SK')}
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section>
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-rose-100 text-rose-600 rounded-xl">
                    <Heart className="w-5 h-5 fill-rose-600" />
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-stone-900">Najobľúbenejšie recepty</h2>
                </div>
                <button
                  onClick={() => setActiveTab('recepty')}
                  className="text-sm font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1"
                >
                  Všetky recepty <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {popularRecipes.map((rec) => (
                  <RecipeCard
                    key={rec.id}
                    recipe={rec}
                    isLiked={likedIds.includes(rec.id)}
                    isAdmin={isAdmin}
                    onSelect={() => setSelectedRecipeId(rec.id)}
                    onToggleLike={(e) => handleToggleLike(e, rec.id)}
                    onEdit={(e) => {
                      e.stopPropagation();
                      setEditingRecipe(rec);
                    }}
                    onDelete={(e) => {
                      e.stopPropagation();
                      handleDeleteRecipe(rec.id);
                    }}
                  />
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'recepty' && (
          <div className="space-y-8">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                    Databáza receptov
                  </h1>
                  <p className="text-stone-500 text-sm mt-1">
                    Naklikaj si hlavné suroviny, z ktorých chceš variť – zobrazia sa len recepty, ktoré obsahujú všetky zvolené položky.
                  </p>
                </div>

                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Hľadať podľa názvu (napr. rezeň, segedín)..."
                    className="w-full pl-10 pr-9 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition ${
                      selectedCategory === cat
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="pt-5 border-t border-stone-100 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-amber-100 text-amber-700 rounded-lg">
                      <Filter className="w-4 h-4" />
                    </span>
                    <div>
                      <span className="text-sm font-extrabold text-stone-900">
                        Smart Filter hlavných surovín
                      </span>
                      <span className="hidden sm:inline text-xs text-stone-400 ml-2">
                        (bez soli, korenia, byliniek či oleja)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {selectedSmartTags.length > 0 && (
                      <>
                        <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                          Zvolené: {selectedSmartTags.length} • Nájdené recepty: {filteredRecipes.length}
                        </span>
                        <button
                          onClick={() => setSelectedSmartTags([])}
                          className="text-xs text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Zrušiť výber
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {SMART_FILTER_GROUPS.map((group) => (
                    <div
                      key={group.id}
                      className="bg-stone-50/90 rounded-2xl p-4 border border-stone-200/70 space-y-2.5"
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-stone-500">
                        <span className="text-base">{group.emoji}</span>
                        <span>{group.title}</span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {group.items.map((item) => {
                          const isSelected = selectedSmartTags.includes(item.id);
                          const count = tagCounts[item.id] || 0;
                          return (
                            <button
                              key={item.id}
                              onClick={() => toggleSmartTagFilter(item.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
                                isSelected
                                  ? 'bg-amber-600 border-amber-600 text-white shadow-xs'
                                  : count === 0
                                  ? 'bg-white/60 border-stone-200/60 text-stone-400 hover:border-stone-300'
                                  : 'bg-white border-stone-200 text-stone-700 hover:border-amber-400 hover:text-amber-800'
                              }`}
                            >
                              {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                              <span>{item.label}</span>
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                                  isSelected
                                    ? 'bg-amber-700 text-amber-100'
                                    : 'bg-stone-100 text-stone-500'
                                }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm text-stone-600 font-medium">
                    Nájdené recepty: <strong className="text-stone-900 text-base">{filteredRecipes.length}</strong>
                  </p>
                  {selectedSmartTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 ml-1">
                      <span className="text-xs text-stone-400">pre kombináciu:</span>
                      {selectedSmartTags.map((tId) => {
                        const tagObj = ALL_SMART_TAGS.find((t) => t.id === tId);
                        if (!tagObj) return null;
                        return (
                          <span
                            key={tId}
                            onClick={() => toggleSmartTagFilter(tId)}
                            className="cursor-pointer inline-flex items-center gap-1 text-xs font-bold bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full hover:bg-amber-200 transition"
                          >
                            {tagObj.label} <X className="w-3 h-3" />
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                {isAdmin && (
                  <button
                    onClick={openNewRecipeModal}
                    className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition"
                  >
                    <Plus className="w-4 h-4" /> Nový recept
                  </button>
                )}
              </div>

              {filteredRecipes.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-stone-200/80">
                  <div className="w-16 h-16 bg-stone-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-stone-400">
                    <Search className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-stone-900 mb-1">
                    Pre túto kombináciu surovín zatiaľ nemáme recept
                  </h3>
                  <p className="text-stone-500 text-sm max-w-md mx-auto mb-5">
                    Skús odobrať niektorú zo zvolených surovín v Smart Filtri alebo zmeň kategóriu jedla.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('Všetky');
                      setSelectedSmartTags([]);
                    }}
                    className="bg-stone-900 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-stone-800 transition"
                  >
                    Vymazať všetky filtre
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredRecipes.map((rec) => (
                    <RecipeCard
                      key={rec.id}
                      recipe={rec}
                      isLiked={likedIds.includes(rec.id)}
                      isAdmin={isAdmin}
                      onSelect={() => setSelectedRecipeId(rec.id)}
                      onToggleLike={(e) => handleToggleLike(e, rec.id)}
                      onEdit={(e) => {
                        e.stopPropagation();
                        setEditingRecipe(rec);
                      }}
                      onDelete={(e) => {
                        e.stopPropagation();
                        handleDeleteRecipe(rec.id);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'tipy' && (
          <PlaceholderSection
            icon={<Lightbulb className="w-10 h-10 text-amber-600" />}
            title="Tipy a triky v kuchyni"
            subtitle="Túto sekciu pre teba práve pripravujeme. Čoskoro tu nájdeš overené kuchárske rady, ako zachrániť presolenú polievku, ako správne nabrúsiť nože či ako skladovať bylinky."
            onBack={() => setActiveTab('recepty')}
          />
        )}

        {activeTab === 'blog' && (
          <PlaceholderSection
            icon={<BookOpen className="w-10 h-10 text-amber-600" />}
            title="Kulinársky Blog"
            subtitle="Stránka blogu je momentálne prázdna – čoskoro tu pribudnú články o sezónnych surovinách, recenzie kuchynského vybavenia a príbehy spoza sporáka."
            onBack={() => setActiveTab('recepty')}
          />
        )}
      </main>

      <footer className="bg-white border-t border-stone-200/80 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-stone-500">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-amber-600" />
            <span className="font-bold text-stone-800">Moja Kuchárka</span>
            <span>• Databáza receptov</span>
          </div>
          <div>Pripravené na napojenie na Supabase & Vercel</div>
        </div>
      </footer>

      {selectedRecipe && (
        <RecipeDetailModal
          recipe={selectedRecipe}
          isLiked={likedIds.includes(selectedRecipe.id)}
          isAdmin={isAdmin}
          onClose={() => setSelectedRecipeId(null)}
          onToggleLike={(e) => handleToggleLike(e, selectedRecipe.id)}
          onEdit={() => {
            const toEdit = selectedRecipe;
            setSelectedRecipeId(null);
            setEditingRecipe(toEdit);
          }}
          onDelete={() => handleDeleteRecipe(selectedRecipe.id)}
          onOpenLightbox={(url) => setLightboxImage(url)}
        />
      )}

      {editingRecipe && (
        <RecipeEditorModal
          initialRecipe={editingRecipe}
          onClose={() => setEditingRecipe(null)}
          onSave={handleSaveRecipe}
        />
      )}

      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            onClick={() => setLightboxImage(null)}
            className="absolute top-5 right-5 bg-white/10 hover:bg-white/20 text-white p-2.5 rounded-full"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Detail postupu"
            className="max-w-full max-h-[90vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}

function RecipeCard({ recipe, isLiked, isAdmin, onSelect, onToggleLike, onEdit, onDelete }) {
  const effectiveTags =
    Array.isArray(recipe.filterTags) && recipe.filterTags.length > 0
      ? recipe.filterTags
      : detectSmartTagsFromIngredients(recipe.ingredients);

  return (
    <div
      onClick={onSelect}
      className="group cursor-pointer bg-white rounded-2xl overflow-hidden border border-stone-200/80 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
    >
      <div>
        <div className="relative h-52 overflow-hidden">
          <img
            src={recipe.coverImage}
            alt={recipe.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <span className="bg-white/95 backdrop-blur-xs text-stone-800 text-xs font-bold px-2.5 py-1 rounded-lg shadow-xs">
              {recipe.category}
            </span>
            {recipe.isRecipeOfTheWeek && (
              <span className="bg-amber-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow-xs">
                ★ Týždňa
              </span>
            )}
          </div>

          <button
            onClick={onToggleLike}
            className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-xs shadow-xs transition ${
              isLiked
                ? 'bg-rose-500 text-white'
                : 'bg-white/90 text-stone-600 hover:text-rose-500'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-white' : ''}`} />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-3 text-xs text-stone-500 font-medium mb-2">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" /> {recipe.prepTime} min
            </span>
            <span>•</span>
            <span>{recipe.difficulty}</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> {recipe.likes}
            </span>
          </div>

          <h3 className="text-lg font-bold text-stone-900 group-hover:text-amber-700 transition-colors line-clamp-2 mb-2">
            {recipe.title}
          </h3>

          <p className="text-stone-500 text-xs line-clamp-2 mb-4">{recipe.description}</p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1 overflow-hidden max-h-6">
          {effectiveTags.slice(0, 3).map((tagId) => {
            const tagObj = ALL_SMART_TAGS.find((t) => t.id === tagId);
            if (!tagObj) return null;
            return (
              <span
                key={tagId}
                className="text-[11px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md font-medium"
              >
                {tagObj.label}
              </span>
            );
          })}
          {effectiveTags.length > 3 && (
            <span className="text-[11px] text-stone-400 font-medium">
              +{effectiveTags.length - 3}
            </span>
          )}
        </div>

        {isAdmin && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onEdit}
              title="Upraviť recept"
              className="p-1.5 text-stone-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              onClick={onDelete}
              title="Vymazať recept"
              className="p-1.5 text-stone-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function PlaceholderSection({ icon, title, subtitle, onBack }) {
  return (
    <div className="bg-white rounded-3xl p-10 sm:p-16 text-center border border-stone-200/80 shadow-xs max-w-2xl mx-auto my-8">
      <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-amber-100">
        {icon}
      </div>
      <span className="inline-block text-xs font-bold uppercase tracking-widest text-amber-700 bg-amber-100/70 px-3 py-1 rounded-full mb-3">
        Pripravujeme
      </span>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-3">{title}</h1>
      <p className="text-stone-500 leading-relaxed mb-8">{subtitle}</p>
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 bg-stone-900 hover:bg-amber-600 text-white px-6 py-3 rounded-xl font-semibold text-sm transition"
      >
        Prejsť na databázu receptov
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

function RecipeDetailModal({
  recipe,
  isLiked,
  isAdmin,
  onClose,
  onToggleLike,
  onEdit,
  onDelete,
  onOpenLightbox
}) {
  const [servings, setServings] = useState(recipe.servings || 4);
  const [checkedIngredients, setCheckedIngredients] = useState({});

  const ratio = servings / (recipe.servings || 1);

  const mainIngredients = Array.isArray(recipe.ingredients)
    ? recipe.ingredients
    : recipe.ingredients?.main || [];
  const sideIngredients = Array.isArray(recipe.ingredients)
    ? []
    : recipe.ingredients?.side || [];

  const mainSteps = Array.isArray(recipe.steps) ? recipe.steps : recipe.steps?.main || [];
  const sideSteps = Array.isArray(recipe.steps) ? [] : recipe.steps?.side || [];

  const hasSideSection = sideIngredients.length > 0 || sideSteps.length > 0;

  const toggleIngredientCheck = (id) => {
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const formatAmount = (amount) => {
    if (!amount) return '';
    const val = amount * ratio;
    return Number.isInteger(val) ? val : val.toFixed(1).replace('.0', '');
  };

  const renderIngredientList = (items) => (
    <ul className="space-y-2.5">
      {items.map((ing) => {
        const isChecked = !!checkedIngredients[ing.id];
        return (
          <li
            key={ing.id}
            onClick={() => toggleIngredientCheck(ing.id)}
            className={`cursor-pointer flex items-center gap-3 p-2.5 rounded-xl transition ${
              isChecked
                ? 'bg-white/50 text-stone-400 line-through'
                : 'bg-white text-stone-800 shadow-2xs hover:bg-amber-100/40'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                isChecked
                  ? 'bg-emerald-500 border-emerald-500 text-white'
                  : 'border-stone-300'
              }`}
            >
              {isChecked && <Check className="w-3.5 h-3.5" />}
            </div>
            <span className="text-sm font-medium">
              {ing.amount ? (
                <strong className="font-bold text-amber-800 mr-1.5">
                  {formatAmount(ing.amount)} {ing.unit}
                </strong>
              ) : null}
              {ing.name}
            </span>
          </li>
        );
      })}
    </ul>
  );

  const renderStepsList = (stepsList, badgePrefix = '') => (
    <div className="space-y-5">
      {stepsList.map((step, index) => (
        <div
          key={step.id}
          className="bg-stone-50 rounded-2xl p-5 border border-stone-200/80 space-y-4"
        >
          <div className="flex items-start gap-3.5">
            <span className="px-2.5 h-8 rounded-xl bg-amber-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
              {badgePrefix ? `${badgePrefix} ${index + 1}` : index + 1}
            </span>
            <p className="text-stone-700 leading-relaxed text-sm sm:text-base">
              {step.text}
            </p>
          </div>

          {step.photos && step.photos.length > 0 && (
            <div
              className={`grid gap-3 pt-1 ${
                step.photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {step.photos.map((photoUrl, pIdx) => (
                <div
                  key={pIdx}
                  onClick={() => onOpenLightbox(photoUrl)}
                  className="group relative rounded-xl overflow-hidden border border-stone-200 cursor-zoom-in h-48 sm:h-56"
                >
                  <img
                    src={photoUrl}
                    alt={`Krok ${index + 1} - foto ${pIdx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[11px] px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition">
                    Zväčšiť fotku
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 bg-stone-900/75 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 flex justify-center items-start">
      <div className="bg-white w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl border border-stone-200 my-4">
        <div className="relative h-64 sm:h-96">
          <img
            src={recipe.coverImage}
            alt={recipe.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

          <button
            onClick={onClose}
            className="absolute top-4 left-4 bg-white/95 hover:bg-white text-stone-900 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 shadow-md transition"
          >
            <ArrowLeft className="w-4 h-4" /> Späť
          </button>

          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              onClick={onToggleLike}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 shadow-md transition ${
                isLiked ? 'bg-rose-500 text-white' : 'bg-white/95 text-stone-800 hover:bg-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-white' : ''}`} />
              <span>{recipe.likes}</span>
            </button>

            {isAdmin && (
              <>
                <button
                  onClick={onEdit}
                  className="bg-amber-500 hover:bg-amber-600 text-white p-2.5 rounded-xl shadow-md transition"
                  title="Upraviť recept"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={onDelete}
                  className="bg-rose-600 hover:bg-rose-700 text-white p-2.5 rounded-xl shadow-md transition"
                  title="Vymazať recept"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          <div className="absolute bottom-6 left-6 right-6 text-white">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="bg-amber-600 text-xs font-bold px-3 py-1 rounded-full">
                {recipe.category}
              </span>
              <span className="bg-black/50 backdrop-blur-xs text-xs font-medium px-3 py-1 rounded-full flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {recipe.prepTime} min
              </span>
              <span className="bg-black/50 backdrop-blur-xs text-xs font-medium px-3 py-1 rounded-full flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" /> {recipe.difficulty}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">{recipe.title}</h1>
          </div>
        </div>

        <div className="p-6 sm:p-10 space-y-10">
          {recipe.description && (
            <p className="text-stone-600 text-base sm:text-lg leading-relaxed border-l-4 border-amber-500 pl-4">
              {recipe.description}
            </p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 bg-amber-50/60 rounded-2xl p-6 border border-amber-200/60 h-fit space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-stone-900">Ingrediencie</h2>
                <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-xl border border-amber-200">
                  <button
                    onClick={() => setServings((s) => Math.max(1, s - 1))}
                    className="w-6 h-6 rounded-lg bg-stone-100 hover:bg-amber-100 font-bold text-stone-700"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold text-stone-800 min-w-[60px] text-center">
                    {servings} {servings === 1 ? 'porcia' : servings < 5 ? 'porcie' : 'porcií'}
                  </span>
                  <button
                    onClick={() => setServings((s) => s + 1)}
                    className="w-6 h-6 rounded-lg bg-stone-100 hover:bg-amber-100 font-bold text-stone-700"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-600" />
                  Hlavná zložka
                </h3>
                {renderIngredientList(mainIngredients)}
              </div>

              {sideIngredients.length > 0 && (
                <div className="space-y-2.5 pt-4 border-t border-amber-200/80">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    Príloha
                  </h3>
                  {renderIngredientList(sideIngredients)}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-extrabold text-stone-900">
                    {hasSideSection ? 'Postup – Hlavná zložka' : 'Postup prípravy'}
                  </h2>
                  {hasSideSection && (
                    <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
                      Hlavná zložka
                    </span>
                  )}
                </div>
                {renderStepsList(mainSteps, hasSideSection ? 'H' : '')}
              </div>

              {sideSteps.length > 0 && (
                <div className="space-y-4 pt-6 border-t border-stone-200">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-extrabold text-stone-900">
                      Postup – Príloha
                    </h2>
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
                      Príloha
                    </span>
                  </div>
                  {renderStepsList(sideSteps, 'P')}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecipeEditorModal({ initialRecipe, onClose, onSave }) {
  const normalizedInitialIngredients = Array.isArray(initialRecipe.ingredients)
    ? { main: initialRecipe.ingredients, side: [] }
    : {
        main:
          initialRecipe.ingredients?.main && initialRecipe.ingredients.main.length > 0
            ? initialRecipe.ingredients.main
            : [{ id: `ing-m-${Date.now()}`, amount: 200, unit: 'g', name: '' }],
        side: initialRecipe.ingredients?.side || []
      };

  const normalizedInitialSteps = Array.isArray(initialRecipe.steps)
    ? { main: initialRecipe.steps, side: [] }
    : {
        main:
          initialRecipe.steps?.main && initialRecipe.steps.main.length > 0
            ? initialRecipe.steps.main
            : [{ id: `step-m-${Date.now()}`, text: '', photos: [] }],
        side: initialRecipe.steps?.side || []
      };

  const [formData, setFormData] = useState(() => ({
    ...initialRecipe,
    ingredients: normalizedInitialIngredients,
    steps: normalizedInitialSteps,
    filterTags:
      initialRecipe.filterTags && initialRecipe.filterTags.length > 0
        ? initialRecipe.filterTags
        : detectSmartTagsFromIngredients(normalizedInitialIngredients)
  }));

  const [manualTagOverride, setManualTagOverride] = useState(
    Boolean(initialRecipe.id && initialRecipe.filterTags?.length > 0)
  );
  const [newPhotoInputs, setNewPhotoInputs] = useState({});

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    if (!manualTagOverride) {
      const autoDetected = detectSmartTagsFromIngredients(formData.ingredients);
      setFormData((prev) => ({ ...prev, filterTags: autoDetected }));
    }
  }, [formData.ingredients, manualTagOverride]);

  const toggleFormFilterTag = (tagId) => {
    setManualTagOverride(true);
    setFormData((prev) => {
      const current = prev.filterTags || [];
      const exists = current.includes(tagId);
      return {
        ...prev,
        filterTags: exists ? current.filter((t) => t !== tagId) : [...current, tagId]
      };
    });
  };

  const handleAutoDetectClick = () => {
    setManualTagOverride(false);
    const autoDetected = detectSmartTagsFromIngredients(formData.ingredients);
    setFormData((prev) => ({ ...prev, filterTags: autoDetected }));
  };

  const handleFileUpload = (file, callback) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 900;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const addIngredient = (section = 'main') => {
    setFormData((prev) => ({
      ...prev,
      ingredients: {
        ...prev.ingredients,
        [section]: [
          ...(prev.ingredients[section] || []),
          { id: `ing-${section}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, amount: 100, unit: 'g', name: '' }
        ]
      }
    }));
  };

  const updateIngredient = (section, id, key, val) => {
    setFormData((prev) => ({
      ...prev,
      ingredients: {
        ...prev.ingredients,
        [section]: (prev.ingredients[section] || []).map((i) =>
          i.id === id ? { ...i, [key]: val } : i
        )
      }
    }));
  };

  const removeIngredient = (section, id) => {
    setFormData((prev) => ({
      ...prev,
      ingredients: {
        ...prev.ingredients,
        [section]: (prev.ingredients[section] || []).filter((i) => i.id !== id)
      }
    }));
  };

  const addStep = (section = 'main') => {
    setFormData((prev) => ({
      ...prev,
      steps: {
        ...prev.steps,
        [section]: [
          ...(prev.steps[section] || []),
          { id: `step-${section}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: '', photos: [] }
        ]
      }
    }));
  };

  const updateStepText = (section, id, text) => {
    setFormData((prev) => ({
      ...prev,
      steps: {
        ...prev.steps,
        [section]: (prev.steps[section] || []).map((s) => (s.id === id ? { ...s, text } : s))
      }
    }));
  };

  const addPhotoToStep = (section, stepId, url) => {
    if (!url || !url.trim()) return;
    setFormData((prev) => ({
      ...prev,
      steps: {
        ...prev.steps,
        [section]: (prev.steps[section] || []).map((s) =>
          s.id === stepId ? { ...s, photos: [...(s.photos || []), url.trim()] } : s
        )
      }
    }));
    setNewPhotoInputs((prev) => ({ ...prev, [stepId]: '' }));
  };

  const removePhotoFromStep = (section, stepId, photoIdx) => {
    setFormData((prev) => ({
      ...prev,
      steps: {
        ...prev.steps,
        [section]: (prev.steps[section] || []).map((s) =>
          s.id === stepId
            ? { ...s, photos: s.photos.filter((_, idx) => idx !== photoIdx) }
            : s
        )
      }
    }));
  };

  const removeStep = (section, id) => {
    setFormData((prev) => ({
      ...prev,
      steps: {
        ...prev.steps,
        [section]: (prev.steps[section] || []).filter((s) => s.id !== id)
      }
    }));
  };

  const renderIngredientEditorBlock = (section, title, accentClass, allowEmpty = false) => {
    const list = formData.ingredients[section] || [];
    return (
      <div className="space-y-2.5 bg-stone-50/80 p-4 rounded-2xl border border-stone-200/80">
        <div className="flex items-center justify-between">
          <span className={`text-xs font-extrabold uppercase tracking-wider ${accentClass}`}>
            {title}
          </span>
          <button
            type="button"
            onClick={() => addIngredient(section)}
            className="text-xs font-bold bg-stone-900 text-white px-3 py-1.5 rounded-lg hover:bg-stone-800 inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Pridať surovinu
          </button>
        </div>

        {list.length === 0 && allowEmpty ? (
          <p className="text-xs text-stone-400 italic py-1">
            Žiadne suroviny pre prílohu (ak recept nemá prílohu, nechaj prázdne).
          </p>
        ) : (
          <div className="space-y-2">
            {list.map((ing) => (
              <div key={ing.id} className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  value={ing.amount}
                  onChange={(e) => updateIngredient(section, ing.id, 'amount', Number(e.target.value))}
                  placeholder="Množstvo"
                  className="w-20 sm:w-24 px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm"
                />
                <select
                  value={ing.unit}
                  onChange={(e) => updateIngredient(section, ing.id, 'unit', e.target.value)}
                  className="w-20 sm:w-24 px-2 py-2 bg-white border border-stone-200 rounded-xl text-sm"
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
                  onChange={(e) => updateIngredient(section, ing.id, 'name', e.target.value)}
                  placeholder={
                    section === 'side'
                      ? 'Názov suroviny prílohy (napr. zemiaky, ryža...)'
                      : 'Názov suroviny (napr. kuracie prsia, múka...)'
                  }
                  className="flex-1 px-3 py-2 bg-white border border-stone-200 rounded-xl text-sm"
                />
                {(allowEmpty || list.length > 1) && (
                  <button
                    type="button"
                    onClick={() => removeIngredient(section, ing.id)}
                    className="p-2 text-stone-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderStepsEditorBlock = (section, title, badgeClass, allowEmpty = false) => {
    const list = formData.steps[section] || [];
    return (
      <div className="space-y-3 bg-stone-50/70 p-4 rounded-2xl border border-stone-200/80">
        <div className="flex items-center justify-between">
          <span className={`text-xs font-extrabold uppercase tracking-wider ${badgeClass}`}>
            {title}
          </span>
          <button
            type="button"
            onClick={() => addStep(section)}
            className="text-xs font-bold bg-amber-600 text-white px-3 py-1.5 rounded-lg hover:bg-amber-700 inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Pridať krok
          </button>
        </div>

        {list.length === 0 && allowEmpty ? (
          <p className="text-xs text-stone-400 italic py-1">
            Žiadne kroky postupu pre prílohu.
          </p>
        ) : (
          <div className="space-y-4">
            {list.map((step, idx) => (
              <div
                key={step.id}
                className="bg-white p-4 rounded-2xl border border-stone-200 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                    Krok {idx + 1}
                  </span>
                  {(allowEmpty || list.length > 1) && (
                    <button
                      type="button"
                      onClick={() => removeStep(section, step.id)}
                      className="text-xs text-rose-600 hover:underline flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Odstrániť krok
                    </button>
                  )}
                </div>

                <textarea
                  rows={2}
                  value={step.text}
                  onChange={(e) => updateStepText(section, step.id, e.target.value)}
                  placeholder="Popíš, čo treba v tomto kroku urobiť..."
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:border-amber-500"
                />

                {step.photos && step.photos.length > 0 && (
                  <div className="flex flex-wrap gap-2.5">
                    {step.photos.map((photo, pIdx) => (
                      <div
                        key={pIdx}
                        className="relative group w-24 h-20 rounded-xl overflow-hidden border border-stone-300"
                      >
                        <img src={photo} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removePhotoFromStep(section, step.id, pIdx)}
                          className="absolute top-1 right-1 bg-rose-600 text-white p-1 rounded-md opacity-90 hover:opacity-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="cursor-pointer bg-stone-50 hover:bg-stone-100 border border-stone-300 px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-amber-600" />
                    + Nahrať fotku ku kroku
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], (url) =>
                          addPhotoToStep(section, step.id, url)
                        )
                      }
                    />
                  </label>

                  <div className="flex-1 flex items-center gap-1.5 min-w-[200px]">
                    <input
                      type="text"
                      value={newPhotoInputs[step.id] || ''}
                      onChange={(e) =>
                        setNewPhotoInputs((prev) => ({ ...prev, [step.id]: e.target.value }))
                      }
                      placeholder="Alebo vlož URL obrázka..."
                      className="flex-1 px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => addPhotoToStep(section, step.id, newPhotoInputs[step.id])}
                      className="bg-stone-200 hover:bg-stone-300 text-stone-800 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                    >
                      Pridať URL
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/70 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 flex justify-center items-start">
      <div className="bg-white w-full max-w-4xl rounded-3xl overflow-hidden shadow-2xl border border-stone-200 my-4">
        <div className="px-6 py-4 bg-stone-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ChefHat className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold">
              {formData.id ? 'Upraviť recept' : 'Pridať nový recept'}
            </h2>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-white p-1">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-8 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                Názov receptu *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="Napr. Domáca sviečková na smotane"
                className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                Kategória
              </label>
              <select
                value={formData.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium focus:outline-none focus:border-amber-500"
              >
                {CATEGORIES.filter((c) => c !== 'Všetky').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                  Čas (min)
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.prepTime}
                  onChange={(e) => updateField('prepTime', Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                  Porcie
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.servings}
                  onChange={(e) => updateField('servings', Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                  Náročnosť
                </label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => updateField('difficulty', e.target.value)}
                  className="w-full px-2.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                Krátky popis receptu
              </label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Pár viet, ktoré navnadia na varenie..."
                className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="md:col-span-2 bg-stone-50 p-4 rounded-2xl border border-stone-200">
              <label className="block text-xs font-bold uppercase text-stone-500 mb-2">
                Hlavná fotografia receptu
              </label>
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <img
                  src={formData.coverImage}
                  alt="Náhľad"
                  className="w-full sm:w-36 h-24 object-cover rounded-xl border border-stone-200 bg-white shrink-0"
                />
                <div className="flex-1 w-full space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer bg-white hover:bg-stone-100 border border-stone-300 px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-amber-600" />
                      Nahrať fotku z PC
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files?.[0], (url) =>
                            updateField('coverImage', url)
                          )
                        }
                      />
                    </label>
                    <span className="text-xs text-stone-400 self-center">alebo vlož URL adresu:</span>
                  </div>
                  <input
                    type="text"
                    value={formData.coverImage}
                    onChange={(e) => updateField('coverImage', e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="inline-flex items-center gap-2.5 cursor-pointer bg-amber-50 border border-amber-200 px-4 py-2.5 rounded-xl">
                <input
                  type="checkbox"
                  checked={formData.isRecipeOfTheWeek}
                  onChange={(e) => updateField('isRecipeOfTheWeek', e.target.checked)}
                  className="w-4 h-4 accent-amber-600"
                />
                <span className="text-sm font-bold text-amber-900">
                  Nastaviť tento recept ako „Recept týždňa“ na hlavnej stránke
                </span>
              </label>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-stone-200">
            <h3 className="text-base font-extrabold text-stone-900">Zoznam ingrediencií</h3>
            {renderIngredientEditorBlock('main', 'Hlavná zložka', 'text-amber-800', false)}
            {renderIngredientEditorBlock('side', 'Príloha (voliteľné)', 'text-emerald-800', true)}
          </div>

          <div className="space-y-3 pt-4 border-t border-stone-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                  <span>Hlavné suroviny pre Smart Filter</span>
                  <span className="text-[11px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                    {manualTagOverride ? 'Manuálny výber' : 'Auto-detekcia zapnutá'}
                  </span>
                </h3>
                <p className="text-xs text-stone-500">
                  Rozpoznávajú sa automaticky zo surovín vyššie (hlavná zložka aj príloha), ale môžeš ich kedykoľvek upraviť kliknutím.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoDetectClick}
                className="text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-700 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition"
              >
                <Wand2 className="w-3.5 h-3.5 text-amber-600" /> Rozpoznať zo surovín
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-stone-50 p-4 rounded-2xl border border-stone-200">
              {SMART_FILTER_GROUPS.map((group) => (
                <div key={group.id} className="space-y-1.5">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    {group.emoji} {group.title}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((item) => {
                      const checked = (formData.filterTags || []).includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleFormFilterTag(item.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                            checked
                              ? 'bg-amber-600 border-amber-600 text-white'
                              : 'bg-white border-stone-200 text-stone-600 hover:border-amber-400'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-stone-200">
            <div>
              <h3 className="text-base font-extrabold text-stone-900">
                Postup prípravy (s fotografiami ku krokom)
              </h3>
              <p className="text-xs text-stone-500">
                Rozdeľ postup na hlavnú zložku a prílohu; ku každému kroku môžeš pridať jednu alebo viacero fotografií.
              </p>
            </div>

            {renderStepsEditorBlock(
              'main',
              'Postup – Hlavná zložka',
              'text-amber-800',
              false
            )}

            {renderStepsEditorBlock(
              'side',
              'Postup – Príloha (voliteľné)',
              'text-emerald-800',
              true
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-200/70 transition"
          >
            Zrušiť
          </button>
          <button
            type="button"
            onClick={() => onSave(formData)}
            className="px-6 py-2.5 rounded-xl text-sm font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition"
          >
            Uložiť recept
          </button>
        </div>
      </div>
    </div>
  );
}