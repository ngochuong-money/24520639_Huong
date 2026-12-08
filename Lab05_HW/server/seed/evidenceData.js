const investigationSource =
  'https://e.vnexpress.net/news/sports/other-sports/vietnam-s-pubg-players-himass-tanvuu-banned-for-life-over-korean-gamer-s-stream-sniping-accusation-5124104.html';

const initialReportSource =
  'https://justiceforpubgvn.com/en';

const archiveSource =
  'https://justiceforpubgvn.com/en';

const timeline = [
  {
    date: '2026-09-17',
    title: 'Competition dispute',
    description:
      'A dispute concerning access to external match information emerged.',
    sourceUrl: initialReportSource,
  },
  {
    date: '2026-09-20',
    title: 'Investigation update',
    description:
      'The organizer acknowledged shortcomings in its initial handling of the incident.',
    sourceUrl: initialReportSource,
  },
  {
    date: '2026-09-23',
    title: 'Investigation findings and sanctions',
    description:
      'KRAFTON announced permanent sanctions and described an appeal process.',
    sourceUrl: investigationSource,
  },
];

const records = [
  {
    evidenceKey: 'himass-day-1',
    title: 'Himass — Day 1 evidence reference',
    playerTag: 'Himass',
    stage: 'Day 1',
    sourceUrl: archiveSource,
  },
  {
    evidenceKey: 'tanvuu-day-1',
    title: 'TanVuu — Day 1 evidence reference',
    playerTag: 'TanVuu',
    stage: 'Day 1',
    sourceUrl: archiveSource,
  },
  {
    evidenceKey: 'himass-investigation',
    title: 'Himass — Investigation record',
    playerTag: 'Himass',
    stage: 'Investigation',
    sourceUrl: investigationSource,
  },
  {
    evidenceKey: 'tanvuu-investigation',
    title: 'TanVuu — Investigation record',
    playerTag: 'TanVuu',
    stage: 'Investigation',
    sourceUrl: investigationSource,
  },
];

export const evidenceData = records.map((record) => ({
  ...record,
  description:
    'Source-backed reference record. Original clip and telemetry measurements have not been independently verified.',
  tournament: 'PUBG Asia Stars 2026',
  videoUrl: null,
  thumbnailUrl: null,
  fps: null,
  verticalRecoilDeg: null,
  syncOffsetMs: null,
  verificationStatus: 'unverified',
  measurementMethod: 'Not measured',
  banTimeline: timeline,
}));
