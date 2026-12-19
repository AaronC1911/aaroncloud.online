/* AaronCloud Geography — local D3 v7 + TopoJSON Client v3 map game. */
(() => {
  'use strict';

  const ISO_CONTINENT_BY_ID = {
    "004": "asia",
    "008": "europe",
    "010": "antarctica",
    "012": "africa",
    "016": "oceania",
    "024": "africa",
    "028": "northAmerica",
    "031": "asia",
    "032": "southAmerica",
    "036": "oceania",
    "040": "europe",
    "044": "northAmerica",
    "048": "asia",
    "050": "asia",
    "051": "asia",
    "052": "northAmerica",
    "056": "europe",
    "060": "northAmerica",
    "064": "asia",
    "068": "southAmerica",
    "070": "europe",
    "072": "africa",
    "076": "southAmerica",
    "084": "northAmerica",
    "086": "africa",
    "090": "oceania",
    "096": "asia",
    "100": "europe",
    "108": "africa",
    "112": "europe",
    "116": "asia",
    "120": "africa",
    "124": "northAmerica",
    "132": "africa",
    "136": "northAmerica",
    "140": "africa",
    "144": "asia",
    "148": "africa",
    "152": "southAmerica",
    "156": "asia",
    "158": "asia",
    "162": "oceania",
    "166": "oceania",
    "170": "southAmerica",
    "174": "africa",
    "175": "africa",
    "178": "africa",
    "180": "africa",
    "184": "oceania",
    "188": "northAmerica",
    "191": "europe",
    "192": "northAmerica",
    "196": "europe",
    "203": "europe",
    "204": "africa",
    "208": "europe",
    "212": "northAmerica",
    "214": "northAmerica",
    "218": "southAmerica",
    "222": "northAmerica",
    "226": "africa",
    "231": "africa",
    "232": "africa",
    "233": "europe",
    "234": "europe",
    "238": "southAmerica",
    "239": "southAmerica",
    "242": "oceania",
    "246": "europe",
    "250": "europe",
    "254": "southAmerica",
    "258": "oceania",
    "260": "antarctica",
    "262": "africa",
    "266": "africa",
    "268": "asia",
    "270": "africa",
    "276": "europe",
    "288": "africa",
    "292": "europe",
    "296": "oceania",
    "300": "europe",
    "304": "northAmerica",
    "308": "northAmerica",
    "312": "northAmerica",
    "316": "oceania",
    "320": "northAmerica",
    "324": "africa",
    "328": "southAmerica",
    "332": "northAmerica",
    "334": "antarctica",
    "340": "northAmerica",
    "344": "asia",
    "348": "europe",
    "352": "europe",
    "356": "asia",
    "360": "asia",
    "364": "asia",
    "368": "asia",
    "372": "europe",
    "376": "asia",
    "380": "europe",
    "384": "africa",
    "388": "northAmerica",
    "392": "asia",
    "398": "asia",
    "400": "asia",
    "404": "africa",
    "408": "asia",
    "410": "asia",
    "414": "asia",
    "417": "asia",
    "418": "asia",
    "422": "asia",
    "426": "africa",
    "428": "europe",
    "430": "africa",
    "434": "africa",
    "438": "europe",
    "440": "europe",
    "442": "europe",
    "446": "asia",
    "450": "africa",
    "454": "africa",
    "458": "asia",
    "462": "asia",
    "466": "africa",
    "470": "europe",
    "474": "northAmerica",
    "478": "africa",
    "480": "africa",
    "484": "northAmerica",
    "492": "europe",
    "496": "asia",
    "498": "europe",
    "500": "northAmerica",
    "504": "africa",
    "508": "africa",
    "512": "asia",
    "516": "africa",
    "520": "oceania",
    "524": "asia",
    "528": "europe",
    "533": "northAmerica",
    "540": "oceania",
    "548": "oceania",
    "554": "oceania",
    "558": "northAmerica",
    "562": "africa",
    "566": "africa",
    "570": "oceania",
    "574": "oceania",
    "578": "europe",
    "580": "oceania",
    "583": "oceania",
    "584": "oceania",
    "585": "oceania",
    "586": "asia",
    "591": "northAmerica",
    "598": "oceania",
    "600": "southAmerica",
    "604": "southAmerica",
    "608": "asia",
    "612": "oceania",
    "616": "europe",
    "620": "europe",
    "624": "africa",
    "626": "asia",
    "630": "northAmerica",
    "634": "asia",
    "638": "africa",
    "642": "europe",
    "643": "europe",
    "646": "africa",
    "654": "africa",
    "659": "northAmerica",
    "660": "northAmerica",
    "662": "northAmerica",
    "666": "northAmerica",
    "670": "northAmerica",
    "674": "europe",
    "678": "africa",
    "682": "asia",
    "686": "africa",
    "688": "europe",
    "690": "africa",
    "694": "africa",
    "702": "asia",
    "703": "europe",
    "704": "asia",
    "705": "europe",
    "706": "africa",
    "710": "africa",
    "716": "africa",
    "724": "europe",
    "728": "africa",
    "729": "africa",
    "732": "africa",
    "740": "southAmerica",
    "744": "europe",
    "748": "africa",
    "752": "europe",
    "756": "europe",
    "760": "asia",
    "762": "asia",
    "764": "asia",
    "768": "africa",
    "772": "oceania",
    "776": "oceania",
    "780": "northAmerica",
    "784": "asia",
    "788": "africa",
    "792": "asia",
    "795": "asia",
    "798": "oceania",
    "800": "africa",
    "804": "europe",
    "807": "europe",
    "818": "africa",
    "826": "europe",
    "831": "europe",
    "832": "europe",
    "833": "europe",
    "834": "africa",
    "840": "northAmerica",
    "854": "africa",
    "858": "southAmerica",
    "860": "asia",
    "862": "southAmerica",
    "876": "oceania",
    "882": "oceania",
    "887": "asia",
    "894": "africa"
  };

  const COUNTRY_NAME_BY_ID = {
    "004": "Afghanistan",
    "008": "Albania",
    "010": "Antarctica",
    "012": "Algeria",
    "016": "American Samoa",
    "024": "Angola",
    "028": "Antigua and Barbuda",
    "031": "Azerbaijan",
    "032": "Argentina",
    "036": "Australia",
    "040": "Austria",
    "044": "Bahamas",
    "048": "Bahrain",
    "050": "Bangladesh",
    "051": "Armenia",
    "052": "Barbados",
    "056": "Belgium",
    "060": "Bermuda",
    "064": "Bhutan",
    "068": "Bolivia",
    "070": "Bosnia and Herzegovina",
    "072": "Botswana",
    "076": "Brazil",
    "084": "Belize",
    "086": "British Indian Ocean Territory",
    "090": "Solomon Islands",
    "092": "British Virgin Islands",
    "096": "Brunei Darussalam",
    "100": "Bulgaria",
    "104": "Myanmar",
    "108": "Burundi",
    "112": "Belarus",
    "116": "Cambodia",
    "120": "Cameroon",
    "124": "Canada",
    "132": "Cabo Verde",
    "136": "Cayman Islands",
    "140": "Central African Republic",
    "144": "Sri Lanka",
    "148": "Chad",
    "152": "Chile",
    "156": "China",
    "158": "Taiwan",
    "162": "Christmas Island",
    "166": "Cocos (Keeling) Islands",
    "170": "Colombia",
    "174": "Comoros",
    "175": "Mayotte",
    "178": "Republic of the Congo",
    "180": "Democratic Republic of the Congo",
    "184": "Cook Islands",
    "188": "Costa Rica",
    "191": "Croatia",
    "192": "Cuba",
    "196": "Cyprus",
    "203": "Czechia",
    "204": "Benin",
    "208": "Denmark",
    "212": "Dominica",
    "214": "Dominican Republic",
    "218": "Ecuador",
    "222": "El Salvador",
    "226": "Equatorial Guinea",
    "231": "Ethiopia",
    "232": "Eritrea",
    "233": "Estonia",
    "234": "Faroe Islands",
    "238": "Falkland Islands (Malvinas)",
    "239": "South Georgia and the South Sandwich Islands",
    "242": "Fiji",
    "246": "Finland",
    "250": "France",
    "254": "French Guiana",
    "258": "French Polynesia",
    "260": "French Southern Territories",
    "262": "Djibouti",
    "266": "Gabon",
    "268": "Georgia",
    "270": "The Gambia",
    "275": "Palestine",
    "276": "Germany",
    "288": "Ghana",
    "292": "Gibraltar",
    "296": "Kiribati",
    "300": "Greece",
    "304": "Greenland",
    "308": "Grenada",
    "312": "Guadeloupe",
    "316": "Guam",
    "320": "Guatemala",
    "324": "Guinea",
    "328": "Guyana",
    "332": "Haiti",
    "334": "Heard Island and McDonald Islands",
    "340": "Honduras",
    "344": "Hong Kong",
    "348": "Hungary",
    "352": "Iceland",
    "356": "India",
    "360": "Indonesia",
    "364": "Iran",
    "368": "Iraq",
    "372": "Ireland",
    "376": "Israel",
    "380": "Italy",
    "384": "Côte d'Ivoire",
    "388": "Jamaica",
    "392": "Japan",
    "398": "Kazakhstan",
    "400": "Jordan",
    "404": "Kenya",
    "408": "North Korea",
    "410": "South Korea",
    "414": "Kuwait",
    "417": "Kyrgyzstan",
    "418": "Laos",
    "422": "Lebanon",
    "426": "Lesotho",
    "428": "Latvia",
    "430": "Liberia",
    "434": "Libya",
    "438": "Liechtenstein",
    "440": "Lithuania",
    "442": "Luxembourg",
    "446": "Macao",
    "450": "Madagascar",
    "454": "Malawi",
    "458": "Malaysia",
    "462": "Maldives",
    "466": "Mali",
    "470": "Malta",
    "474": "Martinique",
    "478": "Mauritania",
    "480": "Mauritius",
    "484": "Mexico",
    "492": "Monaco",
    "496": "Mongolia",
    "498": "Moldova",
    "500": "Montserrat",
    "504": "Morocco",
    "508": "Mozambique",
    "512": "Oman",
    "516": "Namibia",
    "520": "Nauru",
    "524": "Nepal",
    "528": "Netherlands",
    "533": "Aruba",
    "540": "New Caledonia",
    "548": "Vanuatu",
    "554": "New Zealand",
    "558": "Nicaragua",
    "562": "Niger",
    "566": "Nigeria",
    "570": "Niue",
    "574": "Norfolk Island",
    "578": "Norway",
    "580": "Northern Mariana Islands",
    "583": "Micronesia, Federated States of",
    "584": "Marshall Islands",
    "585": "Palau",
    "586": "Pakistan",
    "591": "Panama",
    "598": "Papua New Guinea",
    "600": "Paraguay",
    "604": "Peru",
    "608": "Philippines",
    "612": "Pitcairn",
    "616": "Poland",
    "620": "Portugal",
    "624": "Guinea-Bissau",
    "626": "Timor-Leste",
    "630": "Puerto Rico",
    "634": "Qatar",
    "638": "Réunion",
    "642": "Romania",
    "643": "Russia",
    "646": "Rwanda",
    "654": "Saint Helena",
    "659": "Saint Kitts and Nevis",
    "660": "Anguilla",
    "662": "Saint Lucia",
    "663": "Saint Martin",
    "666": "Saint Pierre and Miquelon",
    "670": "Saint Vincent and the Grenadines",
    "674": "San Marino",
    "678": "Sao Tome and Principe",
    "682": "Saudi Arabia",
    "686": "Senegal",
    "688": "Serbia",
    "690": "Seychelles",
    "694": "Sierra Leone",
    "702": "Singapore",
    "703": "Slovakia",
    "704": "Vietnam",
    "705": "Slovenia",
    "706": "Somalia",
    "710": "South Africa",
    "716": "Zimbabwe",
    "724": "Spain",
    "728": "South Sudan",
    "729": "Sudan",
    "732": "Western Sahara",
    "740": "Suriname",
    "744": "Svalbard and Jan Mayen",
    "748": "Eswatini",
    "752": "Sweden",
    "756": "Switzerland",
    "760": "Syria",
    "762": "Tajikistan",
    "764": "Thailand",
    "768": "Togo",
    "772": "Tokelau",
    "776": "Tonga",
    "780": "Trinidad and Tobago",
    "784": "United Arab Emirates",
    "788": "Tunisia",
    "792": "Turkey",
    "795": "Turkmenistan",
    "798": "Tuvalu",
    "800": "Uganda",
    "804": "Ukraine",
    "807": "North Macedonia",
    "818": "Egypt",
    "826": "United Kingdom",
    "831": "Guernsey",
    "832": "Jersey",
    "833": "Isle of Man",
    "834": "Tanzania",
    "840": "United States",
    "850": "United States Virgin Islands",
    "854": "Burkina Faso",
    "858": "Uruguay",
    "860": "Uzbekistan",
    "862": "Venezuela",
    "876": "Wallis and Futuna",
    "882": "Samoa",
    "887": "Yemen",
    "894": "Zambia"
  };

  const REGIONS = {
    world: { label: 'World', continent: null },
    africa: { label: 'Africa', continent: 'africa' },
    asia: { label: 'Asia', continent: 'asia' },
    europe: { label: 'Europe', continent: 'europe' },
    northAmerica: { label: 'North America', continent: 'northAmerica' },
    southAmerica: { label: 'South America', continent: 'southAmerica' },
    oceania: { label: 'Oceania', continent: 'oceania' }
  };

  const JETPUNK_COUNTRIES_BY_REGION = {
  "europe": [
    "Albania",
    "Andorra",
    "Austria",
    "Belarus",
    "Belgium",
    "Bosnia and Herzegovina",
    "Bulgaria",
    "Croatia",
    "Czech Republic",
    "Denmark",
    "Estonia",
    "Finland",
    "France",
    "Germany",
    "Greece",
    "Hungary",
    "Iceland",
    "Ireland",
    "Italy",
    "Kosovo",
    "Latvia",
    "Liechtenstein",
    "Lithuania",
    "Luxembourg",
    "Malta",
    "Moldova",
    "Monaco",
    "Montenegro",
    "Netherlands",
    "North Macedonia",
    "Norway",
    "Poland",
    "Portugal",
    "Romania",
    "Russia",
    "San Marino",
    "Serbia",
    "Slovakia",
    "Slovenia",
    "Spain",
    "Sweden",
    "Switzerland",
    "Ukraine",
    "United Kingdom",
    "Vatican City"
  ],
  "asia": [
    "Afghanistan",
    "Armenia",
    "Azerbaijan",
    "Bahrain",
    "Bangladesh",
    "Bhutan",
    "Brunei",
    "Cambodia",
    "China",
    "Cyprus",
    "East Timor",
    "Georgia",
    "India",
    "Indonesia",
    "Iran",
    "Iraq",
    "Israel",
    "Japan",
    "Jordan",
    "Kazakhstan",
    "Kuwait",
    "Kyrgyzstan",
    "Laos",
    "Lebanon",
    "Malaysia",
    "Maldives",
    "Mongolia",
    "Myanmar",
    "Nepal",
    "North Korea",
    "Oman",
    "Pakistan",
    "Philippines",
    "Qatar",
    "Saudi Arabia",
    "Singapore",
    "South Korea",
    "Sri Lanka",
    "Syria",
    "Taiwan",
    "Tajikistan",
    "Thailand",
    "Turkey",
    "Turkmenistan",
    "United Arab Emirates",
    "Uzbekistan",
    "Vietnam",
    "Yemen"
  ],
  "africa": [
    "Algeria",
    "Angola",
    "Benin",
    "Botswana",
    "Burkina Faso",
    "Burundi",
    "Cameroon",
    "Cape Verde",
    "Central African Republic",
    "Chad",
    "Comoros",
    "Democratic Republic of the Congo",
    "Djibouti",
    "Egypt",
    "Equatorial Guinea",
    "Eritrea",
    "Eswatini",
    "Ethiopia",
    "Gabon",
    "Gambia",
    "Ghana",
    "Guinea",
    "Guinea-Bissau",
    "Ivory Coast",
    "Kenya",
    "Lesotho",
    "Liberia",
    "Libya",
    "Madagascar",
    "Malawi",
    "Mali",
    "Mauritania",
    "Mauritius",
    "Morocco",
    "Mozambique",
    "Namibia",
    "Niger",
    "Nigeria",
    "Republic of the Congo",
    "Rwanda",
    "São Tomé and Príncipe",
    "Senegal",
    "Seychelles",
    "Sierra Leone",
    "Somalia",
    "South Africa",
    "South Sudan",
    "Sudan",
    "Tanzania",
    "Togo",
    "Tunisia",
    "Uganda",
    "Zambia",
    "Zimbabwe"
  ],
  "northAmerica": [
    "Antigua and Barbuda",
    "Bahamas",
    "Barbados",
    "Belize",
    "Canada",
    "Costa Rica",
    "Cuba",
    "Dominica",
    "Dominican Republic",
    "El Salvador",
    "Grenada",
    "Guatemala",
    "Haiti",
    "Honduras",
    "Jamaica",
    "Mexico",
    "Nicaragua",
    "Panama",
    "Saint Kitts and Nevis",
    "Saint Lucia",
    "Saint Vincent and the Grenadines",
    "Trinidad and Tobago",
    "United States"
  ],
  "southAmerica": [
    "Argentina",
    "Bolivia",
    "Brazil",
    "Chile",
    "Colombia",
    "Ecuador",
    "Guyana",
    "Paraguay",
    "Peru",
    "Suriname",
    "Uruguay",
    "Venezuela"
  ],
  "oceania": [
    "Australia",
    "Federated States of Micronesia",
    "Fiji",
    "Kiribati",
    "Marshall Islands",
    "Nauru",
    "New Zealand",
    "Palau",
    "Papua New Guinea",
    "Samoa",
    "Solomon Islands",
    "Tonga",
    "Tuvalu",
    "Vanuatu"
  ]
};

  // JetPunk's featured "Countries of the World Quiz" uses these exact 196 answer names.
  // Natural Earth uses a few shorter/different labels; aliases below map its features to JetPunk's names.
  function normalizeCountryKey(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  const JETPUNK_COUNTRY_BY_KEY = new Map();
  const JETPUNK_REGION_BY_KEY = new Map();
  Object.entries(JETPUNK_COUNTRIES_BY_REGION).forEach(([regionKey, names]) => {
    names.forEach((name) => {
      const key = normalizeCountryKey(name);
      JETPUNK_COUNTRY_BY_KEY.set(key, name);
      JETPUNK_REGION_BY_KEY.set(key, regionKey);
    });
  });

  const NATURAL_EARTH_NAME_OVERRIDES = {
    bosniaandherz: 'Bosnia and Herzegovina',
    czechia: 'Czech Republic',
    macedonia: 'North Macedonia',
    centralafricanrep: 'Central African Republic',
    demrepcongo: 'Democratic Republic of the Congo',
    congo: 'Republic of the Congo',
    eqguinea: 'Equatorial Guinea',
    ssudan: 'South Sudan',
    antiguaandbarb: 'Antigua and Barbuda',
    dominicanrep: 'Dominican Republic',
    stkittsandnevis: 'Saint Kitts and Nevis',
    stvinandgren: 'Saint Vincent and the Grenadines',
    unitedstatesofamerica: 'United States',
    marshallis: 'Marshall Islands',
    solomonis: 'Solomon Islands',
    micronesia: 'Federated States of Micronesia',
    vatican: 'Vatican City',
    timorleste: 'East Timor',
    caboverde: 'Cape Verde',
    cotedivoire: 'Ivory Coast'
  };

  function getJetPunkCountryName(rawName) {
    const key = normalizeCountryKey(rawName);
    return NATURAL_EARTH_NAME_OVERRIDES[key] || JETPUNK_COUNTRY_BY_KEY.get(key) || '';
  }

  const JETPUNK_COUNTRY_COUNT = Object.values(JETPUNK_COUNTRIES_BY_REGION).reduce((total, names) => total + names.length, 0);


  const NAME_CONTINENT_FALLBACK = {
    'Kosovo': 'europe',
    'Somaliland': 'africa',
    'Taiwan': 'asia',
    'Palestine': 'asia',
    'Western Sahara': 'africa'
  };

  const DISPLAY_NAME_OVERRIDES = {
    'Dem. Rep. Congo': 'Democratic Republic of the Congo',
    'Dem. Rep. of the Congo': 'Democratic Republic of the Congo',
    'Congo': 'Republic of the Congo',
    'Central African Rep.': 'Central African Republic',
    'Dominican Rep.': 'Dominican Republic',
    'Eq. Guinea': 'Equatorial Guinea',
    'Bosnia and Herz.': 'Bosnia and Herzegovina',
    'W. Sahara': 'Western Sahara',
    'S. Sudan': 'South Sudan',
    'N. Cyprus': 'Northern Cyprus',
    'eSwatini': 'Eswatini',
    'Macedonia': 'North Macedonia',
    'United States of America': 'United States',
    'Russian Federation': 'Russia',
    'Korea': 'South Korea',
    'Democratic People\'s Republic of Korea': 'North Korea',
    'Lao PDR': 'Laos',
    'Czech Republic': 'Czechia',
    'The Gambia': 'The Gambia'
  };

  const REQUIRED_IDS = [
    'regionTabs', 'modeTabs', 'promptLabel', 'targetCountry', 'feedback', 'score',
    'accuracy', 'progress', 'remaining', 'timer', 'startRound', 'restartRound',
    'resetMap', 'zoomIn', 'zoomOut', 'mapReset', 'map', 'mapFrame', 'mapStatus',
    'mapTooltip', 'modeHint', 'roundSummary', 'summaryDescription', 'summaryAccuracy',
    'summaryTime', 'summaryFirstTry', 'missedList', 'summaryRestart', 'reviewMissed'
  ];
  const els = {};
  REQUIRED_IDS.forEach((id) => { els[id] = document.getElementById(id); });
  const missingElements = REQUIRED_IDS.filter((id) => !els[id]);

  let d3Ref = null;
  let topojsonRef = null;
  let allFeatures = [];
  let currentRegion = 'world';
  let currentMode = 'quiz';
  let currentFeatures = [];
  let round = null;
  let timerInterval = null;
  let mapSvg = null;
  let mapRoot = null;
  let countryLayer = null;
  let hoveredFeatureId = '';
  let zoomBehavior = null;
  let mapProjection = null;
  let mapPath = null;
  let mapWidth = 1280;
  let mapHeight = 680;
  let resizeObserver = null;
  let resizeTimeout = null;
  let lastMapSize = '';
  let pointerFrame = null;
  let pendingPointer = null;

  function showDiagnostic(message) {
    if (els.mapStatus) {
      els.mapStatus.textContent = message;
      els.mapStatus.hidden = false;
    }
    if (els.feedback) {
      els.feedback.textContent = 'The map could not start. Check the local files listed in the message.';
      els.feedback.className = 'feedback-line is-error';
    }
    if (els.targetCountry) els.targetCountry.textContent = 'Map data unavailable';
  }

  function getWorldData() {
    const candidates = [
      window.WORLD_ATLAS_DATA,
      window.worldAtlasData,
      window.worldAtlas,
      window.worldData,
      window.WORLD_DATA
    ];
    const objects = candidates.filter((candidate) => candidate && typeof candidate === 'object');
    return objects.find((candidate) => candidate.objects && candidate.objects.countries) || objects[0] || null;
  }

  function normalizeId(rawId) {
    if (rawId === undefined || rawId === null) return '';
    return String(rawId).padStart(3, '0');
  }

  function readFeatureName(feature, id) {
    const rawName = feature && feature.properties && feature.properties.name
      ? String(feature.properties.name)
      : '';
    return COUNTRY_NAME_BY_ID[id] || DISPLAY_NAME_OVERRIDES[rawName] || rawName || `Country ${id || 'unknown'}`;
  }

  function getFeatureContinent(feature, id, name) {
    if (ISO_CONTINENT_BY_ID[id]) return ISO_CONTINENT_BY_ID[id];
    if (NAME_CONTINENT_FALLBACK[name]) return NAME_CONTINENT_FALLBACK[name];
    const rawName = feature && feature.properties && feature.properties.name;
    if (rawName && NAME_CONTINENT_FALLBACK[rawName]) return NAME_CONTINENT_FALLBACK[rawName];
    return '';
  }

  function countryGeometry(geometry) {
    // D3 interprets a reversed exterior ring as the complement of the island.
    // Even one such ring can fill the oceans and hide countries drawn below it.
    function orientPolygon(polygon) {
      const [exterior, ...holes] = polygon;
      const area = d3Ref.geoArea({ type: 'Polygon', coordinates: [exterior] });
      return area > 2 * Math.PI ? [exterior.slice().reverse(), ...holes] : polygon;
    }

    const { type, coordinates } = geometry;
    return { type, coordinates: type === 'MultiPolygon' ? coordinates.map(orientPolygon) : orientPolygon(coordinates) };
  }

  function decorateFeature(feature) {
    const rawName = feature && feature.properties ? feature.properties.name : '';
    const name = getJetPunkCountryName(rawName);
    const numericId = normalizeId(feature && feature.id);
    const stableId = numericId && numericId !== '000'
      ? numericId
      : `name-${normalizeCountryKey(name || rawName)}`;
    const continent = JETPUNK_REGION_BY_KEY.get(normalizeCountryKey(name)) || '';
    return Object.assign({}, feature, {
      geometry: countryGeometry(feature.geometry),
      __geoId: stableId,
      __geoName: name || String(rawName || 'Unknown country'),
      __geoContinent: continent
    });
  }

  function getRegionFeatures(regionKey) {
    const region = REGIONS[regionKey] || REGIONS.world;
    if (!region.continent) return allFeatures.filter((feature) => feature.__geoContinent !== 'antarctica' && feature.__geoId !== '010');
    return allFeatures.filter((feature) => feature.__geoContinent === region.continent);
  }

  function randomize(items) {
    const shuffled = items.slice();
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function formatTime(milliseconds) {
    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function elapsedMilliseconds() {
    if (!round) return 0;
    return round.elapsedMs + (round.startedAt ? Date.now() - round.startedAt : 0);
  }

  function updateTimerDisplay() {
    if (els.timer) els.timer.textContent = formatTime(elapsedMilliseconds());
  }

  function startClock() {
    if (!round || round.finished || currentMode !== 'quiz') return;
    if (!round.startedAt) round.startedAt = Date.now();
    if (!timerInterval) {
      timerInterval = window.setInterval(updateTimerDisplay, 250);
    }
    updateTimerDisplay();
  }

  function pauseClock() {
    if (!round || !round.startedAt) return;
    round.elapsedMs = elapsedMilliseconds();
    round.startedAt = null;
    if (timerInterval) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    updateTimerDisplay();
  }

  function stopClock() {
    if (round && round.startedAt) {
      round.elapsedMs = elapsedMilliseconds();
      round.startedAt = null;
    }
    if (timerInterval) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    updateTimerDisplay();
  }

  function currentTarget() {
    if (!round || round.targetIndex >= round.queue.length) return null;
    return round.queue[round.targetIndex];
  }

  function currentAccuracy() {
    if (!round || round.totalAttempts === 0) return 0;
    return Math.round((round.correctFirstTry / round.totalAttempts) * 100);
  }

  function setFeedback(message, tone) {
    els.feedback.textContent = message;
    els.feedback.className = `feedback-line${tone ? ` is-${tone}` : ''}`;
  }

  function updatePromptAndStats() {
    const target = currentTarget();
    if (currentMode === 'learn') {
      els.promptLabel.textContent = 'Explore the map';
      els.targetCountry.textContent = 'Hover over or click any country';
    } else if (target) {
      els.promptLabel.textContent = 'Click on';
      els.targetCountry.textContent = target.__geoName;
    } else if (round && round.finished) {
      els.promptLabel.textContent = 'Round complete';
      els.targetCountry.textContent = 'All countries found';
    } else {
      els.promptLabel.textContent = 'Find this country';
      els.targetCountry.textContent = 'Preparing round…';
    }

    const total = round ? round.queue.length : 0;
    const solved = round ? round.solved : 0;
    const firstTry = round ? round.correctFirstTry : 0;
    els.score.textContent = String(firstTry);
    els.accuracy.textContent = `${currentAccuracy()}%`;
    els.progress.textContent = `${solved} / ${total}`;
    els.remaining.textContent = String(Math.max(0, total - solved));
    updateTimerDisplay();
    refreshMapStyles();
  }

  function beginRound(features, startImmediately) {
    stopClock();
    const safeFeatures = Array.isArray(features) ? features.slice() : [];
    round = {
      sourceFeatures: safeFeatures,
      queue: randomize(safeFeatures),
      targetIndex: 0,
      targetMisses: 0,
      results: new Map(),
      totalAttempts: 0,
      correctFirstTry: 0,
      solved: 0,
      startedAt: null,
      elapsedMs: 0,
      finished: false
    };
    els.roundSummary.hidden = true;
    els.reviewMissed.disabled = true;
    if (safeFeatures.length === 0) {
      setFeedback('There are no mapped countries in this region.', 'error');
    } else if (startImmediately) {
      setFeedback('Round started. Find the country named above.', '');
      startClock();
    } else {
      setFeedback('Ready when you are. Click a country to start the timer.', '');
    }
    updatePromptAndStats();
  }

  function resultStatusFor(feature) {
    if (!round) return '';
    const result = round.results.get(feature.__geoId);
    return result ? result.status : '';
  }

  function refreshMapStyles() {
    if (!countryLayer) return;
    const target = currentMode === 'quiz' ? currentTarget() : null;
    const targetId = target ? target.__geoId : '';
    const shapeNodes = countryLayer.selectAll('.country-shape, .country-marker');
    shapeNodes
      .classed('state-first', (feature) => resultStatusFor(feature) === 'first')
      .classed('state-second', (feature) => resultStatusFor(feature) === 'second')
      .classed('state-third', (feature) => resultStatusFor(feature) === 'third')
      .classed('state-revealed', (feature) => resultStatusFor(feature) === 'revealed')
      .classed('target-pulse', (feature) => Boolean(round && round.targetMisses >= 3 && feature.__geoId === targetId));
  }

  function featureFill(feature) {
    if (!round) return '#ffffff';
    const status = resultStatusFor(feature);
    if (status === 'first') return '#55bd79';
    if (status === 'second') return '#f4e58c';
    if (status === 'third') return '#d99a36';
    if (status === 'revealed') return '#d95757';
    return '#ffffff';
  }

  function showTooltip(event, feature) {
    if (!feature || !els.mapTooltip) return;
    const target = currentTarget();
    const content = currentMode === 'quiz' && target
      ? `Target: ${target.__geoName}`
      : feature.__geoName;
    els.mapTooltip.textContent = content;
    els.mapTooltip.hidden = false;
    const frameRect = els.mapFrame.getBoundingClientRect();
    const tooltipRect = els.mapTooltip.getBoundingClientRect();
    let left = event.clientX - frameRect.left + 14;
    let top = event.clientY - frameRect.top + 14;
    left = Math.max(6, Math.min(left, frameRect.width - tooltipRect.width - 7));
    top = Math.max(6, Math.min(top, frameRect.height - tooltipRect.height - 7));
    els.mapTooltip.style.left = `${left}px`;
    els.mapTooltip.style.top = `${top}px`;
  }

  function hideTooltip() {
    if (els.mapTooltip) els.mapTooltip.hidden = true;
  }

  function coordinateWithinBounds(coordinate, bounds) {
    if (!bounds || !bounds[0] || !bounds[1]) return true;
    const longitude = coordinate[0];
    const latitude = coordinate[1];
    const west = bounds[0][0];
    const south = bounds[0][1];
    const east = bounds[1][0];
    const north = bounds[1][1];
    const longitudeInside = west <= east
      ? longitude >= west && longitude <= east
      : longitude >= west || longitude <= east;
    return longitudeInside && latitude >= south && latitude <= north;
  }

  // Hit-test in geographic coordinates, not SVG paint order. This prevents a neighboring
  // country's outline or a transparent stroke from stealing clicks near small borders.
  function findCountryAtPointer(event) {
    if (!mapProjection || !d3Ref || !els.map) return null;
    const pointer = d3Ref.pointer(event, els.map);
    const transform = d3Ref.zoomTransform(els.map);
    const mapPoint = transform.invert(pointer);
    const coordinate = mapProjection.invert(mapPoint);
    if (!coordinate || !Number.isFinite(coordinate[0]) || !Number.isFinite(coordinate[1])) return null;

    const point = els.map.createSVGPoint();
    point.x = mapPoint[0];
    point.y = mapPoint[1];
    let bestFeature = null;
    let bestArea = Infinity;
    countryLayer.selectAll('.country-shape').each(function (feature) {
      if (!coordinateWithinBounds(coordinate, feature.__geoBounds)) return;
      const bounds = feature.__screenBounds;
      if (point.x < bounds.x || point.x > bounds.x + bounds.width ||
          point.y < bounds.y || point.y > bounds.y + bounds.height) return;
      const contains = typeof this.isPointInFill === 'function'
        ? this.isPointInFill(point)
        : d3Ref.geoContains(feature, coordinate);
      if (!contains) return;
      if (feature.__geoArea < bestArea) {
        bestArea = feature.__geoArea;
        bestFeature = feature;
      }
    });
    return bestFeature;
  }

  function setHoveredFeature(feature) {
    const nextId = feature ? feature.__geoId : '';
    if (nextId === hoveredFeatureId) return;
    hoveredFeatureId = nextId;
    if (countryLayer) {
      countryLayer.selectAll('.country-shape, .country-marker')
        .classed('is-hovered', (item) => Boolean(nextId && item.__geoId === nextId));
    }
  }

  function attachCountryEvents(selection) {
    selection
      .on('mouseenter', function (event, feature) {
        if (pointerFrame !== null) cancelAnimationFrame(pointerFrame);
        pointerFrame = null;
        setHoveredFeature(feature);
        showTooltip(event, feature);
      })
      .on('mousemove', function (event, feature) {
        setHoveredFeature(feature);
        showTooltip(event, feature);
      })
      .on('mouseleave', function (event, feature) {
        if (hoveredFeatureId === feature.__geoId) setHoveredFeature(null);
        hideTooltip();
      })
      .on('click', function (event, feature) {
        event.stopPropagation();
        handleCountryClick(feature);
      });
  }

  function handleCountryClick(feature) {
    if (!feature) return;
    if (currentMode === 'learn') {
      setFeedback(`Selected ${feature.__geoName}. Move over another country to explore.`, '');
      return;
    }
    if (!round || round.finished) return;
    if (!round.startedAt) startClock();

    const target = currentTarget();
    if (!target) return;
    round.totalAttempts += 1;

    if (feature.__geoId === target.__geoId) {
      const missesBeforeCorrect = round.targetMisses;
      let status = 'revealed';
      if (missesBeforeCorrect === 0) {
        status = 'first';
        round.correctFirstTry += 1;
      } else if (missesBeforeCorrect === 1) {
        status = 'second';
      } else if (missesBeforeCorrect === 2) {
        status = 'third';
      }
      round.results.set(target.__geoId, {
        name: target.__geoName,
        status,
        attempts: missesBeforeCorrect + 1,
        misses: missesBeforeCorrect
      });
      round.solved += 1;
      round.targetIndex += 1;
      round.targetMisses = 0;
      setFeedback(missesBeforeCorrect === 0 ? `Correct! ${target.__geoName} found on the first try.` : `Correct! ${target.__geoName} found.`, 'correct');

      if (round.targetIndex >= round.queue.length) {
        finishRound();
      } else {
        updatePromptAndStats();
      }
    } else {
      round.targetMisses += 1;
      const missText = `That was ${feature.__geoName}.`;
      if (round.targetMisses >= 3) {
        setFeedback(`${missText} ${target.__geoName} is pulsing on the map — click it to continue.`, 'warning');
      } else {
        const triesLeft = 3 - round.targetMisses;
        setFeedback(`${missText} Try again. ${triesLeft} ${triesLeft === 1 ? 'miss' : 'misses'} until the target is revealed.`, 'warning');
      }
      updatePromptAndStats();
    }
    refreshMapStyles();
  }

  function finishRound() {
    if (!round) return;
    round.finished = true;
    stopClock();
    updatePromptAndStats();
    const accuracy = currentAccuracy();
    const time = formatTime(round.elapsedMs);
    const firstTry = round.correctFirstTry;
    const total = round.queue.length;
    const missed = round.sourceFeatures.filter((feature) => {
      const result = round.results.get(feature.__geoId);
      return result && result.misses > 0;
    });

    els.summaryAccuracy.textContent = `${accuracy}%`;
    els.summaryTime.textContent = time;
    els.summaryFirstTry.textContent = `${firstTry} / ${total}`;
    els.summaryDescription.textContent = `You found all ${total} ${total === 1 ? 'country' : 'countries'} in ${REGIONS[currentRegion].label}.`;
    els.missedList.replaceChildren();
    if (missed.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'None — every country was found on the first try.';
      els.missedList.appendChild(li);
    } else {
      missed
        .sort((a, b) => a.__geoName.localeCompare(b.__geoName))
        .forEach((feature) => {
          const result = round.results.get(feature.__geoId);
          const li = document.createElement('li');
          li.textContent = `${feature.__geoName} (${result.misses} ${result.misses === 1 ? 'miss' : 'misses'})`;
          els.missedList.appendChild(li);
        });
    }
    els.reviewMissed.disabled = missed.length === 0;
    els.roundSummary.hidden = false;
    setFeedback('Round complete. Your summary is below the map.', 'correct');
    els.roundSummary.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function restartCurrentRound(startImmediately) {
    const source = round ? round.sourceFeatures : currentFeatures;
    beginRound(source, startImmediately);
  }

  function setRegion(regionKey) {
    if (!REGIONS[regionKey]) return;
    currentRegion = regionKey;
    document.querySelectorAll('[data-region]').forEach((button) => {
      const active = button.dataset.region === currentRegion;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    currentFeatures = getRegionFeatures(currentRegion);
    beginRound(currentFeatures, false);
    renderMap();
  }

  function setMode(modeKey) {
    if (modeKey !== 'quiz' && modeKey !== 'learn') return;
    if (currentMode === modeKey) return;
    if (currentMode === 'quiz' && modeKey === 'learn') pauseClock();
    currentMode = modeKey;
    document.querySelectorAll('[data-mode]').forEach((button) => {
      const active = button.dataset.mode === currentMode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (currentMode === 'learn') {
      els.modeHint.textContent = 'Learn mode: hover over or click any country to see its name. Your quiz progress is paused.';
      setFeedback('Explore the map. Switch back to Quiz when you are ready.', '');
    } else {
      els.modeHint.textContent = 'Click the country named above. After three misses, the correct country will pulse on the map.';
      if (round && round.startedAt === null && round.elapsedMs > 0) startClock();
      setFeedback('Quiz mode is ready. Continue with the current target.', '');
    }
    updatePromptAndStats();
    hideTooltip();
  }

  function markerPosition(feature) {
    const { type, coordinates } = feature.geometry;
    const [west, east] = feature.__geoBounds.map(([longitude]) => longitude);
    if (type !== 'MultiPolygon' || west <= east) return mapPath.centroid(feature);

    // A projected centroid can average islands on opposite sides of the map.
    // Anchor the marker to the largest island when the country spans the date line.
    let largestIsland = null;
    let largestArea = -1;
    for (const polygon of coordinates) {
      const island = { type: 'Polygon', coordinates: polygon };
      const area = d3Ref.geoArea(island);
      if (area > largestArea) {
        largestIsland = island;
        largestArea = area;
      }
    }
    return mapPath.centroid(largestIsland);
  }

  function renderMap() {
    if (!d3Ref || !mapSvg || !currentFeatures.length) {
      if (currentFeatures && currentFeatures.length === 0 && allFeatures.length) {
        showDiagnostic(`No countries were matched to ${REGIONS[currentRegion].label}. The 196-country list loaded, but this region has no matching geometries.`);
      }
      return;
    }
    if (pointerFrame !== null) cancelAnimationFrame(pointerFrame);
    pointerFrame = null;
    hoveredFeatureId = '';
    const rect = els.mapFrame.getBoundingClientRect();
    mapWidth = Math.max(640, Math.round(rect.width || 1280));
    mapHeight = Math.max(440, Math.round(rect.height || 680));
    lastMapSize = `${mapWidth}x${mapHeight}`;
    mapSvg.attr('viewBox', `0 0 ${mapWidth} ${mapHeight}`);
    mapSvg.attr('preserveAspectRatio', 'xMidYMid meet');
    mapSvg.selectAll('*').remove();
    mapSvg.append('title').text(`${REGIONS[currentRegion].label} country map`);

    const featureCollection = { type: 'FeatureCollection', features: currentFeatures };
    mapProjection = d3Ref.geoNaturalEarth1();
    const pad = Math.max(18, Math.min(38, Math.round(Math.min(mapWidth, mapHeight) * 0.035)));
    mapProjection.fitExtent([[pad, pad], [mapWidth - pad, mapHeight - pad]], featureCollection);
    mapPath = d3Ref.geoPath(mapProjection);

    mapRoot = mapSvg.append('g').attr('class', 'map-zoom-root');
    countryLayer = mapRoot.append('g').attr('class', 'countries-layer');

    const visibleCountries = countryLayer.selectAll('path.country-shape')
      .data(currentFeatures, (feature) => feature.__geoId)
      .join('path')
      .attr('class', 'country country-shape')
      .attr('d', mapPath)
      .attr('fill', featureFill)
      .attr('role', 'button')
      .attr('tabindex', 0)
      .attr('aria-label', (feature) => feature.__geoName)
      .attr('vector-effect', 'non-scaling-stroke');

    visibleCountries.each(function (feature) { feature.__screenBounds = this.getBBox(); });

    // Keyboard selection remains available on every country outline.
    visibleCountries.on('keydown', function (event, feature) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleCountryClick(feature);
      }
    });

    // Tiny and very narrow countries receive a visible, directly clickable locator.
    // This is particularly useful for enclaves such as Monaco, San Marino and Vatican City.
    const smallCountries = currentFeatures.filter((feature) => {
      const bounds = mapPath.bounds(feature);
      const width = Math.abs(bounds[1][0] - bounds[0][0]);
      const height = Math.abs(bounds[1][1] - bounds[0][1]);
      return Number.isFinite(width) && Number.isFinite(height)
        && (width < 8 || height < 6 || feature.__geoArea < 0.00015);
    });
    const markers = countryLayer.selectAll('circle.country-marker')
      .data(smallCountries, (feature) => feature.__geoId)
      .join('circle')
      .attr('class', 'country-marker')
      .each(function (feature) {
        const [x, y] = markerPosition(feature);
        d3Ref.select(this).attr('cx', x).attr('cy', y);
      })
      .attr('role', 'button')
      .attr('tabindex', 0)
      .attr('aria-label', (feature) => `Select ${feature.__geoName}`);
    attachCountryEvents(markers);
    markers.on('keydown', function (event, feature) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleCountryClick(feature);
      }
    });

    zoomBehavior = d3Ref.zoom()
      .scaleExtent([1, 16])
      .translateExtent([[0, 0], [mapWidth, mapHeight]])
      .extent([[0, 0], [mapWidth, mapHeight]])
      .on('zoom', (event) => {
        if (mapRoot) mapRoot.attr('transform', event.transform);
        // Counteract the map transform so the markers shrink on screen as land grows.
        const scale = event.transform.k;
        markers.attr('r', Math.max(3.25, 3.8 / Math.pow(scale, 0.12)) / scale);
      });
    mapSvg.call(zoomBehavior).on('dblclick.zoom', null);

    // Hover and click resolve the actual geographic polygon under the pointer. Markers
    // stop propagation and select their own country directly.
    mapSvg
      .on('pointermove.country-hit-test', (event) => {
        if (event.target && event.target.closest && event.target.closest('.country-marker')) return;
        pendingPointer = event;
        if (pointerFrame !== null) return;
        pointerFrame = requestAnimationFrame(() => {
          pointerFrame = null;
          const feature = findCountryAtPointer(pendingPointer);
          setHoveredFeature(feature);
          if (feature) showTooltip(pendingPointer, feature);
          else hideTooltip();
        });
      })
      .on('click.country-hit-test', (event) => {
        if (event.target && event.target.closest && event.target.closest('.country-marker')) return;
        const feature = findCountryAtPointer(event);
        if (feature) handleCountryClick(feature);
      })
      .on('pointerleave.country-hit-test', () => {
        if (pointerFrame !== null) cancelAnimationFrame(pointerFrame);
        pointerFrame = null;
        setHoveredFeature(null);
        hideTooltip();
      });

    mapSvg.call(zoomBehavior.transform, d3Ref.zoomIdentity);
    refreshMapStyles();
    hideTooltip();
    els.mapStatus.hidden = true;
  }

  function adjustZoom(factor) {
    if (!mapSvg || !zoomBehavior) return;
    mapSvg.transition().duration(180).call(zoomBehavior.scaleBy, factor);
  }

  function resetMapView() {
    if (!mapSvg || !zoomBehavior) return;
    mapSvg.transition().duration(220).call(zoomBehavior.transform, d3Ref.zoomIdentity);
  }

  function bindEvents() {
    document.querySelectorAll('[data-region]').forEach((button) => {
      button.addEventListener('click', () => setRegion(button.dataset.region));
    });
    document.querySelectorAll('[data-mode]').forEach((button) => {
      button.addEventListener('click', () => setMode(button.dataset.mode));
    });
    els.startRound.addEventListener('click', () => beginRound(getRegionFeatures(currentRegion), true));
    els.restartRound.addEventListener('click', () => restartCurrentRound(true));
    els.summaryRestart.addEventListener('click', () => restartCurrentRound(true));
    els.reviewMissed.addEventListener('click', () => {
      if (!round) return;
      const missed = round.sourceFeatures.filter((feature) => {
        const result = round.results.get(feature.__geoId);
        return result && result.misses > 0;
      });
      if (!missed.length) return;
      if (currentMode !== 'quiz') setMode('quiz');
      beginRound(missed, true);
      els.roundSummary.hidden = true;
    });
    els.resetMap.addEventListener('click', resetMapView);
    els.mapReset.addEventListener('click', resetMapView);
    els.zoomIn.addEventListener('click', () => adjustZoom(1.35));
    els.zoomOut.addEventListener('click', () => adjustZoom(1 / 1.35));
    els.map.addEventListener('mouseleave', hideTooltip);
  }

  function setupResizeHandling() {
    const resize = () => {
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        const rect = els.mapFrame.getBoundingClientRect();
        const size = `${Math.max(640, Math.round(rect.width || 1280))}x${Math.max(440, Math.round(rect.height || 680))}`;
        if (allFeatures.length && size !== lastMapSize) renderMap();
      }, 120);
    };
    window.addEventListener('resize', resize, { passive: true });
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(els.mapFrame);
    }
  }

  function initialize() {
    if (missingElements.length) {
      showDiagnostic(`The Geography page is missing required HTML elements: ${missingElements.join(', ')}. Replace geography.html with the matching rebuild file.`);
      return;
    }

    d3Ref = window.d3;
    topojsonRef = window.topojson;
    if (!d3Ref || typeof d3Ref.geoNaturalEarth1 !== 'function' || typeof d3Ref.geoPath !== 'function' || typeof d3Ref.zoom !== 'function') {
      showDiagnostic('D3 was not found or is incomplete. Check that vendor/d3.min.js exists and loads before geography.js.');
      return;
    }
    mapSvg = d3Ref.select(els.map);
    if (!topojsonRef || typeof topojsonRef.feature !== 'function') {
      showDiagnostic('TopoJSON Client was not found or is incomplete. Check that vendor/topojson-client.min.js exists and loads before geography.js.');
      return;
    }
    const world = getWorldData();
    if (!world) {
      showDiagnostic('Local world map data was not found. Check that vendor/world-data.js loads window.WORLD_ATLAS_DATA (or a supported worldAtlasData/worldAtlas/worldData/WORLD_DATA global) before geography.js.');
      return;
    }
    if (!world.objects || !world.objects.countries) {
      showDiagnostic('The world data loaded, but its TopoJSON structure is missing world.objects.countries. Confirm vendor/world-data.js contains the Natural Earth 1:10m countries TopoJSON.');
      return;
    }

    let countryCollection;
    try {
      countryCollection = topojsonRef.feature(world, world.objects.countries);
    } catch (error) {
      showDiagnostic(`The local TopoJSON could not be converted. Expected topojson.feature(world, world.objects.countries). Details: ${error && error.message ? error.message : 'unknown conversion error'}`);
      return;
    }
    const rawFeatures = countryCollection && countryCollection.type === 'FeatureCollection'
      ? countryCollection.features
      : (countryCollection ? [countryCollection] : []);
    if (!rawFeatures.length) {
      showDiagnostic('The local TopoJSON loaded, but it contains no country features in world.objects.countries.');
      return;
    }

    allFeatures = rawFeatures
      .filter((feature) => feature && feature.geometry && getJetPunkCountryName(feature.properties && feature.properties.name))
      .map((feature) => {
        const decorated = decorateFeature(feature);
        decorated.__geoBounds = d3Ref.geoBounds(decorated);
        decorated.__geoArea = Math.abs(d3Ref.geoArea(decorated));
        return decorated;
      });
    if (allFeatures.length !== JETPUNK_COUNTRY_COUNT) {
      showDiagnostic(`The local 1:10m map matched ${allFeatures.length} of ${JETPUNK_COUNTRY_COUNT} JetPunk countries. Check the bundled map data and country-name aliases.`);
      return;
    }
    currentFeatures = getRegionFeatures(currentRegion);
    if (!currentFeatures.length) {
      showDiagnostic('The world data loaded, but no country features were available for World mode. Check the Natural Earth 1:10m TopoJSON object and its country geometries.');
      return;
    }

    bindEvents();
    renderMap();
    beginRound(currentFeatures, false);
    setupResizeHandling();
  }

  initialize();
})();
