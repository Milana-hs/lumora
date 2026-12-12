import { randomUUID } from "node:crypto";
import mysql from "mysql2/promise";
import { loadEnv } from "./env";

loadEnv();

// event_day backfill is intentionally empty: the LUMORA 2026 guidelines
// (see "LUMORA 2026- Guidelines.docx") only specify participant-facing rules
// (fees, team sizes, eligibility) for the current event catalog, not exact
// per-event dates. Populate this once the organizing committee finalizes
// the day-by-day schedule.
const EVENT_DAY_BACKFILL: [string, string, string][] = [];

const DEPARTMENTS = [
  {
    name: "Department of Human Resource Management",
    description:
      "From formal one-on-one managerial evaluations to team-based leadership simulations, HR events put professional decision-making to the test.",
    image: "/assets/dept-hrm.jpeg",
  },
  {
    name: "School of Commerce",
    description: "Business quizzes, escape rooms, and finance-themed challenges that test analytical thinking, teamwork, and commercial acumen.",
    image: "/assets/dept-commerce.jpeg",
  },
  {
    name: "Department of Social Work",
    description:
      "Panel-judged interventions, street theatre, cartooning, reels, and photo stories — Social Work events highlight applied social change and social justice themes.",
    image: "/assets/dept-social-work.jpeg",
  },
  {
    name: "Department of Sociology",
    description: "Sociosphere brings together sharp minds with a passion for contemporary social issues in a fast-paced, four-round team competition.",
    image: "/assets/dept-sociology.png",
  },
  {
    name: "Department of Psychology",
    description:
      "From a code-breaking crime investigation to an immersive art-based workshop, Psychology events explore the mind through competition and creativity.",
    image: "/assets/psychology.jpeg",
  },
  {
    name: "Department of English",
    description: "Public speaking, fairy-tale theatre, and a hand-crafted book cover challenge celebrating language, storytelling, and creative expression.",
    image: "/assets/dept-english.jpeg",
  },
  {
    name: "Department of French",
    description: "A miniature couture design competition rooted in French Revolution history and sustainable, reclaimed fashion.",
    image: "/assets/dept-french.jpeg",
  },
  {
    name: "Department of Data Science",
    description: "Valorant and eFootball tournaments bring competitive gaming to Lumora 2026.",
    image: "/assets/datascience.jpeg",
  },
  {
    name: "Cultural Events",
    description: "Dance, live music, and mime — Pulse, Resonance, and Mimora bring Lumora's biggest stage performances to life.",
    image: "/assets/dept-cultural.jpeg",
  },
];

const VENUES = [
  { name: "Education Theatre", description: "Talks, panel discussions, and public speaking competitions." },
  { name: "Sutter Hall", description: "Team-based challenges and theatrical performances." },
  { name: "FYUGP Building & Classrooms", description: "Classroom-based competitions and stalls across departments." },
  { name: "Loyola School Ground", description: "Outdoor stalls and open-air events." },
  { name: "Computer Lab", description: "Gaming and technology-focused competitions." },
  { name: "Amphitheatre", description: "Street plays and open-air performances." },
  { name: "Classrooms (103, 104, 106, 203, 209)", description: "Multi-purpose classrooms used across several department competitions." },
  { name: "Seminar Hall", description: "Final-round pitches and presentations." },
];

const FAQS = [
  {
    question: "How many events can I register for?",
    answer:
      "As many as you like in a single submission — select every event you want to participate in on the registration form before submitting your payment details.",
  },
  {
    question: "Is there a team size limit?",
    answer:
      "It depends on the event — check each event's detail page for its minimum/maximum team size and any per-college team limit before registering.",
  },
  {
    question: "How do I pay the registration fee?",
    answer:
      "Registration currently uses manual verification: make your payment, then enter the transaction ID and upload a screenshot on the registration form. An admin verifies it before your ticket becomes active.",
  },
  {
    question: "When do I get my ticket?",
    answer:
      "Once your payment is verified, search for yourself on the Ticket page using your mobile number or college email to generate your QR ticket.",
  },
  {
    question: "Is on-spot registration available?",
    answer: "Contact the event's coordinator (listed on the event page, where available) to check on-spot registration availability for that specific event.",
  },
  {
    question: "I registered but can't find my ticket, or made a mistake. What do I do?",
    answer: "Use the Contact page to reach the organizing team with your registered name and mobile number, and they'll help sort it out.",
  },
];

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "lumora",
  });

  // 1. Backfill event_day on existing seeded events.
  let dayUpdates = 0;
  for (const [department, name, day] of EVENT_DAY_BACKFILL) {
    const [result] = await connection.query(
      "UPDATE events SET event_day = ? WHERE department = ? AND name = ?",
      [day, department, name]
    );
    dayUpdates += (result as mysql.ResultSetHeader).affectedRows;
  }
  console.log(`event_day backfilled on ${dayUpdates} events.`);

  // 2. Seed the General Delegate Pass pseudo-event (whole-fest registration).
  const [existingPass] = await connection.query(
    "SELECT id FROM events WHERE event_type = 'pass' LIMIT 1"
  );
  if (Array.isArray(existingPass) && existingPass.length === 0) {
    await connection.query(
      `INSERT INTO events (id, department, name, description, event_type, is_registrable)
       VALUES (?, 'General', 'General Delegate Pass', 'Whole-fest access for visitors not competing in a specific event.', 'pass', 1)`,
      [randomUUID()]
    );
    console.log("Seeded General Delegate Pass.");
  } else {
    console.log("General Delegate Pass already exists, skipping.");
  }

  // 3. Departments
  let deptInserted = 0;
  for (let i = 0; i < DEPARTMENTS.length; i++) {
    const dept = DEPARTMENTS[i];
    const [existing] = await connection.query("SELECT id FROM departments WHERE name = ?", [dept.name]);
    if (Array.isArray(existing) && existing.length > 0) continue;
    const slug = dept.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    await connection.query(
      "INSERT INTO departments (id, name, slug, description, image_path, display_order) VALUES (?, ?, ?, ?, ?, ?)",
      [randomUUID(), dept.name, slug, dept.description, "image" in dept ? dept.image : null, i]
    );
    deptInserted++;
  }
  console.log(`Departments seeded: ${deptInserted} inserted.`);

  // 4. Venues
  let venueInserted = 0;
  for (let i = 0; i < VENUES.length; i++) {
    const venue = VENUES[i];
    const [existing] = await connection.query("SELECT id FROM venues WHERE name = ?", [venue.name]);
    if (Array.isArray(existing) && existing.length > 0) continue;
    await connection.query(
      "INSERT INTO venues (id, name, description, display_order) VALUES (?, ?, ?, ?)",
      [randomUUID(), venue.name, venue.description, i]
    );
    venueInserted++;
  }
  console.log(`Venues seeded: ${venueInserted} inserted.`);

  // 5. FAQs
  let faqInserted = 0;
  for (let i = 0; i < FAQS.length; i++) {
    const faq = FAQS[i];
    const [existing] = await connection.query("SELECT id FROM faqs WHERE question = ?", [faq.question]);
    if (Array.isArray(existing) && existing.length > 0) continue;
    await connection.query(
      "INSERT INTO faqs (id, question, answer, display_order) VALUES (?, ?, ?, ?)",
      [randomUUID(), faq.question, faq.answer, i]
    );
    faqInserted++;
  }
  console.log(`FAQs seeded: ${faqInserted} inserted.`);

  await connection.end();
}

main().catch((err) => {
  console.error("Site content seeding failed:", err);
  process.exit(1);
});
