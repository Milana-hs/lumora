// Shared with the homepage entry popup (components/site/GuidelinesGate.tsx) so both
// places show the exact same wording instead of two copies drifting apart.
export const PARTICIPATION_GUIDELINES = [
  "The Carnival is open for both UG and PG students from recognized Colleges & Universities across India.",
  "Only registered participants with valid college IDs will be eligible to participate.",
  "Registration is confirmed only after successful payment.",
  "Registration fees are non-refundable and non-transferable.",
  "Participants registering for academic events can attend any Academic Event across the 3 days, without registering for competitions.",
  "Participants are advised to register for other events only if there is no clash in the schedule. No special consideration will be given for conflicting event timings.",
  "Any doubts regarding the event should be clarified before it starts.",
  "Lack of discipline, any misconduct or malpractice will lead to disqualification.",
  "The Organizing Committee reserves the right to seek clarification or supporting documents, wherever necessary.",
  "The decision of the Screening Committee, Expert panel, Judges and the Organizers shall be final and binding. No appeals will be entertained.",
  "The participants shall respect judges, volunteers and fellow participants.",
  "The organizers may revise schedules or modify rounds due to unforeseen circumstances.",
  "The organizers reserve the right to reject any entry that does not comply with the competition rules, with regard to online events.",
  "The organizers will not provide or take responsibility for the safety, storage, or maintenance, of the participants' belongings.",
  "Photographs/videos may be used for academic and promotional purposes.",
  "Mobile phones, smartwatches, calculators, and any other electronic devices are strictly prohibited during the competition unless explicitly permitted by the organizers. Possession or use of such devices may result in disqualification.",
  "All team members must remain present until the prize distribution unless permitted otherwise.",
  "A Certificate of Participation will be awarded to all participants.",
  "Food arrangements will be provided for all registered participants.",
  "A token of appreciation for the institution will also be given during the prize distribution ceremony, for those colleges from where a minimum of 10 students have participated in the various competitions of LUMORA 2026.",
  "A Live Show Pass for the Music Performance must be purchased separately from academic event registration/competition registrations.",
];

// Sourced from liveshow.docx ("Audience Guidelines for the Live Show") — shown on the Live
// Show Pass page so attendees see it before they book.
export const LIVE_SHOW_AUDIENCE_GUIDELINES: { heading: string; items: string[] }[] = [
  {
    heading: "Entry & Admission",
    items: [
      "Carry your pass/ID: All attendees must present their Live Show pass or registration confirmation at entry.",
      "Family Pass holders: Parents/families registered under Family Pass must enter along with the respective student.",
      "Bag checks: Outside food, beverages, alcohol, smoking materials, and sharp objects are strictly prohibited.",
      "Arrive early: Gates close shortly after the show begins; latecomers may not be seated immediately.",
      "Re-entry restrictions: Once seated, re-entry is not permitted.",
    ],
  },
  {
    heading: "During the Show",
    items: [
      "Respect seating arrangements: Sit only in your designated seat/zone. Reserved seats/areas are for authorized pass holders.",
      "Barricade discipline: Loyola students and outside-college students must remain within their designated barricade areas.",
      "Phones: Keep phones on silent mode.",
      "Photography etiquette: Avoid flash photography as it distracts performers and the audience.",
      "Maintain decorum: Refrain from loud conversations, shouting, or unnecessary movement and applaud appropriately.",
      "Safety in seating: Do not stand on chairs, crowd the stage barricade, or block aisles/exits.",
    ],
  },
  {
    heading: "Safety & Accessibility",
    items: [
      "Follow security instructions: Cooperate with ushers and security staff during bag checks and emergency protocols.",
      "Seek assistance: Raise your hand or approach the nearest usher for medical or safety help.",
      "Accessibility support: Attendees needing assistance should inform volunteers at the entry desk in advance.",
      "Respect fellow audience: Avoid blocking views, pushing, or creating disturbances; be mindful of shared space.",
      "Personal belongings: Participants are responsible for the safety and custody of their personal belongings. The organisers and venue authorities shall not be responsible for the loss, damage, or misplacement of personal items.",
      "Stay hydrated responsibly: Use designated areas for food and drinks; do not carry items that may spill or cause damage.",
    ],
  },
  {
    heading: "Exit & Feedback",
    items: [
      "Exit gracefully: Remain seated until the show is formally closed. Do not rush the stage or exits.",
      "Leave in order: Allow performers to finish before heading out; avoid crowding at exits.",
      "Feedback & concerns: Share your thoughts or concerns with the organizing team after the show.",
    ],
  },
];

export const LIVE_SHOW_COOPERATION_NOTE =
  "All participants are requested to cooperate with the organisers and volunteers to ensure the smooth and orderly " +
  "conduct of LUMORA 2026. The decision of the LUMORA and Live Show Organising Committees regarding participation, " +
  "entry, seating, and conduct during the Live Performance shall be final.";

export const REGISTRATION_FEES = [
  { label: "Academic Events", value: "Rs. 300/- per person (for 3 days)" },
  { label: "Competitions", value: "Event specific — see each event's page for its fee" },
  {
    label: "Music Performance (Live Show Pass)",
    value:
      "Free for Loyola students (Rs. 400/- per family member), Rs. 500/- for other college students. " +
      "Bulk/Group Booking: Rs. 600/- per person (up to 9), Rs. 500/- (10-19), Rs. 450/- (20-29), Rs. 400/- (30+) — " +
      "for Group Booking by phone, contact Ms. Aparna: 7356292691",
  },
];
