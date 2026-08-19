const base = import.meta.env.BASE_URL;

/** 1600 x 1000 landscape frames. */
export const wide = (id: string) => `${base}img/h${id}.jpg`;

/** 700 x 900 portrait crops of the same scenes. */
export const tall = (id: string) => `${base}img/c${id}.jpg`;

export const WIDE_IDS = [
  '1015',
  '1016',
  '1018',
  '1019',
  '1022',
  '1029',
  '1033',
  '1036',
  '1039',
  '1043',
];

export const TALL_IDS = ['1015', '1018', '1019', '1036', '1039', '1043'];

export const WIDE = WIDE_IDS.map(wide);
export const TALL = TALL_IDS.map(tall);
