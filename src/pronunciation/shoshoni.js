const DICTIONARY =
  "https://shoshoniproject.utah.edu/language-materials/" +
  "shoshoni-talking-dictionary/dictionary.php";

const normalize = name =>
  name.normalize("NFC")
    .toLowerCase()
    .replace(/[’‘ʼ]/g, "'")
    .trim();

const documented = {
  "ainkakahni": {
    phonemic: "ajnkakahni",
    phonetic: "ajŋɡakḁhni"
  },
  "aingakahni": {
    phonemic: "ajnkakahni",
    phonetic: "ajŋɡakḁhni"
  },
  "piapaa": {
    phonemic: "piapaː",
    phonetic: "piaβaː",
    dialect: "Gosiute"
  },
  "ainkokwa": {
    phonetic: "ajŋɡoɣʷa",
    dialect: "Gosiute"
  },
  "tempimposaake": {
    phonemic: "tɨmpimposaːkɨ",
    phonetic: "dɨmbimbosaːɣɨ",
    dialect: "Fort Hall Shoshoni"
  },
  "tempi": {
    phonemic: "tɨmpi",
    phonetic: "tɨmbi ~ dɨmbi"
  },
  "taikwappe": {
    phonemic: "tajkʷappɨ",
    phonetic: "dajɣʷapːɨ ~ tajxʷapːɨ"
  },
  "tohoyapitte": {
    phonemic: "tohojapittɨ",
    phonetic: "to̥hojaβit(ː)ɨ"
  },
  "sosoni' taikwappe": {
    phonemic: "sosoniʔ tajkʷappɨ",
    phonetic: "ʃoʃoniʔ dajɣʷap(p)ɨ"
  }
};

const meanings = {
  "soonkahni": "Many houses.",
  "sookahni": "Many houses.",
  "tempinokwa": "Stony river. tempin 'stony' + okwa 'river'. Reconstructed in modern Shoshoni orthography from historical Gosiute forms.",
  "ainkokwa": "Red river. ainka 'red' + okwa 'river'.",
  "piapaa": "Big water. pia 'big' + paa 'water'.",
  "tempimposaake": "Stone bridge. tempi 'stone'.",
  "ainkakahni": "Red house. ainka 'red' + kahni 'house'.",
  "aingakahni": "Red house. ainka 'red' + kahni 'house'.",
  "aimpipaa": "White clay water.",
  "teai": "Little one.",
  "tempaa": "Possibly 'stone water', from tempi 'stone' and paa 'water'. Provisional analysis.",
  "tonopa'ah": "Greasewood water.",
  "tonompa'ah": "Greasewood water.",
  "pohoko'i": "Sagebrush Butte, near Fort Hall.",
  "pottoote": "Meaning not yet established.",
  "natakkoa": "Meaning not yet established.",
  "atakko": "Meaning not yet established.",
  "tonammutsa": "Meaning not yet established.",
  "donammuzi": "Meaning not yet established."
};

const places = {
  "donammuzi": "Ely Shoshoni",
  "tonammutsa": "Duck Valley Shoshoni",
  "tonompa'ah": "Shoshoni",
  "tonopa'ah": "Shoshoni",
  "ainkakahni": "Shoshoni",
  "aingakahni": "Shoshoni",
  "aimpipaa": "Gosiute",
  "atakko": "Duck Valley Shoshoni",
  "soonkahni": "Duck Valley Shoshoni",
  "sookahni": "Fort Hall Shoshoni",
  "tempinokwa": "Gosiute",
  "ainkokwa": "Gosiute",
  "piapaa": "Gosiute / Shoshoni",
  "tempimposaake": "Fort Hall Shoshoni",
  "tempaa": "Duck Valley Shoshoni",
  "natakkoa": "Duck Valley Shoshoni",
  "teai": "Duck Valley Shoshoni",
  "pottoote": "Fort Hall Shoshoni",
  "pohoko'i": "Fort Hall Shoshoni"
};

const vowels = new Set([
  "a","e","i","o","u",
  "aa","ee","ii","oo","uu",
  "ai","ay","ü","ï"
]);

const ipa = {
  aa:"aː",
  ee:"ɨː",
  ii:"iː",
  oo:"oː",
  uu:"uː",
  e:"ɨ",
  ü:"ɨ",
  ï:"ɨ",
  ai:"aj",
  ay:"aj",
  y:"j",
  kw:"kʷ",
  kkw:"kʷː",
  pp:"pː",
  tt:"tː",
  kk:"kː",
  "'":"ʔ"
};

export function shoshoniIPA(input) {
  const word = normalize(input);

  if (!/^[aeiouüïptkmnsywh' -]+$/u.test(word)) {
    return null;
  }

  const tokens = word.match(
    /kkw|aa|ee|ii|oo|uu|ai|ay|kw|pp|tt|kk|./gu
  ) || [];

  const broad = tokens.map(t => ipa[t] ?? t).join("");

  const surface = tokens.map((t,i) => {
    const prev = tokens[i-1];
    const next = tokens[i+1];

    if (vowels.has(t) && next === "h") {
      return (ipa[t] ?? t).replace(
        /[aiouɨe]/gu, "$&\u0325"
      );
    }

    if (t === "n" && ["k","kw","kk","kkw"].includes(next)) {
      return "ŋ";
    }


    if (vowels.has(prev) && vowels.has(next)) {
      return ({
        p:"β",
        t:"ð",
        k:"ɣ",
        kw:"ɣʷ"
      })[t] ?? ipa[t] ?? t;
    }

    if (prev === "m" || prev === "n") {
      return ({
        p:"b",
        t:"d",
        k:"ɡ",
        kw:"ɡʷ"
      })[t] ?? ipa[t] ?? t;
    }

    return ipa[t] ?? t;
  }).join("");

  const known = documented[word];

  return {
    phonemic: known?.phonemic ?? broad,
    phonetic: known?.phonetic ?? surface,
    documented: Boolean(known?.phonetic),
    source: DICTIONARY
  };
}



const linguisticSources =
  "University of Utah — Shoshoni Language Project. " +
  "Shoshoni Talking Dictionary. Linguistic reference " +
  "for vocabulary and orthography. " +
  DICTIONARY;

const additionalSources = {
  "ainkakahni":
    "City of Inkom. Inkom City History. " +
    "Historical placename Ingakom, meaning 'red house'. " +
    "https://inkomcity.org/1744-2/inkom-city-history/",

  "aingakahni":
    "City of Inkom. Inkom City History. " +
    "Historical placename Ingakom, meaning 'red house'. " +
    "https://inkomcity.org/1744-2/inkom-city-history/"
};


const chamberlinNames = {
  "oogwa": "Wood river. Historical Gosiute name for Ogden and the Weber River.",
  "ooga": "Wood river. Historical variant of O'o-gwa.",
  "kanabahonupi": "Primrose flat, according to Chamberlin's tentative etymology.",
  "pickquanahpah": "Historical Gosiute placename. Etymology requires further verification.",
  "paribina": "Historical Gosiute placename. Etymology requires further verification.",
  "piapa": "Big water.",
  "titsapa": "Bad water.",
  "pagadit": "Historical Gosiute name for Utah Lake.",
  "pagadidama": "Historical Gosiute name for Utah Lake.",
  "timpaiyab": "Historical Gosiute name for Springville."
};


const chamberlinKey = name =>
  name.normalize("NFD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z]/g, "");

const chamberlinSource =
  "Chamberlin, Ralph V. (1913). Place and Personal Names " +
  "of the Gosiute Indians of Utah. Proceedings of the " +
  "American Philosophical Society 52(208): 1–20. " +
  "https://beta.biodiversitylibrary.org/part/213000";

function chamberlinMetadata(name) {
  const key = chamberlinKey(name);

  if (!Object.hasOwn(chamberlinNames,key)) return null;

  return {
    language: "Sosoni' taikwappe (Shoshoni Language)",
    dialect: "Gosiute",
    etymology:
      "Sosoni' taikwappe (Shoshoni Language)\n\n" +
      chamberlinNames[key],
    pronunciation:
      "Historical Chamberlin orthography. " +
      "Modern phonemic transcription pending.",
    sources: chamberlinSource + "\n\n" +
      "University of Utah — Shoshoni Language Project. " +
      "Shoshoni Dictionary. " +
      "https://shoshoniproject.utah.edu/language-materials/shoshoni-dictionary/"
  };
}

export function shoshoniPlacePronunciation(name) {
  const historical = chamberlinMetadata(name);
  if (historical) return historical;

  const key = normalize(name);

  if (!Object.hasOwn(places, key)) {
    return null;
  }

  const result = shoshoniIPA(name);

  return {
    language: "Sosoni' taikwappe (Shoshoni Language)",
    dialect: places[key],

    sources: [
      linguisticSources,
      additionalSources[key]
    ].filter(Boolean).join("\n\n"),

    etymology:
      "Sosoni' taikwappe (Shoshoni Language)\n\n" +
      (meanings[key] ?? "Meaning not yet established."),
    pronunciation: result
      ? "/" + result.phonemic + "/\n" +
        "[" + result.phonetic + "]\n\n" +
        (result.documented
          ? "Research transcription; dialect variation possible."
          : "Rule-generated approximation; stress not established.")
      : undefined
  };
}
