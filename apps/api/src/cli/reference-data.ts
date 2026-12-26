import type { CompetitionLevel, SportId } from '@unboxtalent/shared';

/** ISO 3166-1 codes for the African Union's member states. */
export const COUNTRIES: Record<string, string> = {
  DZ: 'Algeria', AO: 'Angola', BJ: 'Benin', BW: 'Botswana', BF: 'Burkina Faso', BI: 'Burundi', CV: 'Cabo Verde',
  CM: 'Cameroon', CF: 'Central African Republic', TD: 'Chad', KM: 'Comoros', CG: 'Congo', CD: 'Congo (DRC)',
  CI: 'Côte d’Ivoire', DJ: 'Djibouti', EG: 'Egypt', GQ: 'Equatorial Guinea', ER: 'Eritrea', SZ: 'Eswatini',
  ET: 'Ethiopia', GA: 'Gabon', GM: 'Gambia', GH: 'Ghana', GN: 'Guinea', GW: 'Guinea-Bissau', KE: 'Kenya',
  LS: 'Lesotho', LR: 'Liberia', LY: 'Libya', MG: 'Madagascar', MW: 'Malawi', ML: 'Mali', MR: 'Mauritania',
  MU: 'Mauritius', MA: 'Morocco', MZ: 'Mozambique', NA: 'Namibia', NE: 'Niger', NG: 'Nigeria', RW: 'Rwanda',
  EH: 'Western Sahara', ST: 'São Tomé and Príncipe', SN: 'Senegal', SC: 'Seychelles', SL: 'Sierra Leone', SO: 'Somalia',
  ZA: 'South Africa', SS: 'South Sudan', SD: 'Sudan', TZ: 'Tanzania', TG: 'Togo', TN: 'Tunisia', UG: 'Uganda',
  ZM: 'Zambia', ZW: 'Zimbabwe',
};

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi',
  'Edo', 'Ekiti', 'Enugu', 'Federal Capital Territory', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi',
  'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba',
  'Yobe', 'Zamfara',
];

type Position = [code: string, name: string, group: string, mapX: number, mapY: number];
type Metric = [key: string, name: string, shortLabel: string, valueType: 'INTEGER' | 'DECIMAL' | 'PERCENT', maxValue: number];

/** Marker positions are percentages of the playing area. Football attacks up the page; the hoop is at the top. */
export const SPORT_DATA: Record<SportId, { name: string; positions: Position[]; metrics: Metric[]; competitions: [string, CompetitionLevel, string | null][] }> = {
  football: {
    name: 'Football',
    positions: [
      ['GK', 'Goalkeeper', 'Goalkeeper', 50, 92],
      ['RB', 'Right back', 'Defender', 86, 72],
      ['CB', 'Centre back', 'Defender', 50, 77],
      ['LB', 'Left back', 'Defender', 14, 72],
      ['DM', 'Defensive midfielder', 'Midfielder', 50, 61],
      ['CM', 'Central midfielder', 'Midfielder', 50, 47],
      ['RM', 'Right midfielder', 'Midfielder', 86, 47],
      ['LM', 'Left midfielder', 'Midfielder', 14, 47],
      ['AM', 'Attacking midfielder', 'Midfielder', 50, 32],
      ['RW', 'Right winger', 'Forward', 84, 22],
      ['LW', 'Left winger', 'Forward', 16, 22],
      ['ST', 'Striker', 'Forward', 50, 14],
    ],
    metrics: [
      ['appearances', 'Appearances', 'Apps', 'INTEGER', 100],
      ['minutes', 'Minutes played', 'Mins', 'INTEGER', 12000],
      ['goals', 'Goals', 'Goals', 'INTEGER', 200],
      ['assists', 'Assists', 'Assists', 'INTEGER', 200],
      ['cleanSheets', 'Clean sheets', 'CS', 'INTEGER', 100],
      ['saves', 'Saves', 'Saves', 'INTEGER', 1000],
      ['tackles', 'Tackles won', 'Tackles', 'INTEGER', 1000],
      ['interceptions', 'Interceptions', 'Int', 'INTEGER', 1000],
      ['yellowCards', 'Yellow cards', 'YC', 'INTEGER', 50],
      ['redCards', 'Red cards', 'RC', 'INTEGER', 20],
    ],
    competitions: [
      ['Nigeria Premier Football League', 'PROFESSIONAL', 'NG'],
      ['Nigeria National League', 'PROFESSIONAL', 'NG'],
      ['Nigeria Nationwide League One', 'NATIONAL', 'NG'],
      ['Nigeria Women Football League', 'PROFESSIONAL', 'NG'],
      ['President Federation Cup', 'NATIONAL', 'NG'],
      ['State football league', 'STATE', null],
      ['Academy or youth league', 'ACADEMY', null],
      ['School competition', 'SCHOOL', null],
      ['Community or grassroots tournament', 'GRASSROOTS', null],
      ['International youth tournament', 'INTERNATIONAL', null],
    ],
  },
  basketball: {
    name: 'Basketball',
    positions: [
      ['PG', 'Point guard', 'Guard', 50, 78],
      ['SG', 'Shooting guard', 'Guard', 82, 60],
      ['SF', 'Small forward', 'Forward', 14, 48],
      ['PF', 'Power forward', 'Forward', 70, 34],
      ['C', 'Centre', 'Centre', 38, 24],
    ],
    metrics: [
      ['appearances', 'Appearances', 'Games', 'INTEGER', 120],
      ['minutes', 'Minutes played', 'Mins', 'INTEGER', 6000],
      ['points', 'Points', 'Pts', 'INTEGER', 6000],
      ['rebounds', 'Rebounds', 'Reb', 'INTEGER', 3000],
      ['assists', 'Assists', 'Ast', 'INTEGER', 2000],
      ['steals', 'Steals', 'Stl', 'INTEGER', 1000],
      ['blocks', 'Blocks', 'Blk', 'INTEGER', 1000],
      ['fieldGoalPct', 'Field goal percentage', 'FG%', 'PERCENT', 100],
      ['threePointPct', 'Three-point percentage', '3P%', 'PERCENT', 100],
      ['freeThrowPct', 'Free throw percentage', 'FT%', 'PERCENT', 100],
    ],
    competitions: [
      ['Nigeria Premier Basketball League', 'PROFESSIONAL', 'NG'],
      ['National Division One (basketball)', 'NATIONAL', 'NG'],
      ['State basketball league', 'STATE', null],
      ['Academy or youth league', 'ACADEMY', null],
      ['School competition', 'SCHOOL', null],
      ['Community or grassroots tournament', 'GRASSROOTS', null],
      ['International youth tournament', 'INTERNATIONAL', null],
    ],
  },
};

/** Seasons that run across two years, plus calendar years for competitions that use them. */
export function seasonsUntil(year: number): { name: string; startDate: Date; endDate: Date }[] {
  return Array.from({ length: 8 }, (_, index) => year - index).flatMap((start) => [
    { name: `${start}/${String(start + 1).slice(2)}`, startDate: new Date(Date.UTC(start, 7, 1)), endDate: new Date(Date.UTC(start + 1, 6, 31)) },
    { name: String(start), startDate: new Date(Date.UTC(start, 0, 1)), endDate: new Date(Date.UTC(start, 11, 31)) },
  ]);
}
