/** Russian month names by grammatical case (index 0 = January). */
export type MonthGrammaticalCase =
  | 'nominative'
  | 'genitive'
  | 'dative'
  | 'prepositional'
  | 'instrumental';

const RU_MONTHS: Record<MonthGrammaticalCase, readonly string[]> = {
  nominative: [
    'январь',
    'февраль',
    'март',
    'апрель',
    'май',
    'июнь',
    'июль',
    'август',
    'сентябрь',
    'октябрь',
    'ноябрь',
    'декабрь'
  ],
  genitive: [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря'
  ],
  dative: [
    'январю',
    'февралю',
    'марту',
    'апрелю',
    'маю',
    'июню',
    'июлю',
    'августу',
    'сентябрю',
    'октябрю',
    'ноябрю',
    'декабрю'
  ],
  prepositional: [
    'январе',
    'феврале',
    'марте',
    'апреле',
    'мае',
    'июне',
    'июле',
    'августе',
    'сентябре',
    'октябре',
    'ноябре',
    'декабре'
  ],
  instrumental: [
    'январём',
    'февралём',
    'мартом',
    'апрелем',
    'маем',
    'июнем',
    'июлем',
    'августом',
    'сентябрём',
    'октябрём',
    'ноябрём',
    'декабрём'
  ]
};

/** Short labels for charts (янв., февр., …). */
const RU_MONTHS_SHORT = [
  'янв.',
  'февр.',
  'мар.',
  'апр.',
  'май',
  'июн.',
  'июл.',
  'авг.',
  'сен.',
  'окт.',
  'нояб.',
  'дек.'
] as const;

export function formatRussianMonthShort(ym: string): string {
  const [, month] = ym.split('-').map(Number);
  return RU_MONTHS_SHORT[month - 1];
}

export function formatRussianMonth(
  ym: string,
  grammaticalCase: MonthGrammaticalCase,
  withYear = true
): string {
  const [year, month] = ym.split('-').map(Number);
  const name = RU_MONTHS[grammaticalCase][month - 1];
  if (!withYear) return name;
  return `${name} ${year} г.`;
}

export function formatRussianDayMonth(
  date: Date,
  grammaticalCase: MonthGrammaticalCase = 'genitive'
): string {
  const name = RU_MONTHS[grammaticalCase][date.getMonth()];
  return `${date.getDate()} ${name}`;
}

export function formatRussianDayMonthYear(
  date: Date,
  grammaticalCase: MonthGrammaticalCase = 'genitive'
): string {
  return `${formatRussianDayMonth(date, grammaticalCase)} ${date.getFullYear()} г.`;
}
