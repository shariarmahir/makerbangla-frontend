import "server-only";

const registrations = new Map<string, { source: `https://${string}`; nextStep: string }>([
  ["wfeo-sustainable-transport-hackathon-2027", {
    source: "https://worldengineeringday.net/hackathon/",
    nextStep: "Review the four briefs, register as an individual, then form your team and submit your proposal, recorded presentation and team photo.",
  }],
  ["cie-global-student-challenge-2027", {
    source: "https://www.cie.co.at/news/cie-global-student-challenge-2027",
    nextStep: "Read the official announcement and prepare a written submission and a 1–3 minute video. The organizer may close the portal early if it reaches capacity.",
  }],
  ["bangladesh-physics-olympiad-2027", {
    source: "https://www.bdpho.org/",
    nextStep: "Check the official notice for your regional round and the national-round instructions if you have qualified.",
  }],
  ["blue-ai-challenge-2026-27", {
    source: "https://bmu.edu.bd/news-events/103",
    nextStep: "Review the official announcement for the venue, challenge topics and eligibility.",
  }],
  ["wro-international-final-2026", {
    source: "https://wro-association.org/wro-international-final-2026/",
    nextStep: "See the international schedule and contact the national organizer about qualifying in a future edition.",
  }],
  ["nextgen-bd-engineering-tomorrow-2026", {
    source: "https://eee.green.edu.bd/events/nextgen-bd-engineering-tomorrow-v20",
    nextStep: "Read the department’s event notice for the venue, contest segments and edition updates.",
  }],
  ["formula-student-2027", {
    source: "https://www.imeche.org/events/formula-student/team-information/team-registration",
    nextStep: "Check the rulebook and key dates, create your team account and prepare a Design Concept Specification for your chosen class.",
  }],
  ["nasa-space-apps-2026", {
    source: "https://www.spaceappschallenge.org/2026/",
    nextStep: "Browse the 2026 projects and challenges for inspiration, and watch the organizer for the next edition.",
  }],
  ["bangladesh-robot-olympiad-2026", {
    source: "https://reg.bdro.org/",
    nextStep: "Check the organizer’s event portal for future notices and use the previous categories to plan your team’s practice.",
  }],
]);

export function getCompetitionRegistration(slug: string) {
  return registrations.get(slug);
}
