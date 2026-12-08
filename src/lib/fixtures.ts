/**
 * Auto-Beam stub data.
 *
 * Every screen reads from this module only. When the database milestone lands,
 * replace these exports with queries against Netlify Database — the shapes here
 * are intended to map 1:1 onto tables (see PLAN.md).
 */

export type EventStatus = 'registration' | 'upcoming' | 'live' | 'completed'
export type Discipline = 'Circuit' | 'Hillclimb' | 'Endurance' | 'Sprint'

export interface Ruleset {
  id: string
  name: string
  version: string
  summary: string
  /** Maximum power-to-weight in hp per tonne (kerb weight, no driver) */
  maxHpPerTonne: number
  minWeightKg: number
  maxDisplacementCc: number
  /** Tyre width formula: base + perHundredKg × (weight − refWeight)/100, floored to 5 mm, clamped to max */
  tyre: { frontBaseMm: number; rearBaseMm: number; refWeightKg: number; perHundredKgMm: number; maxMm: number }
  modelYear: { min: number; max: number }
  drivetrains: string[]
  aspirations: string[]
  fuels: string[]
  maxQualityPoints: number
  maxPrice: number
  gameVersion: string
  history: { version: string; date: string; note: string }[]
}

export interface Round {
  round: number
  name: string
  venue: string
  date: string
  status: 'completed' | 'next' | 'scheduled'
  laps?: number
  /** [driverId, gap in seconds | 'DNF'] — first entry is the winner, gap is total race time */
  results?: [string, number | 'DNF'][]
  fastestLap?: { driverId: string; time: string }
}

export interface EventDoc {
  title: string
  kind: 'Supplementary Regulations' | 'Technical Regulations' | 'Schedule' | 'Bulletin' | 'Entry List'
  version: string
  date: string
  size: string
}

export interface CompEvent {
  slug: string
  name: string
  series: string
  discipline: Discipline
  className: string
  status: EventStatus
  start: string
  end: string
  registration: { opens: string; closes: string; submissionDeadline: string; maxEntries: number; entries: number }
  rulesetId: string
  venueSummary: string
  image: string
  blurb: string
  description: string[]
  organisers: string[]
  rounds: Round[]
  documents: EventDoc[]
  entrants: string[]
  pointsSystem: number[]
}

export interface Driver {
  id: string
  name: string
  handle: string
  country: string
  teamId: string | null
  number: number
  joined: string
}

export interface Team {
  id: string
  name: string
  short: string
  marque: string
  color: string
  founded: string
  base: string
  description: string
}

export interface Announcement {
  id: string
  date: string
  title: string
  tag: 'Regulations' | 'Results' | 'Registration' | 'Series' | 'Schedule'
  eventSlug?: string
  body: string
  author: string
}

export const DISCORD_URL = 'https://discord.com'

export const POINTS_STD = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]

export const rulesets: Ruleset[] = [
  {
    id: 'ab-gt-26',
    name: 'Auto-Beam GT',
    version: 'rev C',
    summary: 'Front- or mid-engined grand tourers with a strict power-to-weight cap and progressive tyre allowance.',
    maxHpPerTonne: 312,
    minWeightKg: 1180,
    maxDisplacementCc: 5200,
    tyre: { frontBaseMm: 245, rearBaseMm: 275, refWeightKg: 1200, perHundredKgMm: 10, maxMm: 315 },
    modelYear: { min: 2012, max: 2026 },
    drivetrains: ['RWD', 'AWD'],
    aspirations: ['Naturally aspirated', 'Turbocharged'],
    fuels: ['Super unleaded', 'Premium unleaded'],
    maxQualityPoints: 3,
    maxPrice: 185000,
    gameVersion: 'Automation 4.3 · BeamNG 0.36',
    history: [
      { version: 'rev C', date: '2026-11-02', note: 'Power cap lowered from 320 to 312 hp/t after Round 1 balance review.' },
      { version: 'rev B', date: '2026-09-14', note: 'Rear tyre base widened to 275 mm; AWD permitted with 40 kg ballast.' },
      { version: 'rev A', date: '2026-08-01', note: 'Initial publication for the Winter Series.' },
    ],
  },
  {
    id: 'ab-hill-open',
    name: 'Hillclimb Open',
    version: 'rev A',
    summary: 'Short-wheelbase road cars for timed mountain runs. Light, nimble and road-legal trims only.',
    maxHpPerTonne: 245,
    minWeightKg: 850,
    maxDisplacementCc: 2500,
    tyre: { frontBaseMm: 205, rearBaseMm: 215, refWeightKg: 950, perHundredKgMm: 10, maxMm: 245 },
    modelYear: { min: 1985, max: 2005 },
    drivetrains: ['FWD', 'RWD', 'AWD'],
    aspirations: ['Naturally aspirated', 'Turbocharged'],
    fuels: ['Regular unleaded', 'Super unleaded'],
    maxQualityPoints: 2,
    maxPrice: 42000,
    gameVersion: 'Automation 4.3 · BeamNG 0.36',
    history: [{ version: 'rev A', date: '2026-11-20', note: 'Initial publication for Kessler Ridge.' }],
  },
  {
    id: 'ab-hatch-16',
    name: 'Hatch 1.6',
    version: 'rev B',
    summary: 'Front-wheel-drive hatchbacks under 1.6 litres. Spec-tyre racing on a budget.',
    maxHpPerTonne: 175,
    minWeightKg: 980,
    maxDisplacementCc: 1600,
    tyre: { frontBaseMm: 195, rearBaseMm: 195, refWeightKg: 1000, perHundredKgMm: 5, maxMm: 215 },
    modelYear: { min: 1995, max: 2015 },
    drivetrains: ['FWD'],
    aspirations: ['Naturally aspirated'],
    fuels: ['Regular unleaded'],
    maxQualityPoints: 0,
    maxPrice: 24500,
    gameVersion: 'Automation 4.3 · BeamNG 0.36',
    history: [
      { version: 'rev B', date: '2026-12-01', note: 'Model year window extended to 2015.' },
      { version: 'rev A', date: '2025-12-10', note: 'Used for Hatch Heroes Cup 2026.' },
    ],
  },
  {
    id: 'ab-endurance',
    name: 'Endurance Prototype',
    version: 'rev D',
    summary: 'Closed-cockpit prototypes built for reliability. Fuel economy and service intervals matter as much as pace.',
    maxHpPerTonne: 520,
    minWeightKg: 930,
    maxDisplacementCc: 4000,
    tyre: { frontBaseMm: 285, rearBaseMm: 315, refWeightKg: 950, perHundredKgMm: 15, maxMm: 345 },
    modelYear: { min: 2018, max: 2026 },
    drivetrains: ['RWD'],
    aspirations: ['Naturally aspirated', 'Turbocharged'],
    fuels: ['Race fuel'],
    maxQualityPoints: 5,
    maxPrice: 900000,
    gameVersion: 'Automation 4.3 · BeamNG 0.35',
    history: [
      { version: 'rev D', date: '2026-09-28', note: 'Minimum weight +20 kg; refuelling stops mandatory every 50 minutes.' },
      { version: 'rev C', date: '2025-10-03', note: 'Displacement limit reduced to 4.0 L.' },
    ],
  },
  {
    id: 'ab-touring',
    name: 'Touring Car',
    version: 'rev B',
    summary: 'Four-door saloons on a level playing field. Contact is expected, retirements are not.',
    maxHpPerTonne: 230,
    minWeightKg: 1250,
    maxDisplacementCc: 2000,
    tyre: { frontBaseMm: 235, rearBaseMm: 235, refWeightKg: 1250, perHundredKgMm: 5, maxMm: 255 },
    modelYear: { min: 2000, max: 2020 },
    drivetrains: ['FWD', 'RWD'],
    aspirations: ['Turbocharged'],
    fuels: ['Super unleaded'],
    maxQualityPoints: 1,
    maxPrice: 60000,
    gameVersion: 'Automation 4.3 · BeamNG 0.35',
    history: [
      { version: 'rev B', date: '2026-07-22', note: 'Turbocharged engines mandatory.' },
      { version: 'rev A', date: '2025-06-30', note: 'Initial publication.' },
    ],
  },
]

export const teams: Team[] = [
  { id: 'kestrel', name: 'Kestrel Dynamics', short: 'KES', marque: 'Kestrel', color: '#ec6f2d', founded: '2023', base: 'Manchester, UK', description: 'Aero-obsessed outfit that builds narrow, low-drag cars and lives in the slipstream. Two-time GT champions.' },
  { id: 'halden', name: 'Halden Motorworks', short: 'HAL', marque: 'Halden', color: '#86a872', founded: '2022', base: 'Gothenburg, SE', description: 'Scandinavian engineering collective known for bulletproof engines and conservative setups that finish every race.' },
  { id: 'sidewinder', name: 'Sidewinder Racing', short: 'SDW', marque: 'Sidewinder', color: '#dcb24f', founded: '2024', base: 'Valencia, ES', description: 'Aggressive mid-engined designs and late-braking drivers. First win came at the 2026 Autumn Touring Trophy.' },
  { id: 'vantablack', name: 'Vantablack Engineering', short: 'VBE', marque: 'Vanta', color: '#8f9bb3', founded: '2021', base: 'Osaka, JP', description: 'The oldest team in the paddock. Meticulous telemetry review and a habit of finding a tenth in every corner.' },
  { id: 'coldstart', name: 'Coldstart Garage', short: 'CSG', marque: 'Coldstart', color: '#6fa3a8', founded: '2025', base: 'Porto Alegre, BR', description: 'Small-budget privateers turned full team. Specialists in turbocharged four-cylinders and endurance strategy.' },
  { id: 'brakeless', name: 'Brakeless Collective', short: 'BRK', marque: 'Brakeless', color: '#c77d9b', founded: '2024', base: 'Guadalajara, MX', description: 'A loose alliance of hillclimb fanatics. Build light, drive flat, ask questions later.' },
]

export const drivers: Driver[] = [
  { id: 'okonkwo', name: 'Mira Okonkwo', handle: 'okonkwo', country: 'GB', teamId: 'kestrel', number: 17, joined: '2023-04-11' },
  { id: 'lindqvist', name: 'Jonas Lindqvist', handle: 'jlq', country: 'SE', teamId: 'halden', number: 4, joined: '2022-09-02' },
  { id: 'arcos', name: 'Tomás Arcos', handle: 'tarcos', country: 'ES', teamId: 'sidewinder', number: 31, joined: '2024-01-19' },
  { id: 'hayashi', name: 'Ren Hayashi', handle: 'rennsport', country: 'JP', teamId: 'vantablack', number: 8, joined: '2021-06-30' },
  { id: 'brandt', name: 'Freya Brandt', handle: 'frey', country: 'DE', teamId: 'halden', number: 44, joined: '2023-02-14' },
  { id: 'mcallister', name: 'Callum McAllister', handle: 'cal_mca', country: 'GB', teamId: 'coldstart', number: 22, joined: '2025-03-08' },
  { id: 'nowak', name: 'Piotr Nowak', handle: 'pnowak', country: 'PL', teamId: 'kestrel', number: 71, joined: '2023-11-27' },
  { id: 'dubois', name: 'Élodie Dubois', handle: 'elo', country: 'FR', teamId: 'sidewinder', number: 9, joined: '2024-05-05' },
  { id: 'reyes', name: 'Marco Reyes', handle: 'mreyes_', country: 'MX', teamId: 'brakeless', number: 63, joined: '2024-08-16' },
  { id: 'sato', name: 'Aiko Sato', handle: 'sato.ai', country: 'JP', teamId: 'vantablack', number: 12, joined: '2022-01-09' },
  { id: 'ferreira', name: 'Bruno Ferreira', handle: 'bferr', country: 'BR', teamId: 'coldstart', number: 27, joined: '2025-03-08' },
  { id: 'kowalczyk', name: 'Hanna Kowalczyk', handle: 'hkow', country: 'PL', teamId: 'brakeless', number: 5, joined: '2024-10-21' },
  { id: 'oduya', name: 'Daniel Oduya', handle: 'oduya', country: 'KE', teamId: null, number: 88, joined: '2025-07-02' },
  { id: 'varga', name: 'Levente Varga', handle: 'lvarga', country: 'HU', teamId: null, number: 50, joined: '2026-02-12' },
]

const ALL = drivers.map((d) => d.id)

export const events: CompEvent[] = [
  {
    slug: 'gt-winter-series-2026',
    name: 'GT Winter Series',
    series: '2026/27 Championship',
    discipline: 'Circuit',
    className: 'GT',
    status: 'live',
    start: '2026-11-15',
    end: '2027-02-21',
    registration: { opens: '2026-08-01', closes: '2026-10-20', submissionDeadline: '2026-11-01', maxEntries: 16, entries: 14 },
    rulesetId: 'ab-gt-26',
    venueSummary: 'Six rounds · Hirochi Raceway, West Coast USA, Italy',
    image: '/img/hero.png',
    blurb: 'Six-round GT championship under the rev C power cap. Two rounds down, Hirochi night race next.',
    description: [
      'The flagship Auto-Beam championship. Entrants design a GT car in Automation to the Auto-Beam GT ruleset, export it to BeamNG.drive, and race it across six rounds through the winter.',
      'Cars are scrutineered once before Round 1. Revisions after approval are limited to setup changes and the balance-of-performance adjustments published in official bulletins.',
    ],
    organisers: ['Ren Hayashi', 'Steward panel: Q. Abara, L. Moreau'],
    rounds: [
      { round: 1, name: 'Hirochi Opener', venue: 'Hirochi Raceway', date: '2026-11-15', status: 'completed', laps: 24,
        results: [['okonkwo', 2864.218], ['lindqvist', 3.412], ['hayashi', 4.087], ['arcos', 9.554], ['brandt', 11.902], ['sato', 15.37], ['nowak', 18.026], ['dubois', 22.811], ['mcallister', 31.447], ['ferreira', 38.06], ['reyes', 51.219], ['kowalczyk', 64.733], ['oduya', 'DNF'], ['varga', 'DNF']],
        fastestLap: { driverId: 'okonkwo', time: '1:58.441' } },
      { round: 2, name: 'Coastline 200', venue: 'West Coast USA — Highway Loop', date: '2026-11-29', status: 'completed', laps: 18,
        results: [['hayashi', 3121.904], ['okonkwo', 0.884], ['arcos', 6.212], ['lindqvist', 7.03], ['sato', 12.556], ['nowak', 14.118], ['brandt', 19.74], ['mcallister', 24.39], ['dubois', 28.005], ['oduya', 40.662], ['ferreira', 55.13], ['varga', 61.874], ['reyes', 'DNF'], ['kowalczyk', 'DNF']],
        fastestLap: { driverId: 'arcos', time: '2:51.006' } },
      { round: 3, name: 'Hirochi Night Race', venue: 'Hirochi Raceway', date: '2026-12-13', status: 'next', laps: 30 },
      { round: 4, name: 'Passo Grande', venue: 'Italy — Mountain Circuit', date: '2027-01-10', status: 'scheduled', laps: 14 },
      { round: 5, name: 'Harbour Sprint', venue: 'West Coast USA — Industrial', date: '2027-01-31', status: 'scheduled', laps: 26 },
      { round: 6, name: 'Finale', venue: 'Hirochi Raceway — Full Layout', date: '2027-02-21', status: 'scheduled', laps: 36 },
    ],
    documents: [
      { title: 'Supplementary Regulations', kind: 'Supplementary Regulations', version: 'v1.2', date: '2026-11-02', size: '214 KB' },
      { title: 'Auto-Beam GT Technical Regulations', kind: 'Technical Regulations', version: 'rev C', date: '2026-11-02', size: '388 KB' },
      { title: 'Season Calendar & Session Times', kind: 'Schedule', version: 'v3', date: '2026-11-20', size: '96 KB' },
      { title: 'Bulletin 04 — Round 2 steward decisions', kind: 'Bulletin', version: '04', date: '2026-11-30', size: '61 KB' },
      { title: 'Approved Entry List', kind: 'Entry List', version: 'final', date: '2026-11-08', size: '43 KB' },
    ],
    entrants: ALL,
    pointsSystem: POINTS_STD,
  },
  {
    slug: 'kessler-ridge-hillclimb',
    name: 'Kessler Ridge Hillclimb',
    series: 'Single event',
    discipline: 'Hillclimb',
    className: 'Open Road',
    status: 'registration',
    start: '2027-01-24',
    end: '2027-01-24',
    registration: { opens: '2026-12-01', closes: '2027-01-05', submissionDeadline: '2027-01-12', maxEntries: 30, entries: 11 },
    rulesetId: 'ab-hill-open',
    venueSummary: 'Utah — Canyon Pass, 6.8 km, 3 timed runs',
    image: '/img/hillclimb.png',
    blurb: 'Three timed runs up a 6.8 km canyon pass. Eighties and nineties road cars only.',
    description: [
      'A one-day timed hillclimb for light, period-correct road cars. Each entrant gets one sighting run and three timed runs; the best run counts.',
      'Registration is open now. Submit your Automation export by 12 January for scrutineering.',
    ],
    organisers: ['Marco Reyes', 'Hanna Kowalczyk'],
    rounds: [
      { round: 1, name: 'Sighting & Timed Runs', venue: 'Utah — Canyon Pass', date: '2027-01-24', status: 'scheduled' },
    ],
    documents: [
      { title: 'Event Guide & Run Order Rules', kind: 'Supplementary Regulations', version: 'v1.0', date: '2026-12-01', size: '152 KB' },
      { title: 'Hillclimb Open Technical Regulations', kind: 'Technical Regulations', version: 'rev A', date: '2026-11-20', size: '201 KB' },
    ],
    entrants: ['reyes', 'kowalczyk', 'varga', 'oduya', 'dubois', 'brandt', 'mcallister', 'nowak', 'ferreira', 'arcos', 'sato'],
    pointsSystem: POINTS_STD,
  },
  {
    slug: 'hatch-heroes-cup-2027',
    name: 'Hatch Heroes Cup',
    series: '2027 Cup',
    discipline: 'Sprint',
    className: 'Hatch 1.6',
    status: 'upcoming',
    start: '2027-03-06',
    end: '2027-04-17',
    registration: { opens: '2026-12-20', closes: '2027-02-10', submissionDeadline: '2027-02-20', maxEntries: 24, entries: 0 },
    rulesetId: 'ab-hatch-16',
    venueSummary: 'Four sprint rounds · Automation Test Track, East Coast USA',
    image: '/img/paddock.png',
    blurb: 'Budget front-drive hatchbacks, sprint races, reverse-grid finals. Registration opens 20 December.',
    description: [
      'The entry-level Auto-Beam cup. Strict price cap, zero quality points and spec tyres keep the field tight and the racing close.',
      'Each round runs a qualifying sprint and a reverse-grid feature race.',
    ],
    organisers: ['Callum McAllister'],
    rounds: [
      { round: 1, name: 'Test Track Sprint', venue: 'Automation Test Track', date: '2027-03-06', status: 'scheduled', laps: 10 },
      { round: 2, name: 'Belasco Streets', venue: 'East Coast USA — Town', date: '2027-03-20', status: 'scheduled', laps: 12 },
      { round: 3, name: 'Test Track Reverse', venue: 'Automation Test Track — Reverse', date: '2027-04-03', status: 'scheduled', laps: 10 },
      { round: 4, name: 'Harbourfront Final', venue: 'East Coast USA — Harbour', date: '2027-04-17', status: 'scheduled', laps: 14 },
    ],
    documents: [{ title: 'Hatch 1.6 Technical Regulations', kind: 'Technical Regulations', version: 'rev B', date: '2026-12-01', size: '176 KB' }],
    entrants: [],
    pointsSystem: POINTS_STD,
  },
  {
    slug: 'nordhafen-6-hours-2026',
    name: 'Nordhafen 6 Hours',
    series: 'Endurance Classic',
    discipline: 'Endurance',
    className: 'Prototype',
    status: 'completed',
    start: '2026-11-07',
    end: '2026-11-07',
    registration: { opens: '2026-09-01', closes: '2026-10-10', submissionDeadline: '2026-10-20', maxEntries: 14, entries: 12 },
    rulesetId: 'ab-endurance',
    venueSummary: 'Italy — Grand Prix layout, 6 hours',
    image: '/img/paddock.png',
    blurb: 'Six hours, mandatory refuelling and only nine cars at the flag. Lindqvist won by a lap.',
    description: [
      'Auto-Beam\'s longest race. Reliability, fuel economy and pit strategy decided this year\'s race long before the final hour.',
    ],
    organisers: ['Bruno Ferreira', 'Ren Hayashi'],
    rounds: [
      { round: 1, name: 'Race', venue: 'Italy — Grand Prix layout', date: '2026-11-07', status: 'completed', laps: 142,
        results: [['lindqvist', 21644.73], ['ferreira', 151.2], ['sato', 188.92], ['okonkwo', 201.55], ['mcallister', 260.1], ['brandt', 377.38], ['hayashi', 402.66], ['nowak', 519.04], ['dubois', 611.7], ['arcos', 'DNF'], ['reyes', 'DNF'], ['varga', 'DNF']],
        fastestLap: { driverId: 'hayashi', time: '2:24.880' } },
    ],
    documents: [
      { title: 'Final Classification', kind: 'Bulletin', version: 'final', date: '2026-11-08', size: '58 KB' },
      { title: 'Endurance Prototype Technical Regulations', kind: 'Technical Regulations', version: 'rev D', date: '2026-09-28', size: '412 KB' },
    ],
    entrants: ['lindqvist', 'ferreira', 'sato', 'okonkwo', 'mcallister', 'brandt', 'hayashi', 'nowak', 'dubois', 'arcos', 'reyes', 'varga'],
    pointsSystem: POINTS_STD.map((p) => p * 2),
  },
  {
    slug: 'autumn-touring-trophy-2026',
    name: 'Autumn Touring Trophy',
    series: '2026 Trophy',
    discipline: 'Circuit',
    className: 'Touring',
    status: 'completed',
    start: '2026-09-12',
    end: '2026-10-24',
    registration: { opens: '2026-07-01', closes: '2026-08-20', submissionDeadline: '2026-08-30', maxEntries: 16, entries: 13 },
    rulesetId: 'ab-touring',
    venueSummary: 'Three rounds · East Coast USA, Hirochi Raceway',
    image: '/img/hero.png',
    blurb: 'Three rounds of door-to-door saloon racing. Sidewinder\'s first title, settled at the final corner.',
    description: ['Turbocharged four-door saloons on a level playing field. Contact is expected, retirements are not.'],
    organisers: ['Élodie Dubois'],
    rounds: [
      { round: 1, name: 'Belasco Sprint', venue: 'East Coast USA — Town', date: '2026-09-12', status: 'completed', laps: 16,
        results: [['arcos', 1984.11], ['okonkwo', 1.902], ['brandt', 2.615], ['hayashi', 5.338], ['dubois', 7.801], ['lindqvist', 9.27], ['kowalczyk', 13.6], ['nowak', 15.009], ['reyes', 20.48], ['mcallister', 22.1], ['ferreira', 30.77], ['sato', 'DNF'], ['oduya', 'DNF']],
        fastestLap: { driverId: 'brandt', time: '2:02.317' } },
      { round: 2, name: 'Hirochi Short', venue: 'Hirochi Raceway — Short', date: '2026-10-03', status: 'completed', laps: 22,
        results: [['okonkwo', 2210.5], ['arcos', 0.418], ['dubois', 3.952], ['lindqvist', 6.07], ['sato', 8.14], ['hayashi', 10.66], ['brandt', 12.02], ['oduya', 18.35], ['nowak', 19.9], ['kowalczyk', 27.44], ['reyes', 33.0], ['mcallister', 'DNF'], ['ferreira', 'DNF']],
        fastestLap: { driverId: 'okonkwo', time: '1:39.880' } },
      { round: 3, name: 'Harbour Finale', venue: 'East Coast USA — Harbour', date: '2026-10-24', status: 'completed', laps: 20,
        results: [['arcos', 2402.77], ['dubois', 2.31], ['okonkwo', 2.94], ['hayashi', 4.48], ['lindqvist', 8.9], ['brandt', 9.05], ['sato', 14.2], ['nowak', 16.63], ['kowalczyk', 21.7], ['oduya', 25.1], ['reyes', 39.36], ['ferreira', 44.8], ['mcallister', 'DNF']],
        fastestLap: { driverId: 'dubois', time: '1:58.002' } },
    ],
    documents: [
      { title: 'Final Championship Standings', kind: 'Bulletin', version: 'final', date: '2026-10-25', size: '49 KB' },
      { title: 'Touring Car Technical Regulations', kind: 'Technical Regulations', version: 'rev B', date: '2026-07-22', size: '233 KB' },
    ],
    entrants: ['arcos', 'okonkwo', 'brandt', 'hayashi', 'dubois', 'lindqvist', 'kowalczyk', 'nowak', 'reyes', 'mcallister', 'ferreira', 'sato', 'oduya'],
    pointsSystem: POINTS_STD,
  },
]

export const announcements: Announcement[] = [
  { id: 'a5', date: '2026-12-06', title: 'Round 3 session times confirmed: Hirochi Night Race', tag: 'Schedule', eventSlug: 'gt-winter-series-2026', author: 'Ren Hayashi',
    body: 'Qualifying opens 18:30 UTC on Saturday 13 December, race start 19:15 UTC. Lobby password will be posted in #gt-winter 30 minutes before.' },
  { id: 'a4', date: '2026-12-01', title: 'Kessler Ridge Hillclimb registration is open', tag: 'Registration', eventSlug: 'kessler-ridge-hillclimb', author: 'Marco Reyes',
    body: '30 entries available. Submissions close 12 January. Please read the Hillclimb Open regulations before building — model year window is 1985–2005.' },
  { id: 'a3', date: '2026-12-01', title: 'Hatch 1.6 ruleset updated to rev B', tag: 'Regulations', author: 'Callum McAllister',
    body: 'The model year window now extends to 2015. Everything else is unchanged from the 2026 cup.' },
  { id: 'a2', date: '2026-11-30', title: 'GT Winter Series Round 2 results are final', tag: 'Results', eventSlug: 'gt-winter-series-2026', author: 'Steward panel',
    body: 'Hayashi takes the win by 0.884 s. No post-race penalties were applied. Okonkwo leads the championship by 4 points.' },
  { id: 'a1', date: '2026-11-08', title: 'Nordhafen 6 Hours: final classification published', tag: 'Results', eventSlug: 'nordhafen-6-hours-2026', author: 'Bruno Ferreira',
    body: 'Lindqvist wins for Halden Motorworks by more than a lap. Nine of twelve starters were classified.' },
]

/* ──────────────────────────────────────────────────────────────
 * Lookups & derived data
 * ────────────────────────────────────────────────────────────── */

export const getEvent = (slug: string) => events.find((e) => e.slug === slug)
export const getDriver = (id: string) => drivers.find((d) => d.id === id)
export const getTeam = (id: string | null) => (id ? teams.find((t) => t.id === id) : undefined)
export const getRuleset = (id: string) => rulesets.find((r) => r.id === id)

const CAR_MODELS: Record<string, string[]> = {
  kestrel: ['Merlin', 'Hobby', 'Peregrine'],
  halden: ['Vigr', 'Skarv', 'Tind'],
  sidewinder: ['Asp', 'Mamba', 'Krait'],
  vantablack: ['Umbra', 'Noctis', 'Kage'],
  coldstart: ['Ember', 'Pavio', 'Brasa'],
  brakeless: ['Mk 3', 'Mk 5', 'Mk 7'],
}

/** Name of the car a driver entered in a given event (stand-in for vehicle submissions). */
export function carFor(driverId: string, event: CompEvent): string {
  const d = getDriver(driverId)
  if (!d) return '—'
  const idx = (event.slug.length + d.number) % 3
  if (!d.teamId) {
    const own = { oduya: ['Savanna RS', 'Savanna GT', 'Savanna Evo'], varga: ['Puszta 2.0', 'Puszta S', 'Puszta RX'] } as Record<string, string[]>
    return own[d.id]?.[idx] ?? 'Privateer'
  }
  const team = getTeam(d.teamId)!
  return `${team.marque} ${CAR_MODELS[team.id][idx]} ${event.className === 'Prototype' ? 'P1' : event.className === 'GT' ? 'GT' : ''}`.trim()
}

export interface StandingRow {
  driverId: string
  points: number
  wins: number
  podiums: number
  starts: number
  best: number | null
  perRound: (number | null)[]
}

export function driverStandings(event: CompEvent): StandingRow[] {
  const map = new Map<string, StandingRow>()
  for (const id of event.entrants) {
    map.set(id, { driverId: id, points: 0, wins: 0, podiums: 0, starts: 0, best: null, perRound: event.rounds.map(() => null) })
  }
  event.rounds.forEach((round, ri) => {
    round.results?.forEach(([id, gap], pos) => {
      const row = map.get(id)
      if (!row) return
      row.starts++
      const finished = gap !== 'DNF'
      const pts = finished ? (event.pointsSystem[pos] ?? 0) + (round.fastestLap?.driverId === id && pos < 10 ? 1 : 0) : 0
      row.points += pts
      row.perRound[ri] = finished ? pts : -1
      if (finished && pos === 0) row.wins++
      if (finished && pos < 3) row.podiums++
      if (finished && (row.best === null || pos + 1 < row.best)) row.best = pos + 1
    })
  })
  return [...map.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || (a.best ?? 99) - (b.best ?? 99))
}

export interface TeamStandingRow {
  teamId: string
  points: number
  wins: number
  drivers: string[]
}

export function teamStandings(event: CompEvent): TeamStandingRow[] {
  const map = new Map<string, TeamStandingRow>()
  for (const row of driverStandings(event)) {
    const d = getDriver(row.driverId)
    if (!d?.teamId) continue
    const t = map.get(d.teamId) ?? { teamId: d.teamId, points: 0, wins: 0, drivers: [] }
    t.points += row.points
    t.wins += row.wins
    t.drivers.push(d.id)
    map.set(d.teamId, t)
  }
  return [...map.values()].sort((a, b) => b.points - a.points || b.wins - a.wins)
}

/** All-time ranking across every event with results. */
export function careerRankings() {
  const rows = new Map<string, { driverId: string; points: number; wins: number; podiums: number; starts: number; events: number }>()
  for (const ev of events) {
    const st = driverStandings(ev)
    for (const r of st) {
      if (!r.starts) continue
      const c = rows.get(r.driverId) ?? { driverId: r.driverId, points: 0, wins: 0, podiums: 0, starts: 0, events: 0 }
      c.points += r.points
      c.wins += r.wins
      c.podiums += r.podiums
      c.starts += r.starts
      c.events++
      rows.set(r.driverId, c)
    }
  }
  return [...rows.values()].sort((a, b) => b.points - a.points || b.wins - a.wins)
}

export function teamCareerRankings() {
  const rows = new Map<string, { teamId: string; points: number; wins: number; podiums: number; titles: number }>()
  for (const t of teams) rows.set(t.id, { teamId: t.id, points: 0, wins: 0, podiums: 0, titles: 0 })
  for (const ev of events) {
    const st = driverStandings(ev)
    for (const r of st) {
      const tid = getDriver(r.driverId)?.teamId
      if (!tid) continue
      const row = rows.get(tid)!
      row.points += r.points
      row.wins += r.wins
      row.podiums += r.podiums
    }
    if (ev.status === 'completed') {
      const champ = teamStandings(ev)[0]
      if (champ) rows.get(champ.teamId)!.titles++
    }
  }
  return [...rows.values()].sort((a, b) => b.points - a.points)
}

export const eventsWithResults = () => events.filter((e) => e.rounds.some((r) => r.results))
