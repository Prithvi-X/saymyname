export interface CuratedPrompt {
  id: string;
  text: string;
}

export interface CuratedTriviaQuestion {
  id: string;
  question: string;
  options: readonly [string, string, string, string];
  correctIndex: number;
}

export const DAILY_CONNECTION_PROMPTS: readonly CuratedPrompt[] = [
  { id: 'dp-01', text: 'What small thing made you smile today?' },
  { id: 'dp-02', text: 'If we had two free hours together tonight, what would we do?' },
  { id: 'dp-03', text: 'Which song has been stuck in your head this week?' },
  { id: 'dp-04', text: 'One place in India you want us to visit together first?' },
  { id: 'dp-05', text: 'What is something you learned recently outside coursework?' },
  { id: 'dp-06', text: 'What makes a long-distance week feel a little closer?' },
  { id: 'dp-07', text: 'Filter coffee, chai, or cold brew — and who makes it better?' },
  { id: 'dp-08', text: 'One comfort movie we should watch over a call?' },
  { id: 'dp-09', text: 'What is one goal you are quietly proud of this term?' },
  { id: 'dp-10', text: 'Describe your ideal quiet Sunday afternoon.' },
  { id: 'dp-11', text: 'Which food from your hometown do I have to try?' },
  { id: 'dp-12', text: 'What is a tiny habit of mine you actually find endearing?' },
  { id: 'dp-13', text: 'If we met at Paradox tomorrow, where would we hang out first?' },
  { id: 'dp-14', text: 'What helped you unwind after a long study block today?' },
  { id: 'dp-15', text: 'One book, podcast, or video essay worth sharing with me?' },
  { id: 'dp-16', text: 'Morning person or midnight owl — and what is our sweet spot?' },
  { id: 'dp-17', text: 'What is one thing you are looking forward to next month?' },
  { id: 'dp-18', text: 'Write a 5-word note for our next call.' },
];

export const WORD_SCRAMBLE_WORDS: readonly string[] = [
  'PARADOX', 'PYTHON', 'CALCULUS', 'MATRIX', 'VECTOR', 'SIGNAL',
  'CIRCUIT', 'COFFEE', 'MONSOON', 'CHENNAI', 'WEEKEND', 'PODCAST',
  'SUNSET', 'STARLIGHT', 'ORBIT', 'COMPASS', 'JOURNAL', 'PLAYLIST',
  'BALCONY', 'TERRACE', 'LIBRARY', 'NOTEBOOK', 'DIPLOMA', 'CAMPUS',
  'LANTERN', 'FILTER', 'CINEMA', 'MELODY', 'QUIET', 'INTERVAL',
];

export const TWENTY_QUESTIONS_PROMPTS: readonly CuratedPrompt[] = [
  { id: 'tq-01', text: 'What first caught your attention on my profile?' },
  { id: 'tq-02', text: 'What is a hobby you would pick up if time were unlimited?' },
  { id: 'tq-03', text: 'Best late-night snack during quiz prep?' },
  { id: 'tq-04', text: 'What does a genuinely supportive partner look like to you?' },
  { id: 'tq-05', text: 'A city that instantly puts you in a good mood?' },
  { id: 'tq-06', text: 'Most underrated study break activity?' },
  { id: 'tq-07', text: 'One opinion about food you will defend strongly?' },
  { id: 'tq-08', text: 'Do you prefer spontaneous plans or calm schedules?' },
];

export const IITM_BS_TRIVIA_BANK: readonly CuratedTriviaQuestion[] = [
  {
    id: 'tr-01',
    question: 'What is the annual flagship offline cultural & tech fest of the IITM BS programme?',
    options: ['Saarang', 'Paradox', 'Shaastra', 'Margazhi'],
    correctIndex: 1,
  },
  {
    id: 'tr-02',
    question: 'Which programming language powers most Data Science Foundations assignments?',
    options: ['C++', 'Rust', 'Python', 'PHP'],
    correctIndex: 2,
  },
  {
    id: 'tr-03',
    question: 'How many terms are there per year in the IITM BS academic calendar?',
    options: ['2', '3', '4', '1'],
    correctIndex: 1,
  },
  {
    id: 'tr-04',
    question: 'Which level comes immediately after Foundation in the BS pathway?',
    options: ['Masters', 'Diploma', 'PhD', 'Senior Year'],
    correctIndex: 1,
  },
  {
    id: 'tr-05',
    question: 'What does HTTP status code 418 famously mean?',
    options: ['Not Found', 'I am a teapot', 'Bad Gateway', 'Rate Limited'],
    correctIndex: 1,
  },
];

export function getUtcDayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Deterministic daily connection prompt selection keyed by utcDayKey.
 */
export function getDailyPromptForDay(utcDayKey: string): CuratedPrompt {
  let hash = 0;
  for (let i = 0; i < utcDayKey.length; i++) {
    hash = (hash * 31 + utcDayKey.charCodeAt(i)) >>> 0;
  }
  return DAILY_CONNECTION_PROMPTS[hash % DAILY_CONNECTION_PROMPTS.length];
}
