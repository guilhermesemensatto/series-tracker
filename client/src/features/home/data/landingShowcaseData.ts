export type LandingVariant = 'a' | 'b' | 'c';

export interface ShowcaseTitle {
  id: number;
  title: string;
  year: string;
  poster: string;
  backdrop: string;
  statusKey: 'statusWatching' | 'statusCompleted' | 'statusPlanToWatch';
  statusColor: string;
  progress: string;
  pct: number;
  rating: string;
  nextEpisode?: string;
  endedLabel?: string;
}

export const TMDB_W1280 = 'https://image.tmdb.org/t/p/w1280';
export const TMDB_W500 = 'https://image.tmdb.org/t/p/w500';

export const CANONICAL_SCENES = {
  breakingBadBackdrop: `${TMDB_W1280}/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg`,
  ozymandiasHero: `${TMDB_W1280}/k80r5JYO4LLrPJbWDXmlg7IxRMI.jpg`,
  severanceBackdrop: `${TMDB_W1280}/ixgFmf1X59PUZam2qbAfskx2gQr.jpg`,
  severanceStill: `${TMDB_W1280}/dzx8D2B0ELncXuCNwtPCags43Q.jpg`,
  betterCallSaulBackdrop: `${TMDB_W1280}/rfxryDIv8huejujg4JueDJx8zCz.jpg`,
  betterCallSaulStill: `${TMDB_W1280}/6LyuDjUF25URomldgcJmtxAHpLt.jpg`,
  theBoysBackdrop: `${TMDB_W1280}/bq28ajZaoMyzEIm6REelqyqtEDZ.jpg`,
  theBoysStill: `${TMDB_W1280}/3ceSUHi5eQjRuxHBe61pjcZbe5r.jpg`,
  darkBackdrop: `${TMDB_W1280}/3jDXL4Xvj3AzDOF6UH1xeyHW8MH.jpg`,
  strangerThingsBackdrop: `${TMDB_W1280}/9P4IIMYY3HifqeruZq0ZZ9g7YUi.jpg`,
} as const;

export const OZYMANDIAS_STILLS = [
  {
    id: 'desert',
    url: `${TMDB_W1280}/k80r5JYO4LLrPJbWDXmlg7IxRMI.jpg`,
    labelEn: 'To’hajiilee Desert',
    labelPt: 'Deserto de To’hajiilee',
  },
  {
    id: 'barrel',
    url: `${TMDB_W1280}/3cEVM4peZW2r2HiKVzxDjmBLJxD.jpg`,
    labelEn: 'The Final Stand',
    labelPt: 'O Confronto Final',
  },
  {
    id: 'home',
    url: `${TMDB_W1280}/s9QORY5rrwzQpTCTgNdBRyKehtL.jpg`,
    labelEn: 'Albuquerque Fallout',
    labelPt: 'Ruína em Albuquerque',
  },
  {
    id: 'escape',
    url: `${TMDB_W1280}/zW45l8PiIGGGOXxqUHupvOUtaLN.jpg`,
    labelEn: 'Point of No Return',
    labelPt: 'Ponto sem Retorno',
  },
] as const;

export const SHOWCASE_LIBRARY: ShowcaseTitle[] = [
  {
    id: 1396,
    title: 'Breaking Bad',
    year: '2008',
    poster: `${TMDB_W500}/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg`,
    backdrop: CANONICAL_SCENES.breakingBadBackdrop,
    statusKey: 'statusCompleted',
    statusColor: 'var(--status-completed-fg)',
    progress: '62/62',
    pct: 100,
    rating: '5.0',
    endedLabel: '2013',
  },
  {
    id: 95396,
    title: 'Severance',
    year: '2022',
    poster: `${TMDB_W500}/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg`,
    backdrop: CANONICAL_SCENES.severanceBackdrop,
    statusKey: 'statusWatching',
    statusColor: 'var(--status-watching-fg)',
    progress: '17/19',
    pct: 89,
    rating: '4.9',
    nextEpisode: 'S02E09',
  },
  {
    id: 60059,
    title: 'Better Call Saul',
    year: '2015',
    poster: `${TMDB_W500}/fC2HDm5t0kHl7mTm7jxMR31b7by.jpg`,
    backdrop: CANONICAL_SCENES.betterCallSaulBackdrop,
    statusKey: 'statusCompleted',
    statusColor: 'var(--status-completed-fg)',
    progress: '63/63',
    pct: 100,
    rating: '5.0',
    endedLabel: '2022',
  },
  {
    id: 76479,
    title: 'The Boys',
    year: '2019',
    poster: `${TMDB_W500}/in1R2dDc421JxsoRWaIIAqVI2KE.jpg`,
    backdrop: CANONICAL_SCENES.theBoysBackdrop,
    statusKey: 'statusWatching',
    statusColor: 'var(--status-watching-fg)',
    progress: '32/40',
    pct: 80,
    rating: '4.6',
    nextEpisode: 'S05E01',
  },
  {
    id: 70523,
    title: 'Dark',
    year: '2017',
    poster: `${TMDB_W500}/wiiyc3m6HKaQhFBYeuM7ySCNQsG.jpg`,
    backdrop: CANONICAL_SCENES.darkBackdrop,
    statusKey: 'statusPlanToWatch',
    statusColor: 'var(--status-plan-fg)',
    progress: '10/26',
    pct: 38,
    rating: '4.8',
    endedLabel: '2020',
  },
  {
    id: 66732,
    title: 'Stranger Things',
    year: '2016',
    poster: `${TMDB_W500}/uOOtwVbSr4QDjAGIifLDwpb2Pdl.jpg`,
    backdrop: CANONICAL_SCENES.strangerThingsBackdrop,
    statusKey: 'statusCompleted',
    statusColor: 'var(--status-completed-fg)',
    progress: '42/42',
    pct: 100,
    rating: '4.7',
    endedLabel: '2025',
  },
];

export const UPCOMING_DEMO_ITEMS = [
  {
    show: 'Severance',
    episode: 'S02E09 · The After Hours',
    poster: `${TMDB_W500}/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg`,
    dayBadgeEn: 'Tomorrow',
    dayBadgePt: 'Amanhã',
    month: 'FRI',
    day: '26',
    highlight: true,
  },
  {
    show: 'The Boys',
    episode: 'S05E01 · Season Premiere',
    poster: `${TMDB_W500}/in1R2dDc421JxsoRWaIIAqVI2KE.jpg`,
    dayBadgeEn: 'In 4 days',
    dayBadgePt: 'Em 4 dias',
    month: 'TUE',
    day: '30',
    highlight: false,
  },
] as const;

export const ENDED_DEMO_ITEMS = [
  {
    show: 'Better Call Saul',
    poster: `${TMDB_W500}/fC2HDm5t0kHl7mTm7jxMR31b7by.jpg`,
    endedEn: 'Ended · 6 Seasons',
    endedPt: 'Finalizada · 6 Temps.',
  },
  {
    show: 'Breaking Bad',
    poster: `${TMDB_W500}/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg`,
    endedEn: 'Ended · 5 Seasons',
    endedPt: 'Finalizada · 5 Temps.',
  },
] as const;
