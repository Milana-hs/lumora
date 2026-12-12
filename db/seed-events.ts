import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { loadEnv } from "./env";
import type { EventType, FeeType, RegistrationTrack } from "../types/db";

loadEnv();

interface SeedSpeaker {
  name: string;
  bio: string | null;
}

interface SeedEvent {
  department: string;
  name: string;
  description: string | null;
  event_date: string | null;
  duration: string | null;
  venue: string | null;
  image_path: string | null;
  budget_estimate: string | null;
  event_type: EventType;
  registration_track?: RegistrationTrack;
  is_team_event: boolean;
  min_team_size: number | null;
  max_team_size: number | null;
  team_limit_per_college: number | null;
  capacity: number | null;
  is_registrable: boolean;
  registration_fee: number | null;
  fee_type: FeeType;
  rules: string | null;
  speakers?: SeedSpeaker[];
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "lumora",
  });

  const seedPath = path.resolve(process.cwd(), "db", "events.seed.json");
  const events: SeedEvent[] = JSON.parse(readFileSync(seedPath, "utf-8"));

  let inserted = 0;
  let skipped = 0;

  for (const event of events) {
    const [existingRows] = await connection.query(
      "SELECT id FROM events WHERE department = ? AND name = ? LIMIT 1",
      [event.department, event.name]
    );
    if (Array.isArray(existingRows) && existingRows.length > 0) {
      skipped += 1;
      continue;
    }

    const eventId = randomUUID();
    await connection.query(
      `INSERT INTO events (
        id, department, name, description, rules, event_date, duration, venue, image_path,
        budget_estimate, event_type, registration_track, is_team_event, min_team_size, max_team_size,
        team_limit_per_college, capacity, is_registrable, registration_fee, fee_type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        eventId,
        event.department,
        event.name,
        event.description,
        event.rules,
        event.event_date,
        event.duration,
        event.venue,
        event.image_path,
        event.budget_estimate,
        event.event_type,
        event.registration_track ?? "competition",
        event.is_team_event ? 1 : 0,
        event.min_team_size,
        event.max_team_size,
        event.team_limit_per_college,
        event.capacity,
        event.is_registrable ? 1 : 0,
        event.registration_fee,
        event.fee_type,
      ]
    );

    for (const speaker of event.speakers ?? []) {
      await connection.query(
        "INSERT INTO event_speakers (id, event_id, name, bio) VALUES (?, ?, ?, ?)",
        [randomUUID(), eventId, speaker.name, speaker.bio]
      );
    }

    inserted += 1;
  }

  console.log(`Events seeded: ${inserted} inserted, ${skipped} already present.`);

  const adminUsername = process.env.ADMIN_SEED_USERNAME;
  const adminPassword = process.env.ADMIN_SEED_PASSWORD;

  if (adminUsername && adminPassword) {
    const [adminRows] = await connection.query("SELECT id FROM admin_users LIMIT 1");
    if (Array.isArray(adminRows) && adminRows.length === 0) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await connection.query(
        "INSERT INTO admin_users (id, username, password_hash) VALUES (?, ?, ?)",
        [randomUUID(), adminUsername, passwordHash]
      );
      console.log(`Seeded initial admin user "${adminUsername}".`);
    } else {
      console.log("admin_users already has at least one row, skipping admin seed.");
    }
  } else {
    console.log("ADMIN_SEED_USERNAME/ADMIN_SEED_PASSWORD not set, skipping admin seed.");
  }

  await connection.end();
}

main().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
