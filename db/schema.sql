-- Lumora backend schema (MySQL / InnoDB / utf8mb4)
-- Source of truth for table structure. Applied by db/migrate.ts.

CREATE TABLE IF NOT EXISTS admin_users (
  id CHAR(36) PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS volunteers (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS events (
  id CHAR(36) PRIMARY KEY,
  department VARCHAR(100) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT NULL,
  event_date VARCHAR(150) NULL,
  duration VARCHAR(100) NULL,
  venue VARCHAR(255) NULL,
  budget_estimate VARCHAR(100) NULL,
  event_type ENUM('competition', 'workshop', 'stall', 'exhibition', 'panel', 'online') NOT NULL DEFAULT 'competition',
  is_team_event TINYINT(1) NOT NULL DEFAULT 0,
  min_team_size INT NULL,
  max_team_size INT NULL,
  team_limit_per_college INT NULL,
  capacity INT NULL,
  is_registrable TINYINT(1) NOT NULL DEFAULT 1,
  registration_fee INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_events_department (department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS participants (
  id CHAR(36) PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  age INT NOT NULL,
  college_name VARCHAR(255) NOT NULL,
  college_id_number VARCHAR(100) NOT NULL,
  department VARCHAR(150) NOT NULL,
  year_of_study VARCHAR(50) NOT NULL,
  college_email VARCHAR(255) NOT NULL UNIQUE,
  personal_email VARCHAR(255) NULL,
  mobile_number VARCHAR(20) NOT NULL UNIQUE,
  whatsapp_number VARCHAR(20) NULL,
  state VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS registrations (
  id CHAR(36) PRIMARY KEY,
  participant_id CHAR(36) NOT NULL,
  transaction_id VARCHAR(100) NOT NULL UNIQUE,
  payment_screenshot_path VARCHAR(500) NULL,
  id_card_path VARCHAR(500) NULL,
  agree_terms TINYINT(1) NOT NULL DEFAULT 0,
  confirm_details TINYINT(1) NOT NULL DEFAULT 0,
  payment_verified TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('pending', 'confirmed', 'rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_registrations_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
  INDEX idx_registrations_participant (participant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS registration_events (
  id CHAR(36) PRIMARY KEY,
  registration_id CHAR(36) NOT NULL,
  event_id CHAR(36) NOT NULL,
  team_name VARCHAR(150) NULL,
  team_members JSON NULL,
  instrument_type VARCHAR(100) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reg_events_registration FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE,
  CONSTRAINT fk_reg_events_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_registration_event (registration_id, event_id),
  INDEX idx_reg_events_event (event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS attendance (
  id CHAR(36) PRIMARY KEY,
  registration_event_id CHAR(36) NOT NULL UNIQUE,
  volunteer_id CHAR(36) NOT NULL,
  marked_via ENUM('search', 'qr_scan') NOT NULL DEFAULT 'search',
  marked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_attendance_reg_event FOREIGN KEY (registration_event_id) REFERENCES registration_events(id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_volunteer FOREIGN KEY (volunteer_id) REFERENCES volunteers(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sponsors (
  id CHAR(36) PRIMARY KEY,
  company_name VARCHAR(255) NOT NULL,
  contact_person VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  sponsorship_type VARCHAR(100) NOT NULL,
  message TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS gallery_submissions (
  id CHAR(36) PRIMARY KEY,
  submitter_name VARCHAR(150) NULL,
  image_path VARCHAR(500) NOT NULL,
  alt_text VARCHAR(255) NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Phase 2 additions: public site content (departments, venues, schedule,
-- coordinators, FAQs, announcements, sponsor showcase, contact form).
-- Additive only; safe to re-run against an existing Phase 1 database.
-- ---------------------------------------------------------------------------

-- Every MODIFY COLUMN on event_type across this file must declare the full superset of values
-- ever added, not just what's new at that phase — schema.sql replays from the top on every
-- migrate run, so an earlier, narrower ENUM here would truncate 'talk'/'pass' rows that a later
-- phase (below) already widened the column to allow, under strict SQL mode.
ALTER TABLE events
  MODIFY COLUMN event_type ENUM('competition', 'workshop', 'stall', 'exhibition', 'panel', 'online', 'pass', 'talk') NOT NULL DEFAULT 'competition';

-- MySQL (unlike MariaDB) has no "ADD COLUMN IF NOT EXISTS", so check first via a helper procedure.
DROP PROCEDURE IF EXISTS lumora_add_column_if_missing;
CREATE PROCEDURE lumora_add_column_if_missing(IN p_table VARCHAR(64), IN p_column VARCHAR(64), IN p_coldef TEXT)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = p_table AND column_name = p_column
  ) THEN
    SET @lumora_ddl := CONCAT('ALTER TABLE `', p_table, '` ADD COLUMN ', p_coldef);
    PREPARE lumora_stmt FROM @lumora_ddl;
    EXECUTE lumora_stmt;
    DEALLOCATE PREPARE lumora_stmt;
  END IF;
END;

CALL lumora_add_column_if_missing('events', 'prizes', 'prizes TEXT NULL AFTER budget_estimate');
CALL lumora_add_column_if_missing('events', 'rules', 'rules TEXT NULL AFTER description');
CALL lumora_add_column_if_missing('events', 'contact_name', 'contact_name VARCHAR(150) NULL AFTER registration_fee');
CALL lumora_add_column_if_missing('events', 'contact_phone', 'contact_phone VARCHAR(20) NULL AFTER contact_name');
CALL lumora_add_column_if_missing('events', 'contact_email', 'contact_email VARCHAR(255) NULL AFTER contact_phone');
CALL lumora_add_column_if_missing('events', 'event_day', 'event_day DATE NULL AFTER event_date');
CALL lumora_add_column_if_missing('events', 'is_featured', 'is_featured TINYINT(1) NOT NULL DEFAULT 0 AFTER is_registrable');
CALL lumora_add_column_if_missing('events', 'image_path', 'image_path VARCHAR(500) NULL AFTER venue');

DROP PROCEDURE IF EXISTS lumora_add_column_if_missing;

-- MySQL (unlike MariaDB) has no "ADD INDEX IF NOT EXISTS", so check first.
SET @idx_events_day_exists := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'events' AND index_name = 'idx_events_day'
);
SET @idx_events_day_sql := IF(@idx_events_day_exists = 0,
  'ALTER TABLE events ADD INDEX idx_events_day (event_day)', 'SELECT 1');
PREPARE idx_events_day_stmt FROM @idx_events_day_sql;
EXECUTE idx_events_day_stmt;
DEALLOCATE PREPARE idx_events_day_stmt;

CREATE TABLE IF NOT EXISTS departments (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  slug VARCHAR(150) NOT NULL UNIQUE,
  description TEXT NULL,
  image_path VARCHAR(500) NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS venues (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT NULL,
  image_path VARCHAR(500) NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS coordinators (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  role VARCHAR(150) NOT NULL,
  department VARCHAR(150) NULL,
  phone VARCHAR(20) NULL,
  email VARCHAR(255) NULL,
  photo_path VARCHAR(500) NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS faqs (
  id CHAR(36) PRIMARY KEY,
  question VARCHAR(500) NOT NULL,
  answer TEXT NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS announcements (
  id CHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sponsor_showcase (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  tier ENUM('title', 'gold', 'silver', 'partner') NOT NULL DEFAULT 'partner',
  logo_path VARCHAR(500) NULL,
  website_url VARCHAR(500) NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS contact_messages (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Phase 3: streamlined registration + Easebuzz payment gateway.
-- Cuts participant/registration fields down to what's needed to identify a
-- person and generate their ticket (name, mobile, email, college), replaces
-- manual payment-screenshot/ID-card review with gateway-confirmed payments,
-- and records each event's fee basis (per person vs per team) so a team's
-- cumulative Easebuzz payment can be computed correctly. Additive/destructive
-- but idempotent — safe to re-run against an existing Phase 1/2 database.
-- ---------------------------------------------------------------------------

DROP PROCEDURE IF EXISTS lumora_add_column_if_missing;
CREATE PROCEDURE lumora_add_column_if_missing(IN p_table VARCHAR(64), IN p_column VARCHAR(64), IN p_coldef TEXT)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = p_table AND column_name = p_column
  ) THEN
    SET @lumora_ddl := CONCAT('ALTER TABLE `', p_table, '` ADD COLUMN ', p_coldef);
    PREPARE lumora_stmt FROM @lumora_ddl;
    EXECUTE lumora_stmt;
    DEALLOCATE PREPARE lumora_stmt;
  END IF;
END;

DROP PROCEDURE IF EXISTS lumora_drop_column_if_exists;
CREATE PROCEDURE lumora_drop_column_if_exists(IN p_table VARCHAR(64), IN p_column VARCHAR(64))
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = p_table AND column_name = p_column
  ) THEN
    SET @lumora_ddl := CONCAT('ALTER TABLE `', p_table, '` DROP COLUMN `', p_column, '`');
    PREPARE lumora_stmt FROM @lumora_ddl;
    EXECUTE lumora_stmt;
    DEALLOCATE PREPARE lumora_stmt;
  END IF;
END;

-- Fee basis: whether registration_fee is charged once per team, or multiplied by team size.
CALL lumora_add_column_if_missing('events', 'fee_type', "fee_type ENUM('per_person','per_team') NOT NULL DEFAULT 'per_team' AFTER registration_fee");

-- Participants: drop everything beyond what's needed to identify someone and print their ticket.
CALL lumora_drop_column_if_exists('participants', 'age');
CALL lumora_drop_column_if_exists('participants', 'college_id_number');
CALL lumora_drop_column_if_exists('participants', 'department');
CALL lumora_drop_column_if_exists('participants', 'year_of_study');
CALL lumora_drop_column_if_exists('participants', 'personal_email');
CALL lumora_drop_column_if_exists('participants', 'whatsapp_number');
CALL lumora_drop_column_if_exists('participants', 'state');
CALL lumora_drop_column_if_exists('participants', 'city');

-- Registrations: replace manual screenshot/ID-card review with gateway payment records.
CALL lumora_add_column_if_missing('registrations', 'amount', 'amount INT NULL AFTER transaction_id');
CALL lumora_add_column_if_missing('registrations', 'gateway', "gateway VARCHAR(30) NOT NULL DEFAULT 'easebuzz' AFTER amount");
CALL lumora_add_column_if_missing('registrations', 'gateway_payment_id', 'gateway_payment_id VARCHAR(100) NULL AFTER gateway');
CALL lumora_add_column_if_missing('registrations', 'payment_mode', 'payment_mode VARCHAR(50) NULL AFTER gateway_payment_id');
CALL lumora_add_column_if_missing('registrations', 'verified_at', 'verified_at DATETIME NULL AFTER status');

CALL lumora_drop_column_if_exists('registrations', 'payment_screenshot_path');
CALL lumora_drop_column_if_exists('registrations', 'id_card_path');
CALL lumora_drop_column_if_exists('registrations', 'confirm_details');
CALL lumora_drop_column_if_exists('registrations', 'payment_verified');

DROP PROCEDURE IF EXISTS lumora_add_column_if_missing;
DROP PROCEDURE IF EXISTS lumora_drop_column_if_exists;

-- ---------------------------------------------------------------------------
-- Phase 4: every team member is a real participant, not just a name string.
-- Each person on a team (leader included) gets their own row here, keyed to
-- the specific event registration they're part of, using the same name +
-- college + email + mobile fields as the leader — so every one of them can
-- look themselves up on the ticket page and get their own QR ticket, not
-- just the person who paid. registration_events.team_members (a JSON array
-- of bare name strings) is superseded by this and dropped.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS registration_event_members (
  id CHAR(36) PRIMARY KEY,
  registration_event_id CHAR(36) NOT NULL,
  participant_id CHAR(36) NOT NULL,
  is_leader TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rem_registration_event FOREIGN KEY (registration_event_id) REFERENCES registration_events(id) ON DELETE CASCADE,
  CONSTRAINT fk_rem_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
  UNIQUE KEY uq_rem_event_participant (registration_event_id, participant_id),
  INDEX idx_rem_participant (participant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

DROP PROCEDURE IF EXISTS lumora_drop_column_if_exists;
CREATE PROCEDURE lumora_drop_column_if_exists(IN p_table VARCHAR(64), IN p_column VARCHAR(64))
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = p_table AND column_name = p_column
  ) THEN
    SET @lumora_ddl := CONCAT('ALTER TABLE `', p_table, '` DROP COLUMN `', p_column, '`');
    PREPARE lumora_stmt FROM @lumora_ddl;
    EXECUTE lumora_stmt;
    DEALLOCATE PREPARE lumora_stmt;
  END IF;
END;

CALL lumora_drop_column_if_exists('registration_events', 'team_members');

DROP PROCEDURE IF EXISTS lumora_drop_column_if_exists;

-- ---------------------------------------------------------------------------
-- Phase 5: academic-talk events need resource persons (name/bio/photo), which
-- competition events never had a field for. A child table instead of fixed
-- name/bio columns supports 0-N speakers per event without an arbitrary cap.
-- 'talk' covers academic talks / interactive lectures; 'panel' already existed.
-- ---------------------------------------------------------------------------

ALTER TABLE events
  MODIFY COLUMN event_type ENUM('competition', 'workshop', 'stall', 'exhibition', 'panel', 'online', 'pass', 'talk') NOT NULL DEFAULT 'competition';

CREATE TABLE IF NOT EXISTS event_speakers (
  id CHAR(36) PRIMARY KEY,
  event_id CHAR(36) NOT NULL,
  name VARCHAR(150) NOT NULL,
  bio TEXT NULL,
  photo_path VARCHAR(500) NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_event_speakers_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  INDEX idx_event_speakers_event (event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Phase 6: generic admin-editable key/value store. First use: a homepage
-- image the client can swap without a redeploy. Later phases reuse this for
-- General Registration's flat fee and Live Show pass pricing, rather than
-- hardcoding amounts that need a code change to correct.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
  ('homepage_brochure_image', '/assets/academic-event-pass.jpeg'),
  ('general_registration_fee', '300');

-- ---------------------------------------------------------------------------
-- Phase 7: General Registration — a flat ₹300 pass covering any number of
-- academic talks/panels, distinct from the existing per-event competition fee
-- flow. registration_track marks which flow an event belongs to; the flat fee
-- itself lives in site_settings (general_registration_fee) so it's editable
-- without a redeploy. Also records whether a registrant is a student or a
-- working professional, per the general-registration form.
-- ---------------------------------------------------------------------------

DROP PROCEDURE IF EXISTS lumora_add_column_if_missing;
CREATE PROCEDURE lumora_add_column_if_missing(IN p_table VARCHAR(64), IN p_column VARCHAR(64), IN p_coldef TEXT)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = p_table AND column_name = p_column
  ) THEN
    SET @lumora_ddl := CONCAT('ALTER TABLE `', p_table, '` ADD COLUMN ', p_coldef);
    PREPARE lumora_stmt FROM @lumora_ddl;
    EXECUTE lumora_stmt;
    DEALLOCATE PREPARE lumora_stmt;
  END IF;
END;

CALL lumora_add_column_if_missing('events', 'registration_track', "registration_track ENUM('competition','general') NOT NULL DEFAULT 'competition' AFTER event_type");
CALL lumora_add_column_if_missing('participants', 'attendee_type', "attendee_type ENUM('student','professional') NULL");
CALL lumora_add_column_if_missing('participants', 'profession', 'profession VARCHAR(150) NULL');
CALL lumora_add_column_if_missing('participants', 'organisation', 'organisation VARCHAR(150) NULL');

DROP PROCEDURE IF EXISTS lumora_add_column_if_missing;

-- ---------------------------------------------------------------------------
-- Phase 8: Live Show passes. A separate table from `registrations`
-- because the shape is different enough (free tier, family relations, ID
-- verification for outsiders) to not force it into the event-registration
-- model. transaction_id is NOT unique here: a Loyola student's free pass and
-- their up to 3 paid family-member passes share one Easebuzz payment, so
-- several rows can carry the same txnid — /api/payment/verify updates all of
-- them together. Pricing lives in site_settings (Phase 6), not hardcoded.
-- ---------------------------------------------------------------------------

INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
  ('pass_price_other_student', '750'),
  ('pass_price_family_member', '400'),
  ('pass_price_open', '600');

CREATE TABLE IF NOT EXISTS pass_registrations (
  id CHAR(36) PRIMARY KEY,
  tier ENUM('loyola_student', 'other_student', 'family_member', 'open') NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  mobile_number VARCHAR(20) NOT NULL,
  email VARCHAR(255) NULL,
  college_name VARCHAR(255) NULL,
  register_number VARCHAR(50) NULL,
  relation VARCHAR(50) NULL,
  student_pass_id CHAR(36) NULL,
  id_proof_type ENUM('aadhar', 'pan', 'driving_license') NULL,
  id_proof_number VARCHAR(50) NULL,
  id_proof_image_path VARCHAR(500) NULL,
  amount INT NOT NULL DEFAULT 0,
  transaction_id VARCHAR(100) NULL,
  gateway VARCHAR(30) NOT NULL DEFAULT 'easebuzz',
  gateway_payment_id VARCHAR(100) NULL,
  payment_mode VARCHAR(50) NULL,
  status ENUM('pending', 'confirmed', 'rejected') NOT NULL DEFAULT 'pending',
  verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pass_registrations_student FOREIGN KEY (student_pass_id) REFERENCES pass_registrations(id) ON DELETE CASCADE,
  INDEX idx_pass_registrations_txnid (transaction_id),
  INDEX idx_pass_registrations_tier (tier)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Phase 9: Group Booking pass tier. Mirrors the loyola_student/family_member
-- shape above — one 'group_leader' row plus N 'group_member' rows sharing a
-- student_pass_id and one transaction_id — except every row here is paid,
-- priced per person by total headcount tier (site_settings, not hardcoded).
-- ---------------------------------------------------------------------------

ALTER TABLE pass_registrations
  MODIFY COLUMN tier ENUM('loyola_student', 'other_student', 'family_member', 'open', 'group_leader', 'group_member') NOT NULL;

INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
  ('pass_price_other_student', '500'),
  ('pass_price_group_upto9', '600'),
  ('pass_price_group_10to19', '500'),
  ('pass_price_group_20to29', '450'),
  ('pass_price_group_30plus', '400');

-- Price revision: Other College Student pass drops from its original 750 to 500. Only touches
-- rows still at the old seeded default, so an admin who already customized this via the DB
-- isn't silently overwritten on the next `db:migrate`.
UPDATE site_settings SET setting_value = '500' WHERE setting_key = 'pass_price_other_student' AND setting_value = '750';

-- ---------------------------------------------------------------------------
-- Phase 10: registering shouldn't require an email, and a shared contact
-- (one team without individual emails/phones, a department phone, a
-- teammate re-registering under a slightly different number) shouldn't be
-- treated as "already used" and blocked, or silently merged into the wrong
-- person. mobile_number/college_email drop their UNIQUE constraints — two
-- different real people can legitimately share either — and college_email
-- becomes optional, since mobile number alone is enough to register and to
-- look up a ticket. Identity for matching/reuse now lives in application
-- logic (name + normalized mobile/email), not a DB-level uniqueness rule.
-- ---------------------------------------------------------------------------

SET @idx_mobile_exists := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'participants' AND index_name = 'mobile_number'
);
SET @idx_mobile_sql := IF(@idx_mobile_exists > 0,
  'ALTER TABLE participants DROP INDEX mobile_number', 'SELECT 1');
PREPARE idx_mobile_stmt FROM @idx_mobile_sql;
EXECUTE idx_mobile_stmt;
DEALLOCATE PREPARE idx_mobile_stmt;

SET @idx_email_exists := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = 'participants' AND index_name = 'college_email'
);
SET @idx_email_sql := IF(@idx_email_exists > 0,
  'ALTER TABLE participants DROP INDEX college_email', 'SELECT 1');
PREPARE idx_email_stmt FROM @idx_email_sql;
EXECUTE idx_email_stmt;
DEALLOCATE PREPARE idx_email_stmt;

ALTER TABLE participants MODIFY COLUMN college_email VARCHAR(255) NULL;
