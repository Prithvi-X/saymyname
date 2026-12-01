/**
 * Synthetic Non-PII Mock Data for Phase 3 Pixel Signal Visual Prototypes.
 * Strict Boundaries:
 * - Zero real student identities, roll numbers, or photos.
 * - Preserves Phase 1 rules: 18+ only, 4 approved IITM BS tracks, mutual match required for chats.
 */

export interface MockProgrammeTrack {
  id: 'BS-DSA' | 'BS-ES' | 'BS-AST' | 'BS-MDS';
  name: string;
  shortCode: string;
  description: string;
}

export const APPROVED_MOCK_TRACKS: readonly MockProgrammeTrack[] = [
  {
    id: 'BS-DSA',
    name: 'Data Science and Applications',
    shortCode: 'BS-DSA',
    description: 'Approved non-campus BS track (Foundation / Diploma / BSc / BS)',
  },
  {
    id: 'BS-ES',
    name: 'Electronic Systems',
    shortCode: 'BS-ES',
    description: 'Approved non-campus BS track (Foundation / Diploma / BSc / BS)',
  },
  {
    id: 'BS-AST',
    name: 'Aeronautics and Space Technology',
    shortCode: 'BS-AST',
    description: 'Approved non-campus BS track (Foundation / Diploma / BSc / BS)',
  },
  {
    id: 'BS-MDS',
    name: 'Management and Data Science',
    shortCode: 'BS-MDS',
    description: 'Approved non-campus BS track (Foundation / Diploma / BSc / BS)',
  },
];

export interface MockDiscoverCandidate {
  id: string;
  displayName: string;
  age: number;
  programme: string;
  studyLevel: string;
  location: string;
  bio: string;
  promptQuestion: string;
  promptAnswer: string;
  interests: readonly string[];
  portraitTone: 'blue' | 'cyan' | 'rose';
  initials: string;
}

export const MOCK_DISCOVER_CANDIDATES: readonly MockDiscoverCandidate[] = [
  {
    id: 'cand-aarav',
    displayName: 'Aarav Mehta',
    age: 22,
    programme: 'Data Science and Applications',
    studyLevel: 'Diploma Level',
    location: 'Bengaluru, Karnataka',
    bio: 'Working through Machine Learning Foundations while building quiet acoustic playlists for late-night study blocks.',
    promptQuestion: 'Best study-break ritual during quiz week?',
    promptAnswer: 'Filter coffee at 10 PM, twenty minutes of walking outside, and no revision notes until morning.',
    interests: ['Statistical Modeling', 'South Indian Filter Coffee', 'Indie Cinema', 'Badminton'],
    portraitTone: 'blue',
    initials: 'AM',
  },
  {
    id: 'cand-meera',
    displayName: 'Meera Krishnan',
    age: 21,
    programme: 'Electronic Systems',
    studyLevel: 'Degree Level',
    location: 'Kochi, Kerala',
    bio: 'Balancing embedded lab work with weekend coastal trains. Looking for someone thoughtful who enjoys calm conversation over noise.',
    promptQuestion: 'A small thing that immediately feels like home?',
    promptAnswer: 'Heavy monsoon rain against an open veranda and a shared handwritten book recommendation.',
    interests: ['Embedded Hardware', 'Sketchbooks', 'Monsoon Drives', 'Chess'],
    portraitTone: 'cyan',
    initials: 'MK',
  },
  {
    id: 'cand-rohan',
    displayName: 'Rohan Kulkarni',
    age: 23,
    programme: 'Aeronautics and Space Technology',
    studyLevel: 'Foundation Level',
    location: 'Pune, Maharashtra',
    bio: 'Aerospace enthusiast catching up on orbital mechanics between freelance CAD projects and early-morning cycling.',
    promptQuestion: 'Ideal first virtual call after matching?',
    promptAnswer: 'Sharing where we grew up, what brought us to a remote BS track, and comparing late-night snacks.',
    interests: ['Orbital Mechanics', 'Road Cycling', 'Architecture', 'Podcasts'],
    portraitTone: 'rose',
    initials: 'RK',
  },
];

export interface MockChatMessage {
  id: string;
  sender: 'me' | 'partner';
  text?: string;
  timestamp: string;
  deliveryState?: 'delivered' | 'sending' | 'failed';
  voiceNote?: {
    durationLabel: string;
    bars: readonly number[];
  };
}

export interface MockChatThread {
  id: string;
  partnerName: string;
  partnerInitials: string;
  partnerProgramme: string;
  partnerLocation: string;
  lastPreview: string;
  lastTimestamp: string;
  unread?: boolean;
  portraitTone: 'blue' | 'cyan' | 'rose';
  messages: readonly MockChatMessage[];
}

export const MOCK_CHAT_THREADS: readonly MockChatThread[] = [
  {
    id: 'thread-meera',
    partnerName: 'Meera Krishnan',
    partnerInitials: 'MK',
    partnerProgramme: 'Electronic Systems · Degree',
    partnerLocation: 'Kochi, Kerala',
    lastPreview: 'Did the Week 7 embedded systems lab simulation work cleanly for you?',
    lastTimestamp: '21:14',
    unread: true,
    portraitTone: 'cyan',
    messages: [
      {
        id: 'm1',
        sender: 'partner',
        text: 'Glad we matched. Your note on coastal train routes actually reminded me of the Ernakulam evening passenger.',
        timestamp: '20:42',
      },
      {
        id: 'm2',
        sender: 'me',
        text: 'That is honestly the calmest 40 minutes of my week when travelling. How are End Term prep blocks going?',
        timestamp: '20:49',
        deliveryState: 'delivered',
      },
      {
        id: 'm3',
        sender: 'partner',
        text: 'Did the Week 7 embedded systems lab simulation work cleanly for you? My oscilloscope timing trace finally settled down tonight.',
        timestamp: '21:14',
      },
    ],
  },
  {
    id: 'thread-ananya',
    partnerName: 'Ananya Rao',
    partnerInitials: 'AR',
    partnerProgramme: 'Management & Data Science',
    partnerLocation: 'Hyderabad, Telangana',
    lastPreview: 'Voice note (0:24)',
    lastTimestamp: 'Yesterday',
    portraitTone: 'blue',
    messages: [
      {
        id: 'a1',
        sender: 'me',
        text: 'Still debating between doing two courses or three next term while working part-time.',
        timestamp: 'Yesterday',
        deliveryState: 'delivered',
      },
      {
        id: 'a2',
        sender: 'partner',
        voiceNote: {
          durationLabel: '0:24',
          bars: [25, 45, 70, 55, 85, 65, 40, 60, 90, 50, 35, 75, 45, 30],
        },
        timestamp: 'Yesterday',
      },
    ],
  },
  {
    id: 'thread-kabir',
    partnerName: 'Kabir Sengupta',
    partnerInitials: 'KS',
    partnerProgramme: 'Data Science & Applications',
    partnerLocation: 'Kolkata, West Bengal',
    lastPreview: 'Sunday trivia in Together sounds great after evening class.',
    lastTimestamp: 'Mon',
    portraitTone: 'rose',
    messages: [
      {
        id: 'k1',
        sender: 'partner',
        text: 'Sunday trivia in Together sounds great after evening class.',
        timestamp: 'Mon',
      },
    ],
  },
];
