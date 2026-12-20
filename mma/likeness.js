// Cosmetic dimensions are normalized sliders. Keep the same keys for saves and peers.
export const features = {
  Head: 'Head width|Face length|Head shape|Skull length|Back of head|Crown|Forehead|Temples',
  'Jaw & chin':
    'Jaw width|Jaw angle|Jaw definition|Jaw position|Jowls|Chin width|Chin length|Chin projection|Chin shape|Chin cleft',
  Cheeks:
    'Cheekbones|Cheekbone height|Cheekbone width|Cheek fullness|Smile lines',
  Eyes: 'Eye size|Eye spacing|Eye height|Eye tilt|Eye depth|Eye opening|Lid crease|Hooded lids|Inner corner fold|Under the eyes',
  Brows:
    'Brow height|Brow ridge|Brow angle|Brow arch|Brow thickness|Brow length|Brow gap',
  Nose: 'Nose width|Nose length|Nose projection|Nose bridge|Bridge width|Nose tip|Tip angle|Nostril flare',
  Mouth:
    'Mouth width|Mouth height|Lip fullness|Upper lip|Lower lip|Lip projection|Mouth corners|Cupid’s bow|Philtrum',
  Ears: 'Ear size|Ear angle|Ear height|Ear tilt|Ear lobes|Cauliflower ear',
}
export const featureKey = (name) => name.replace(/[^a-z]/gi, '')
for (const part in features) features[part] = features[part].split('|')
export const detail = Object.fromEntries(
  Object.values(features)
    .flat()
    .map((name) => [featureKey(name), name]),
)
export const cosmetics = {
  backInk: 0,
  armInk: 0,
  legInk: 0,
  kit: 0,
  taunt1: 1,
  taunt2: 2,
  taunt3: 5,
  win1: 0,
  win2: 3,
  win3: 4,
  ...Object.fromEntries(Object.keys(detail).map((k) => [k, 0])),
}
export const haircuts = [
  'Shaved',
  'Crop',
  'Curls',
  'Parted',
  'Top knot',
  'High fade',
  'Slick back',
  'Crew cut',
  'Mohawk',
  'Afro',
  'Curtains',
  'Long waves',
  'Braids',
  'Quiff',
  'High top',
  'Ponytail',
  'Faux hawk',
  'Buzz cut',
]
export const beards = [
  'Clean',
  'Chin strap',
  'Moustache',
  'Full beard',
  'Stubble',
  'Goatee',
  'Handlebar',
  'Sideburns',
  'Soul patch',
  'Short boxed',
  'Anchor',
  'Van Dyke',
]
export const gestures = [
  'Arms up',
  'Glove touch',
  'Was that it?',
  'Salute',
  'Respect',
  'Come on',
]
export const tones = [
  '#f0b189',
  '#bd7049',
  '#834329',
  '#522e26',
  '#f9ceb1',
  '#321d1a',
  '#ffddc0',
  '#e0a07b',
  '#bd815f',
  '#9d5a3a',
  '#62331f',
  '#472b21',
  '#271919',
]
export const irises = [
  '#342119',
  '#457159',
  '#2b4d73',
  '#97521b',
  '#90afbe',
  '#567680',
  '#202026',
  '#9c802b',
  '#87a691',
  '#91a1c7',
  '#483749',
  '#241216',
]
export const dyes = [
  '#201820',
  '#69371d',
  '#db9e42',
  '#b63624',
  '#e7e1d9',
  '#3051a1',
  '#453027',
  '#151416',
  '#ac7146',
  '#647376',
  '#964498',
  '#1e6050',
]
export const cosmeticLimits = {
  ...Object.fromEntries(Object.keys(detail).map((k) => [k, [-100, 100]])),
  ...Object.fromEntries(
    Object.keys(cosmetics)
      .filter((k) => /^(taunt|win)/.test(k))
      .map((k) => [k, [0, 5]]),
  ),
  backInk: [0, 3],
  armInk: [0, 3],
  legInk: [0, 3],
  kit: [0, 3],
  tattoo: [0, 3],
  skin: [0, tones.length - 1],
  hair: [0, haircuts.length - 1],
  dye: [0, dyes.length - 1],
  beard: [0, beards.length - 1],
  eyes: [0, irises.length - 1],
  guard: [0, 6],
}
