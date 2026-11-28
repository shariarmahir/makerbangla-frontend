export const challengeEntryOptions = ["Paid · quote per team", "Free", "Fee announced by Makerbangla"] as const;

export type TeamChallenge = {
  slug: string;
  title: string;
  track: string;
  summary: string;
  product: string;
  tone: "navy" | "sky" | "yellow";
  level: "Beginner" | "Intermediate";
  audience: string;
  teamSize: string;
  duration: string;
  entry: (typeof challengeEntryOptions)[number];
  rewards?: string;
  brief: string;
  deliverables: readonly string[];
  criteria: readonly { label: string; weight: number }[];
  equipment: readonly string[];
};

export type ManagedChallenge = TeamChallenge & { published: boolean };

export const teamChallenges: readonly TeamChallenge[] = [
  {
    slug: "breadboard-fault-finder",
    title: "Breadboard Fault Finder",
    track: "Circuit design",
    summary: "Trace faults on a low-voltage circuit and use your measurements to prove the repair.",
    product: "digital-multimeter",
    tone: "navy",
    level: "Beginner",
    audience: "School clubs and first-year teams",
    teamSize: "2–4 makers",
    duration: "90 minutes",
    entry: "Paid · quote per team",
    brief: "Your team receives a 5 V LED indicator circuit with wiring and component faults. Compare the physical layout with its schematic, use continuity and voltage readings to isolate each fault, then restore both indicators and demonstrate their behaviour.",
    deliverables: ["An annotated schematic with the faults marked", "Before-and-after voltage readings", "A working indicator circuit and a short repair walkthrough"],
    criteria: [
      { label: "Diagnostic reasoning", weight: 40 },
      { label: "Working circuit and safe wiring", weight: 35 },
      { label: "Measurement record", weight: 25 },
    ],
    equipment: ["breadboard-830", "digital-multimeter", "resistor-kit", "jumper-wire-set"],
  },
  {
    slug: "sensor-signal-sprint",
    title: "Sensor Signal Sprint",
    track: "Embedded electronics",
    summary: "Build a distance alert, calibrate it and make the output stable against noisy readings.",
    product: "arduino-uno-r3",
    tone: "sky",
    level: "Intermediate",
    audience: "College and university teams",
    teamSize: "2–4 makers",
    duration: "2 hours",
    entry: "Paid · quote per team",
    brief: "Use an Arduino Uno and an ultrasonic sensor to classify targets into near, middle and far zones. Calibrate against measured distances and show how the output behaves as a target moves across a boundary.",
    deliverables: ["A wired prototype with three distinct output states", "Readings at three known distances", "A wiring diagram and a short explanation of the filtering logic"],
    criteria: [
      { label: "Repeatable readings", weight: 40 },
      { label: "Stable zone transitions", weight: 35 },
      { label: "Documentation and demonstration", weight: 25 },
    ],
    equipment: ["arduino-uno-r3", "hc-sr04-ultrasonic-sensor", "breadboard-830", "jumper-wire-set"],
  },
  {
    slug: "precision-rover",
    title: "Precision Rover",
    track: "Robotics and mechanical design",
    summary: "Build a two-wheel rover, tune its steering and measure how consistently it stops on target.",
    product: "robot-wheel-65mm",
    tone: "yellow",
    level: "Intermediate",
    audience: "Technical clubs and university teams",
    teamSize: "3–5 makers",
    duration: "3 hours",
    entry: "Paid · quote per team",
    brief: "Build a small battery-powered rover from a chassis, two gear motors and a motor driver. Drive a marked L-shaped path and stop within the target zone. Record three runs and explain how mounting, gearing or control changes reduced the error.",
    deliverables: ["A working rover and annotated chassis layout", "A three-run log with path and stopping errors", "A short demonstration of one design improvement"],
    criteria: [
      { label: "Path accuracy and repeatability", weight: 45 },
      { label: "Mechanical and electrical assembly", weight: 30 },
      { label: "Test evidence and iteration", weight: 25 },
    ],
    equipment: ["arduino-uno-r3", "tt-gear-motor-pair", "robot-wheel-65mm", "l298n-motor-driver"],
  },
];

export const scopes = ["Bangladesh", "International"] as const;
export const audiences = ["School", "College", "University", "Open to all"] as const;
export const entryTypes = ["Free", "Paid", "Check organizer"] as const;
export const competitionStatuses = ["Entry window", "Upcoming", "Entries closed", "Past edition", "Check schedule"] as const;

export type Competition = {
  slug: string;
  title: string;
  organizer: string;
  category: string;
  scope: (typeof scopes)[number];
  audiences: readonly (typeof audiences)[number][];
  entry: (typeof entryTypes)[number];
  fee: string;
  timing: string;
  entryOpensAt?: string;
  entryClosesAt?: string;
  scheduleEnd?: string;
  recognition?: string;
  summary: string;
  eligibility: string;
  nextStep: string;
  source: `https://${string}`;
};

export const competitions: readonly Competition[] = [
  {
    slug: "wfeo-sustainable-transport-hackathon-2027",
    title: "WFEO Sustainable Transport Hackathon 2027",
    organizer: "World Federation of Engineering Organizations",
    category: "Transport engineering",
    scope: "International",
    audiences: ["University"],
    entry: "Free",
    fee: "Free entry",
    timing: "Submissions due 12 December 2026, 23:59 UTC",
    entryOpensAt: "2026-09-14T00:00:00Z",
    entryClosesAt: "2026-12-13T00:00:00Z",
    scheduleEnd: "2027-03-05T00:00:00+01:00",
    recognition: "Cash prizes for the top three teams",
    summary: "Develop a practical engineering solution for inclusive mobility, cleaner transport or resilient urban systems.",
    eligibility: "Teams of 3–5. Each team needs an engineering student or engineer under 30 as its lead. Check the organizer’s rules for members under 18.",
    nextStep: "Review the four briefs, register as an individual, then form your team and submit your proposal, recorded presentation and team photo.",
    source: "https://worldengineeringday.net/hackathon/",
  },
  {
    slug: "cie-global-student-challenge-2027",
    title: "CIE Global Student Challenge 2027",
    organizer: "International Commission on Illumination",
    category: "Lighting and design",
    scope: "International",
    audiences: ["University"],
    entry: "Free",
    fee: "Free entry",
    timing: "Submission window 5 January–15 March 2027",
    entryOpensAt: "2027-01-05T00:00:00+01:00",
    entryClosesAt: "2027-03-16T00:00:00+01:00",
    scheduleEnd: "2027-04-21T00:00:00+02:00",
    recognition: "CIE prizes and certificates for award recipients",
    summary: "Use AI-assisted visualisation to explain a scientific, architectural or design idea about light.",
    eligibility: "Currently enrolled undergraduate, master’s and doctoral students in any discipline. Enter individually or with up to six students.",
    nextStep: "Read the official announcement and prepare a written submission and a 1–3 minute video. The organizer may close the portal early if it reaches capacity.",
    source: "https://www.cie.co.at/news/cie-global-student-challenge-2027",
  },
  {
    slug: "bangladesh-physics-olympiad-2027",
    title: "Bangladesh Physics Olympiad 2027",
    organizer: "Bangladesh Physics Olympiad",
    category: "Physics",
    scope: "Bangladesh",
    audiences: ["School", "College"],
    entry: "Check organizer",
    fee: "See the organizer for current fees",
    timing: "17th edition • regional and national rounds",
    summary: "Test your physics problem-solving skills through one of four grade-based categories.",
    eligibility: "Grades 5–12 or equivalent. The organizer lists the group for each grade and requirements for the national round.",
    nextStep: "Check the official notice for your regional round and the national-round instructions if you have qualified.",
    source: "https://www.bdpho.org/",
  },
  {
    slug: "blue-ai-challenge-2026-27",
    title: "Blue AI Challenge 2026–27",
    organizer: "Bangladesh Maritime University",
    category: "Maritime technology",
    scope: "Bangladesh",
    audiences: ["University"],
    entry: "Check organizer",
    fee: "See the organizer for fee information",
    timing: "Final 11 January 2027 • registration deadline 15 November 2026",
    entryClosesAt: "2026-11-16T00:00:00+06:00",
    scheduleEnd: "2027-01-12T00:00:00+06:00",
    recognition: "Participation certificates and awards for top teams",
    summary: "Develop a solution that uses AI to address a problem in Bangladesh’s maritime sector.",
    eligibility: "The announcement invites students across departments to enter in teams of 3–5. Confirm institutional eligibility with the organizer.",
    nextStep: "Review the official announcement for the venue, challenge topics and eligibility.",
    source: "https://bmu.edu.bd/news-events/103",
  },
  {
    slug: "wro-international-final-2026",
    title: "World Robot Olympiad International Final 2026",
    organizer: "World Robot Olympiad Association",
    category: "Educational robotics",
    scope: "International",
    audiences: ["School", "College"],
    entry: "Check organizer",
    fee: "Check applicable team fees and travel costs",
    timing: "8–10 December 2026 • San Juan, Puerto Rico",
    scheduleEnd: "2026-12-11T00:00:00-04:00",
    recognition: "Category awards and a Future Innovators award",
    summary: "Follow qualified student teams as they tackle robotics challenges at the international final.",
    eligibility: "Qualification takes place through national WRO organizers. Age and category rules vary by challenge.",
    nextStep: "See the international schedule and contact the national organizer about qualifying in a future edition.",
    source: "https://wro-association.org/wro-international-final-2026/",
  },
  {
    slug: "nextgen-bd-engineering-tomorrow-2026",
    title: "NEXTGEN BD: Engineering Tomorrow",
    organizer: "Green University of Bangladesh, Department of EEE",
    category: "Prototyping and clean energy",
    scope: "Bangladesh",
    audiences: ["College"],
    entry: "Paid",
    fee: "2026 edition fee ৳300 per team",
    timing: "Final 28 November 2026, 9:00–15:00 Dhaka time",
    entryClosesAt: "2026-11-16T00:00:00+06:00",
    scheduleEnd: "2026-11-28T15:00:00+06:00",
    recognition: "Team prizes announced by Green University",
    summary: "Present a working science or engineering prototype, or develop a poster proposal for affordable clean energy.",
    eligibility: "Higher-secondary students. The 2026 edition was open to teams of 2–4.",
    nextStep: "Read the department’s event notice for the venue, contest segments and edition updates.",
    source: "https://eee.green.edu.bd/events/nextgen-bd-engineering-tomorrow-v20",
  },
  {
    slug: "formula-student-2027",
    title: "Formula Student 2027",
    organizer: "Institution of Mechanical Engineers",
    category: "Automotive engineering",
    scope: "International",
    audiences: ["University"],
    entry: "Paid",
    fee: "Team fee varies by class. Check the 2027 rate.",
    timing: "Pre-registration November–December 2026",
    recognition: "Competition awards and results",
    summary: "Design a single-seater race car and defend the engineering decisions behind it.",
    eligibility: "University engineering teams. Selection in the UK competition is based on the submitted design concept.",
    nextStep: "Check the rulebook and key dates, create your team account and prepare a Design Concept Specification for your chosen class.",
    source: "https://www.imeche.org/events/formula-student/team-information/team-registration",
  },
  {
    slug: "nasa-space-apps-2026",
    title: "NASA Space Apps Challenge 2026",
    organizer: "NASA and Space Agency Partners",
    category: "Space and Earth data",
    scope: "International",
    audiences: ["School", "College", "University", "Open to all"],
    entry: "Free",
    fee: "Free entry",
    timing: "Hackathon held 14–15 November 2026",
    scheduleEnd: "2026-11-17T00:00:00Z",
    recognition: "Global judging and awards",
    summary: "Use open space and Earth data to build a solution with an interdisciplinary team.",
    eligibility: "Open to all ages and experience levels. A parent or legal guardian registers and accompanies anyone under 18.",
    nextStep: "Browse the 2026 projects and challenges for inspiration, and watch the organizer for the next edition.",
    source: "https://www.spaceappschallenge.org/2026/",
  },
  {
    slug: "bangladesh-robot-olympiad-2026",
    title: "IRO Bangladesh Open 2026",
    organizer: "Bangladesh Open Source Network",
    category: "Robotics",
    scope: "Bangladesh",
    audiences: ["School", "College"],
    entry: "Paid",
    fee: "Category fees applied to the 2026 edition",
    timing: "National round held 11–12 September 2026",
    scheduleEnd: "2026-09-13T00:00:00+06:00",
    recognition: "International Robot Olympiad selection pathway",
    summary: "Explore Bangladesh’s national selection event for robot design, physical computing and robotics problem-solving.",
    eligibility: "School and college students through grade 12. The 2026 edition had individual and team categories.",
    nextStep: "Check the organizer’s event portal for future notices and use the previous categories to plan your team’s practice.",
    source: "https://reg.bdro.org/",
  },
];

export const teamChallengePath = (slug: string) => `/learn/challenges/${slug}`;
export const competitionPath = (slug: string) => `/learn/competitions/${slug}`;

const shareableCompetitions = new Set([
  "wfeo-sustainable-transport-hackathon-2027",
  "cie-global-student-challenge-2027",
  "blue-ai-challenge-2026-27",
]);

export const canShareCompetition = (slug: string) => shareableCompetitions.has(slug);

export function competitionStatus(competition: Competition, now: number | null): (typeof competitionStatuses)[number] {
  if (now === null || !competition.scheduleEnd) return "Check schedule";
  if (now >= Date.parse(competition.scheduleEnd)) return "Past edition";
  if (competition.entryClosesAt && now >= Date.parse(competition.entryClosesAt)) return "Entries closed";
  if (competition.entryOpensAt && now >= Date.parse(competition.entryOpensAt)) return "Entry window";
  return "Upcoming";
}
