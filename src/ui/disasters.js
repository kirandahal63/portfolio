// Everything the AI helper can recognise. To teach it a new word, add it to the pattern (and to WORDS if typos of it should count too).
// [scene, name, what is needed if the tweet doesn't say, pattern]. A named disaster wins over a general one (see BROAD).
const FAIL = '(?:broke\\w*|break\\w*|breach\\w*|burst\\w*|collaps\\w*|crack\\w*|fail\\w*|fell|fallen|gave way|overflow\\w*|destroyed|damaged|outburst)'
const both = (a, b, gap = 4) => `\\b(?:${a})\\b(?:\\W+\\S+){0,${gap}}?\\W+${b}\\b|\\b${b}(?:\\W+\\S+){0,${gap}}?\\W+(?:${a})\\b`
const rx = (...p) => new RegExp(p.join('|'), 'i')

export const KINDS = [
  ['dam', 'Dam failure', 'Evacuation', rx(both('dams?|reservoir|embankment|levee|barrage|dyke|hydropower', FAIL), '\\bdam ?(?:break|burst)', 'बाँध (?:फुट|भत्क)')],
  ['glacier', 'Glacial outburst', 'Evacuation', rx('\\bglof\\b', '\\bglaci(?:al|ers?)\\b(?=.*(?:lake|burst|flood|collaps|broke|melt|fell))', '(?:lake|outburst|burst|flood|collaps\\w*).*\\bglaci(?:al|ers?)\\b', '\\bice lake', 'हिमताल')],
  ['flash', 'Flash flood', 'Evacuation', rx('\\bflash ?flood', '\\bsudden flood', '\\bcloud ?burst', '\\btorrent of (?:water|mud)', 'भेल')],
  ['wave', 'Tsunami', 'Move to high ground', rx('\\btsunami', '\\btidal wave', '\\b(?:giant|huge|massive|big) waves?\\b', 'सुनामी')],
  ['wave', 'Storm surge', 'Move to high ground', rx('\\bstorm ?surge', '\\bsea (?:level )?(?:is )?(?:rising|flood)', '\\bcoastal flood')],
  ['volcano', 'Volcanic eruption', 'Evacuation', rx('\\bvolcan', '\\berupt', '\\blava\\b(?! cake| lamp)', '\\bmagma', '\\bash ?(?:cloud|fall)', '\\bpyroclastic', '\\blahar', 'ज्वालामुखी', '\\bjwalamukhi')],
  ['meteor', 'Meteor impact', 'Medical help', rx('\\bmeteor(?:oid|ite)?s?\\b(?! shower)', '\\basteroid', '\\bspace ?rock', '\\bfireball', '\\bcomet\\b.*(?:hit|impact|crash|struck|strike)', 'उल्का')],
  ['blast', 'Nuclear explosion', 'Shelter and evacuate', rx('\\bnuclear\\b(?! family| physics| energy)(?=.*(?:explo|blast|bomb|attack|strike|war|weapon|disaster|accident|catastroph|detonat|missile|hit))', '(?:explo\\w*|blast|bomb\\w*|attack|detonat\\w*).*\\bnuclear', '\\bnukes?\\b|\\bnuked', '\\batom(?:ic)? ?(?:bomb|explosion|blast)', '\\bhydrogen bomb', '\\bmushroom cloud', 'परमाणु|आणविक')],
  ['gas', 'Radiation leak', 'Shelter and evacuate', rx('\\bradiation|\\bradioactive', '\\bnuclear (?:leak|plant|reactor|meltdown)', '\\breactor\\b.*(?:leak|melt|fail)', '\\bchernobyl|\\bfukushima')],
  ['avalanche', 'Avalanche', 'Rescue', rx('\\bavalanche', '\\bsnow ?slide', 'हिमपहिरो|हिमपहिरो', '\\bhim ?pahiro')],
  ['slide', 'Landslide', 'Rescue', rx('\\b(?:land|mud|rock) ?(?:slide|slip|fall|flow)', '\\bdebris flow', '\\b(?:hill|slope|hillside|cliff)\\b.*(?:collaps|gave way|came down|fell)', 'पहिरो', '\\bpahiro')],
  ['cyclone', 'Hurricane', 'Evacuation', rx('\\bhurricane')],
  ['cyclone', 'Typhoon', 'Evacuation', rx('\\btyphoon')],
  ['cyclone', 'Cyclone', 'Evacuation', rx('\\bcyclon', '\\btropical (?:storm|depression)', 'चक्रवात')],
  ['storm', 'Tornado', 'Medical help', rx('\\btornado', '\\btwister', '\\bwhirlwind', '\\bfunnel cloud', 'भुमरी')],
  ['dust', 'Dust storm', 'Stay indoors', rx('\\b(?:dust|sand) ?storm')],
  ['snow', 'Hailstorm', 'Stay indoors', rx('\\bhail(?:stones?|storm|ing)?\\b', 'असिना')],
  ['snow', 'Blizzard', 'Shelter and heating', rx('\\bblizzard', '\\bsnow ?storm', '\\bice ?storm', '\\bheavy snow', '\\bcold ?wave', '\\bsevere cold', 'हिमआँधी|शीतलहर')],
  ['bolt', 'Lightning storm', 'Stay indoors', rx('\\blightning\\b(?! (?:fast|speed|cable|port|mcqueen))', '\\bthunder', 'चट्याङ', '\\bchatt?yang')],
  ['heat', 'Heatwave', 'Water and shade', rx('\\bheat ?wave', '\\b(?:extreme|deadly|severe) heat', '\\bheat ?stroke', 'लु लाग')],
  ['heat', 'Drought', 'Water supply', rx('\\bdrought', '\\bno rain for', '\\bcrops? (?:are |is )?(?:dying|dried)', 'खडेरी', '\\bkhaderi')],
  ['heat', 'Famine', 'Food supply', rx('\\bfamine', '\\bstarvation', 'अनिकाल')],
  ['fire', 'Wildfire', 'Evacuation', rx('\\b(?:wild|forest|bush|jungle) ?fires?\\b', '\\b(?:forest|jungle)\\b.*\\b(?:burn|fire|blaze)', 'डढेलो', '\\bdadhelo')],
  ['quake', 'Earthquake', 'Keep watching', rx('\\bearth ?quake', '\\bquake', '\\btremors?\\b', '\\baftershock', '\\bseismic', '\\bground (?:is |was |started )?shaking', 'भूकम्प|भुकम्प|भूइँचालो', '\\bbhu(?:i|y)?(?:kamp|ka+mpa|chalo)')],
  ['quake', 'Sinkhole', 'Rescue', rx('\\bsink ?hole', '\\bground (?:collapsed|opened|caved)')],
  ['gas', 'Toxic leak', 'Evacuation', rx('\\b(?:gas|chemical|ammonia|chlorine)\\b.{0,20}\\b(?:leak|spill)', '\\b(?:toxic|poison\\w*) (?:gas|smoke|fumes|air|cloud)', '\\boil spill')],
  ['swarm', 'Locust swarm', 'Protect the crops', rx('\\blocusts?\\b', 'सलह')],
  ['aid', 'Disease outbreak', 'Medical help', rx('\\bepidemic', '\\bpandemic', '\\boutbreak', '\\bcholera', '\\bdengue', '\\bebola', 'महामारी')],
  ['aid', 'Crash', 'Medical help', rx('\\b(?:plane|aircraft|helicopter|flight|train|bus|truck|ferry|ship|boat|car)\\b.{0,20}\\b(?:crash\\w*|derail\\w*|sank|sunk|sinking|capsized)', '\\bderailed')],
]
// General words. They only count when nothing above matched.
export const BROAD = [
  ['fire', 'Explosion', 'Medical help', rx('\\bexplo(?:sion|ded|ding|des?)', '\\bblast(?:s|ed)?\\b', '\\bbomb(?:s|ing|ed)?\\b', '\\bcylinder burst', 'विस्फोट')],
  ['flood', 'Flood', 'Keep watching', rx('\\bfloods?\\b|\\bflooded|\\bflooding|\\bfloodwater', '\\bwater is (?!bottle)(?:up|rising|entering|inside|every|over|in|at|above|coming)', '\\briver\\b.*(?:ris|overflow|burst|high|broke|over|swollen|enter)', '\\boverflow', '\\bunder ?water', '\\binundat', '\\bsubmerged', '\\bdeluge', '\\bwaterlogg', 'बाढी|डुबान', '\\bba+dhi\\b')],
  ['fire', 'Fire', 'Keep watching', rx('\\bfires?\\b', '\\bsmoke\\b', '\\bburning', '\\bblaze', '\\bin flames', '\\binferno', 'आगो|आगलागी', '\\ba+go lag|\\ba+gala+gi')],
  ['storm', 'Storm', 'Keep watching', rx('\\bstorms?\\b', '\\bstrong winds?', '\\bgale\\b', '\\bwindstorm', 'हावाहुरी|हुरी|आँधी', '\\bhuri\\b|\\btoofan')],
  ['quake', 'Building collapse', 'Rescue', rx(both('buildings?|bridge|houses?|tunnel|mine|school|hospital|tower', 'collaps\\w*'))],
]
export const VAGUE = /\b(?:natural )?(?:disaster|calamity|catastrophe)\b|विपद|प्रकोप/i

// Correct spellings that typos are pulled towards.
const WORDS = `flood floods flooded flooding floodwater flashflood cloudburst river overflow overflowing underwater inundated submerged deluge hurricane hurricanes cyclone cyclones cyclonic typhoon typhoons tornado tornadoes tornados twister whirlwind
storm storms thunder thunderstorm lightning hailstorm hailstones blizzard snowstorm sandstorm duststorm windstorm heatwave heatstroke drought famine starvation earthquake earthquakes quake tremor tremors aftershock aftershocks seismic sinkhole
landslide landslides mudslide mudslides rockslide rockfall avalanche avalanches tsunami tsunamis volcano volcanoes volcanic eruption eruptions erupted erupting lava magma meteor meteors meteoroid meteoroids meteorite meteorites asteroid asteroids fireball
glacier glaciers glacial outburst collapse collapsed collapsing broken burst breached reservoir embankment nuclear radiation radioactive reactor explosion explosions exploded exploding bomb atomic blast
wildfire wildfires burning smoke forest epidemic pandemic outbreak cholera locust locusts chemical pahiro bhukampa trapped injured rescue`.split(/\s+/)
const KNOWN = new Set(WORDS)
// Typos too far from the right word to be found by counting letters.
const ALIAS = { flud: 'flood', fluds: 'floods', flodd: 'flood', flaud: 'flood', fludd: 'flood', phlood: 'flood', sunami: 'tsunami', sunamy: 'tsunami', tsunamy: 'tsunami', siklone: 'cyclone', siclone: 'cyclone', cyclon: 'cyclone', saiclone: 'cyclone', taifun: 'typhoon', tyfoon: 'typhoon', typhon: 'typhoon', tufan: 'toofan', harikane: 'hurricane', huricane: 'hurricane', erthquake: 'earthquake', earthquack: 'earthquake', fier: 'fire', fyre: 'fire', nuclar: 'nuclear', nuculer: 'nuclear', nucular: 'nuclear', newclear: 'nuclear', draught: 'drought', valcano: 'volcano', vulcano: 'volcano', strom: 'storm', stroms: 'storms', damm: 'dam', litning: 'lightning', lightening: 'lightning', litening: 'lightning', brocken: 'broken', brokn: 'broken' }
// Ordinary words that sit one or two letters away from a disaster word, so they must be left alone.
const LEAVE = new Set('astrid beaches beast benched blasts bleached boast braced branched breach breaches breasted breathe breathed breather breathes breeches broke broker burnt bursts burt burying bust buzzard chemically chemicals clerical clones collage collages collapses collared collars collated comical cycles cyclic cyclops deluxe droughts employed employing endemic epidemics epidermis equating equation equations erecting erection erections excluded excluding exclusion exclusions expanded expanding expansion expansions expended explode explodes exploited exploiting explore explored explorer explores exploring explosive explosives exposed exposing expulsion famines firewall firewalls floating flocking flogging floodgates floor floored flooring floors flopping flowing floyd folding food foods fooling footing forests forrest injure injures insured landline lighting locus maga magda magna mama mamma meteoric meter meters metroid outbreaks outbursts overblown overflows quaker quakes radiating radiator reactors realtor rector rescued rescues reservoirs rider riker riser riven rivera rivers rivet rockwell rover salvation sandstone smoked smoker smokes smokey smoky spoke stagnation stoke store stores stork stormy story tapped thunderstorms torpedoes trapper trevor tripped twisted twitter underrated undertaker whirling wildlife wilshire windsor'.split(' '))

// Number of single letter slips between two words (swapped neighbours count as one).
function slips(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const c = [i]
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1]
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (same ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1)
    }
    p2 = p; p = c
  }
  return p[b.length]
}
const single = (w) => w.replace(/(.)\1+/g, '$1') // floooood and flod both become flod
export function nearest(w) {
  if (KNOWN.has(w)) return w
  if (ALIAS[w]) return ALIAS[w]
  if (w.length < 4 || LEAVE.has(w)) return w
  let best = w, low = 9
  for (const k of WORDS) {
    if (k[0] !== w[0] || k.length < 5) continue
    const max = k.length > 7 ? 2 : 1, n = single(k) === single(w) ? 0.5 : slips(w, k, max)
    if (n <= max && n < low) { best = k; low = n }
  }
  return best
}
export const tidy = (text) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[a-z]+/g, nearest)

export function findDisaster(text) {
  const t = tidy(text)
  for (const list of [KINDS, BROAD]) {
    let hit = null, at = Infinity
    for (const k of list) { const i = t.search(k[3]); if (i >= 0 && i < at) { hit = k; at = i } }
    if (hit) return { t, scene: hit[0], name: hit[1], need: hit[2] }
  }
  return { t }
}
