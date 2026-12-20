export interface StoryChapter {
  id: string;
  label: string;
  index: string;
}

export const STORY_CHAPTERS: readonly StoryChapter[] = [
  { id: 'hero', label: 'Intro', index: '01' },
  { id: 'how-it-works', label: 'How It Works', index: '02' },
  { id: 'eligibility', label: 'Eligibility', index: '03' },
  { id: 'privacy', label: 'Privacy & Consent', index: '04' },
  { id: 'begin-verification', label: 'Begin', index: '05' },
] as const;

export const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    accent: 'cyan' as const,
    side: 'left' as const,
    title: 'Discover verified peers',
    body: 'Browse adults aged 18+ who have completed institutional inbox confirmation and eligibility review.',
  },
  {
    number: '02',
    accent: 'blue' as const,
    side: 'right' as const,
    title: 'Express interest privately',
    body: 'Pass or send a private Like at your own pace without public counters, social feeds, or unsolicited messages.',
  },
  {
    number: '03',
    accent: 'rose' as const,
    side: 'left' as const,
    title: 'Connect after a mutual match',
    body: 'Direct chat unlocks only when both peers independently match. Calls and Together spaces require their own mutual consent.',
  },
] as const;

export interface ProgrammeTrackItem {
  code: string;
  title: string;
  pathways: string;
  domain: string;
}

export const APPROVED_PROGRAMME_FAMILIES: readonly ProgrammeTrackItem[] = [
  {
    code: 'DS',
    title: 'BS in Data Science and Applications',
    pathways: 'Foundation · Diploma · Degree',
    domain: '@ds.study.iitm.ac.in',
  },
  {
    code: 'ES',
    title: 'BS in Electronic Systems',
    pathways: 'Foundation · Diploma · Degree',
    domain: '@es.study.iitm.ac.in',
  },
  {
    code: 'AE',
    title: 'BS in Aeronautics and Space Technology',
    pathways: 'Approved Phase 1 track',
    domain: '@ae.study.iitm.ac.in',
  },
  {
    code: 'MG',
    title: 'BS in Management and Data Science',
    pathways: 'Approved Phase 1 track',
    domain: '@mg.study.iitm.ac.in',
  },
] as const;

export const CONSENT_PRINCIPLES = [
  {
    title: 'No stranger DMs',
    body: 'A Like alone never opens messaging. Conversations begin strictly after two verified peers match mutually.',
  },
  {
    title: 'Private interest',
    body: 'Your browsing stays quiet. Passing never sends notifications, and pending likes can be withdrawn before a match.',
  },
  {
    title: 'Explicit invitations for Calls and Together',
    body: 'Live audio sessions, cohort mini-games, and virtual date invitations activate only after clear acceptance by both peers.',
  },
  {
    title: 'Independent controls anytime',
    body: 'Block, report, unmatch, pause Discover visibility, or exit Relationship Mode individually without partner approval.',
  },
] as const;
