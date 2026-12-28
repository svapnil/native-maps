// Symbol layers for our own place names, styled per `kind`.
// Later layers win label collisions, so the most important kinds go last.
const FONT = ['Noto Sans Regular'];
const HALO = { 'text-halo-color': 'rgba(255,255,255,0.9)', 'text-halo-width': 1.5 };

const KINDS = [
  {
    kind: 'neighborhood', minzoom: 9.5,
    layout: { 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 9.5, 14, 13], 'text-transform': 'uppercase', 'text-letter-spacing': 0.08 },
    paint: { 'text-color': '#6f7378' },
  },
  {
    kind: 'water', minzoom: 7,
    layout: {
      'text-font': ['Noto Sans Italic'], 'text-size': 11.5, 'text-letter-spacing': 0.05,
      // keep the river-following angle from the source map
      'text-rotate': ['coalesce', ['get', 'angle'], 0], 'text-rotation-alignment': 'map',
    },
    paint: { 'text-color': '#3f7dc4', 'text-halo-color': 'rgba(170,218,255,0.6)' },
  },
  {
    kind: 'park', minzoom: 8,
    layout: { 'text-size': 12 },
    paint: { 'text-color': '#3c8a3f' },
  },
  {
    kind: 'town', minzoom: 4,
    layout: { 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 8.5, 5, 9, 6, 9.5, 8, 11, 12, 14] },
    paint: { 'text-color': '#3c4043' },
  },
  {
    kind: 'region', minzoom: 5,
    // keep source casing: "MERIOKE" is letter-spaced caps, "Metouac" a large plain label
    layout: {
      'text-size': ['interpolate', ['linear'], ['zoom'], 5, 10, 7, 12, 12, 17],
      'text-letter-spacing': [
        'case',
        ['!=', ['coalesce', ['get', 'angle'], 0], 0], 0.22,
        ['==', ['get', 'name'], ['upcase', ['get', 'name']]], 0.35,
        0.02
      ],
      'text-rotate': ['coalesce', ['get', 'angle'], 0],
      'text-rotation-alignment': 'map',
      'text-field': [
        'case',
        ['>=', ['index-of', '\n', ['get', 'name']], 0],
        ['format',
          ['slice', ['get', 'name'], 0, ['index-of', '\n', ['get', 'name']]],
          { 'font-scale': 1.0 },
          '\n', {},
          ['slice', ['get', 'name'], ['+', ['index-of', '\n', ['get', 'name']], 1]],
          { 'font-scale': 0.65 }
        ],
        ['get', 'name']
      ],
    },
    paint: { 'text-color': ['case', ['==', ['get', 'name'], ['upcase', ['get', 'name']]], '#7f8489', '#45484d'] },
  },
  {
    kind: 'city', minzoom: 4,
    layout: { 'text-size': [
      'interpolate', ['linear'], ['zoom'],
      4, ['case', ['==', ['get', 'name'], 'Matzouka\nΜατζούκα'], 8.5, 11],
      5, ['case', ['==', ['get', 'name'], 'Matzouka\nΜατζούκα'], 9, 12],
      6, ['case', ['==', ['get', 'name'], 'Matzouka\nΜατζούκα'], 9.5, 13],
      8, ['case', ['==', ['get', 'name'], 'Matzouka\nΜατζούκα'], 11, 15],
      12, ['case', ['==', ['get', 'name'], 'Matzouka\nΜατζούκα'], 14, 19]
    ] },
    paint: { 'text-color': '#202124' },
  },
];

export const LABEL_LAYER_IDS = KINDS.map((k) => `places-${k.kind}`);

// Cartographic hierarchy overrides.
// These affect rendering only, not the research database.
const PLACE_PRIORITY = {
  "Bdeóta Othúŋwe": { priority: -20, early: true },
  "Samar\nСамар": { priority: -20, early: true },
  "Gurvantes\nГурвантэс": { kind: 'town', priority: 0 },
  "Sainshand\nСайншанд": { kind: 'town', priority: 0 },
  "Dalanzadgad\nДаланзадгад": { kind: 'town', priority: 0 },
  "Mandalgovi\nМандалговь": { kind: 'town', priority: 0 },
  "Bayankhongor\nБаянхонгор": { kind: 'town', priority: 0 },
  "Altai\nАлтай": { kind: 'town', priority: 0 },
  "Hitcha": { kind: "town", priority: 0 },
  "Plơi Kơdưr": { kind: "town", priority: 0 },
  "Beṅgaḷūru\nಬೆಂಗಳೂರು": { kind: "city", priority: -30, early: true },
  "Tarihika": { kind: "town", priority: -20, early: true },
  "Haidarābād\nహైదరాబాద్\nحیدرآباد": { kind: "city", priority: -30, early: true },
  "Ceṉṉai\nசென்னை": { kind: "city", priority: -20, early: true },
  "Niineniiniicie": { kind: "city", priority: 0, early: true },
  "Matzouka\nΜατζούκα": { kind: "city", priority: 10, early: true },
  "Trapezounta\nΤραπεζούντα": { kind: "city", priority: -100, early: true },
  "T’amt’ra\nტამტრა\nTrebizond\nΤραπεζούντα": { kind: "city", priority: -100, early: true },
  "Trapezounta Τραπεζούντα T'amt'ra (ტამტრა)": { kind: "city", priority: -100, early: true },
  
  "Mparntwe": { priority: 0, early: true },
  "Tibooburra": { priority: 1, early: true },
  "Innamincka": { priority: 1, early: true },
  "Cunnamulla": { priority: 1, early: true },
  "Thargomindah": { priority: 1, early: true },
  "Bedourie": { priority: 1, early: true },
  "Quilpie": { priority: 1, early: true },
  "Boulia": { priority: 1, early: true },
  "Jundah": { priority: 1, early: true },
  "Windorah": { priority: 1, early: true },
  "Leɛyun ⵍⵄⵢⵓⵏ": { priority: 0, early: true },
  "Izmail\nІзмаїл": { priority: 1 },
  "Izyum\nІзюм": { priority: 1, early: true },
  "Unieča\nУнеча": { kind: 'town', priority: 3, early: true },
  "Navazybkaŭ\nНавазыбкаў": { kind: 'town', priority: 3, early: true },
  "Saue": { priority: 9 },
  "Viimsi": { priority: 9 },
  "Maardu": { priority: 9 },
  "Pärnu": { priority: 1 },
  "Narva": { priority: 1 },
  "Tartu": { priority: 0 },
  "Tallinn": { priority: 0 },
  "Kaunas": { priority: 0 },
  "Rīga": { priority: 0 },
  "Vilnius": { priority: 0 },
  "Miensk\nМенск": { priority: 0 },
  "Qeniṭra ⵇⵏⵉⵟⵔⴰ": { priority: 5 },
  "Temara ⵜⵎⴰⵔⴰ": { priority: 9 },
  "Aṛbaṭ\nⴰⵕⴱⴰⵟ": { priority: 0 },
  "Brovary\nБровари": { priority: 9 },
  "Kyiv\nКиїв\nקיעוו": { priority: 0 },
  "Sarısu\nСарысу": { priority: 0, early: true },
  "Sarıtau\nСарытау": { priority: 0, early: true },
  "Yuğarı Aktübä\nЮгары Актүбә": { priority: 9 },
  "Pokrau\nПокрау": { priority: 9 },
  "Níišoce Htą́wą": { priority: 0 },
  "Dópik'é": { priority: 9 },
  "Barlin": { priority: 0, early: true },
  "Püdstǫpomĕ": { priority: 9 },
  "Šotó htą́wą": { kind: 'city', priority: 0 },
  "Kwänlin": { priority: 1, early: true },
  "Sǫǫ̀mbak'è": { priority: 1, early: true },
  "To:giya:sdi: ᏙᎩᏯᏍᏗ": { priority: 2, early: true },
  "Aasamadinaansing- waaka'igan": { kind: 'town', priority: 8 }
};

const MAJOR_WATER_ZOOMS = {
  "Azaq deñizi": 4,
  "Azaq deñizi\nХы мыутӏэ": 4,
  "Εύξεινος Πόντος /": 3,
  "Tonle Sap": 5,
  "Gola Ûrmiyeyê": 5,
  "Laudoga": 4,
  "Änižjärv": 4,
  "Baigal dalay": 4,
  "Balqaş köli": 4,
  "Vaugedjärv": 5,
  "Lamˀin qəχ": 3,
  "Anishinaabewi-gichigami": 4,
  "Ininwewi-gichigami": 4,
  "Naadowewi-gichigami": 4,
  "Waabishkiigoo-gichigami": 4,
  "Sahtú": 4,
  "Tu Nedhé": 4,
  "Titiqaqa qucha": 4,
  "Thew Too-ak": 4,
  "Wînipêk ᐃᐧᓂᐯᐠ": 4,
  "Niigaani-gichigami": 4,
  "Niigaani-gichigami / Oniatarí:io": 4
};

export function addPlaceLabels(map, data) {
  const addNativeLayer = (layer) => {
    // HIDE_ATHABASCA_ALTERNATE
    if (layer.id === 'places-water') {
      layer = {
        ...layer,
        filter: [
          'all',
          layer.filter,
          ['!=', ['get', 'name'], 'Âðapâskâw']
        ]
      };
    }

    if (layer.id !== 'places-water') {
      return map.addLayer(layer);
    }

    const groups = [3, 4, 5];
    const names = Object.keys(MAJOR_WATER_ZOOMS);


    // Match complete names or the Latin first line.
    const matchNames = (keys) => [
      'any',
      ['in', ['get', 'name'], ['literal', keys]],
      ...keys.map(name => [
        '==',
        ['slice', ['get', 'name'], 0, name.length + 1],
        name + '\n'
      ])
    ];

    for (const z of groups) {
      const keys = names.filter(n => MAJOR_WATER_ZOOMS[n] === z);

      map.addLayer({
        ...layer,
        id: 'places-water-major-' + z,
        minzoom: z,
        filter: ['all', layer.filter, matchNames(keys)]
      });
    }

    // ORDINARY_WATER_THINNING
    const ordinaryWaterBaseFilter = [
      'all',
      layer.filter,
      ['!', matchNames(names)]
    ];

    const waterLimit = () => {
      const z = map.getZoom();
      if (z < 8) return 1;
      if (z < 9) return 2;
      return 4;
    };

    const waterFilter = (limit) => [
      'all',
      ordinaryWaterBaseFilter,
      ['<', ['get', 'waterVisibilityTier'], limit]
    ];

    let previousWaterLimit = waterLimit();

    map.addLayer({
      ...layer,
      filter: waterFilter(previousWaterLimit)
    });

    map.on('zoom', () => {
      const limit = waterLimit();

      if (limit === previousWaterLimit) return;
      if (!map.getLayer('places-water')) return;

      map.setFilter('places-water', waterFilter(limit));
      previousWaterLimit = limit;
    });
  };

  // Stable town sampling: no random changes while panning.
  const rankedData = {
    ...data,
    features: data.features.map((f) => {
      const name = f.properties.name || "";
    const regexOverride =
      /(?:^|\n)(Haidarābād|Hyderabad|హైదరాబాద్)(?:\n|$)/i.test(name)
        ? { kind: "city", priority: -20, early: true }
      : /(?:^|\n)(Sikindrābād|Secunderabad|సికింద్రాబాద్)(?:\n|$)/i.test(name)
        ? { kind: "city", priority: 2, early: true }
      : null;
    const override = PLACE_PRIORITY[name] ?? regexOverride;

      f = {
        ...f,
        properties: {
          ...f.properties,
          displayPriority: override?.priority ?? 5,
          displayKind: override?.kind ?? f.properties.kind
        }
      };

      if (
        f.properties.displayKind !== 'town' &&
        f.properties.displayKind !== 'water'
      ) return f;

      // Match Pleiku's visibility tier to Kon Tum.
      const tierReference = (name === "Plơi Kơdưr" || name === "Hitcha" || ["Altai\nАлтай", "Bayankhongor\nБаянхонгор", "Mandalgovi\nМандалговь", "Dalanzadgad\nДаланзадгад", "Sainshand\nСайншанд", "Gurvantes\nГурвантэс"].includes(name))
        ? (data.features.find(
            x => x.properties.name === ((name === "Hitcha" || ["Altai\nАлтай", "Bayankhongor\nБаянхонгор", "Mandalgovi\nМандалговь", "Dalanzadgad\nДаланзадгад", "Sainshand\nСайншанд", "Gurvantes\nГурвантэс"].includes(name)) ? "Hetou" : "Kon Tum")
          ) ?? f)
        : f;

      const key = JSON.stringify([
        tierReference.properties.name,
        tierReference.geometry.coordinates
      ]);

      let hash = 2166136261;
      for (let i = 0; i < key.length; i++) {
        hash = Math.imul(
          hash ^ key.charCodeAt(i), 16777619
        );
      }

      return {
        ...f,
        properties: {
          ...f.properties,
          waterVisibilityTier: (hash >>> 0) % 4,
          townVisibilityTier: override?.early ? 0 : (
      f.geometry.coordinates[1] >= 70 ? 0 :
      f.geometry.coordinates[1] >= 65 ? (hash >>> 0) % 2 :
      f.geometry.coordinates[1] >= 60 ? (hash >>> 0) % 4 :
      (hash >>> 0) % 16
    )
        }
      };
    })
  };

  map.addSource('places', {
    type: 'geojson',
    data: rankedData
  });

  const townLimit = () => {
    const z = map.getZoom();
    if (z < 4) return 0;
    if (z < 5) return 1;
    if (z < 6) return 4;
    if (z < 7) return 8;
    return 16;
  };

  const townFilter = (limit) => [
    'all',
    ['==', ['get', 'displayKind'], 'town'],
    ['<', ['get', 'townVisibilityTier'], limit]
  ];
  for (const { kind, minzoom, layout, paint } of KINDS) {
    addNativeLayer({
      id: `places-${kind}`,
      type: 'symbol',
      source: 'places',
      minzoom,
      filter: kind === 'town'
        ? townFilter(townLimit())
        : ['==', ['get', 'displayKind'], kind],
      layout: { 'text-field': ['get', 'name'], 'text-font': FONT, 'text-max-width': 8, 'text-padding': 2, 'symbol-sort-key': ['get', 'displayPriority'], ...layout },
      paint: { ...HALO, ...paint },
    });
  }

  let previousTownLimit = townLimit();

  map.on('zoom', () => {
    const limit = townLimit();
    if (limit === previousTownLimit) return;
    if (!map.getLayer('places-town')) return;

    map.setFilter('places-town', townFilter(limit));
    previousTownLimit = limit;
  });

}
