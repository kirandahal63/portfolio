import { VAGUE, findDisaster } from './disasters'

// Sample tweets are invented. Keyword rules stand in for the trained classifier from the coursework.
export const samples = [
  { name: 'Flood near a school', text: 'Water is up to our windows near Riverside School. Two families on the roof, please send help' },
  { name: 'An exam joke', text: 'My exam was a total disaster lol, someone rescue me' },
  { name: 'Tornado in a village', text: 'Huge tornado just ripped the roofs off houses in Hillview. People are injured' },
  { name: 'Earthquake, people trapped', text: 'Strong earthquake in Stonebridge, a wall fell and people are trapped' },
]
// Signs that a disaster word is only a figure of speech, unless people are clearly in danger.
const JOKING = /\b(lol|haha+|lmao|exam|movie|film|song|album|game|match|outfit|hair|mixtape|party|meeting|assignment|sale|love life|had a blast|under fire|fire emoji|on fire today)\b/i
const LAUGHING = /\b(lol|lmao|rofl|haha+)\b|😂|🤣/i
const FIGURE = /\b(?:flood|storm|avalanche|tsunami|explosion|tornado|hurricane|volcano|landslide|blizzard) of (?!water|mud|snow|rock|fire|lava|debris|ash|ice|gas)/i
const FALSE_ALARM = /\b(?:false alarm|fake news|just a drill|mock drill|simulation|no (?:flood|fire|earthquake|tsunami|cyclone|hurricane|tornado|landslide|storm|danger)|not (?:a|an) (?:real )?(?:flood|fire|earthquake|tsunami|cyclone|hurricane|tornado|landslide|storm|disaster))\b/i
const DANGER = /\b(trapped|stuck|injur\w*|hurt|bleeding|killed|dead|died|missing|evacuat\w*|homes?|houses?|roofs?|villag\w*|famil\w*|victims?|casualt\w*|send help|need help|people)\b/i
// Caused by people, so the report just says "Disaster".
const HUMAN = new Set(['Dam failure', 'Nuclear explosion', 'Radiation leak', 'Toxic leak', 'Explosion', 'Building collapse', 'Crash'])
export function classify(text) {
  const { t, scene, name, need: usual } = findDisaster(text)
  const danger = DANGER.test(t), vague = !scene && VAGUE.test(t) && danger
  if (FALSE_ALARM.test(t)) return { yes: false, why: 'A false alarm' }
  if (LAUGHING.test(text) || FIGURE.test(t) || (JOKING.test(t) && !danger)) return { yes: false, why: 'Just an expression' }
  if (!scene && !vague) return { yes: false, why: 'No sign of a natural disaster' }
  const place = text.match(/\b(?:in|near|at)\s+((?:[A-Z][\w’']+\s?){1,3})/)?.[1].trim() ?? 'Not given'
  const need = /roof|trapped|stuck|rescue/i.test(t) ? 'Rescue' : /injur|hurt|bleed/i.test(t) ? 'Medical help' : /help/i.test(t) ? 'Help on site' : usual ?? 'Help on site'
  return { yes: true, type: scene ?? 'aid', name: name ?? 'Natural disaster', natural: !HUMAN.has(name), place, need }
}
