\c game_service

CREATE TABLE IF NOT EXISTS game (
  game_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  t1_score   INT NOT NULL DEFAULT 0,
  t2_score   INT NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS players (
  game_id      uuid NOT NULL REFERENCES game (game_id),
  user_id      uuid NOT NULL,
  display_name VARCHAR(24) NOT NULL DEFAULT 'unknown',
  PRIMARY KEY (game_id, user_id)
);

CREATE TABLE IF NOT EXISTS player_teams (
  game_id uuid NOT NULL,
  user_id uuid NOT NULL,
  team    CHAR(1) NOT NULL CHECK (team IN ('a', 'b')),
  PRIMARY KEY (game_id, user_id),
  FOREIGN KEY (game_id, user_id) REFERENCES players (game_id, user_id)
);

CREATE TABLE IF NOT EXISTS game_problems (
  game_id uuid NOT NULL REFERENCES game (game_id),
  task_id TEXT NOT NULL,
  PRIMARY KEY (game_id, task_id)
);

CREATE TABLE IF NOT EXISTS player_selections (
  game_id     uuid NOT NULL,
  user_id     uuid NOT NULL,
  task_id     TEXT NOT NULL,
  selected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (game_id, user_id),
  FOREIGN KEY (game_id, user_id) REFERENCES player_teams (game_id, user_id),
  FOREIGN KEY (game_id, task_id) REFERENCES game_problems (game_id, task_id)
);

CREATE TABLE IF NOT EXISTS submissions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id           uuid NOT NULL,
  user_id           uuid NOT NULL,
  task_id           TEXT NOT NULL,
  test_cases_passed INTEGER NOT NULL,
  test_cases_total  INTEGER NOT NULL,
  points_awarded    INTEGER NOT NULL,
  submitted_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (game_id, user_id) REFERENCES player_teams (game_id, user_id)
);

CREATE INDEX IF NOT EXISTS submissions_game_user_idx ON submissions (game_id, user_id);
CREATE INDEX IF NOT EXISTS submissions_game_task_idx ON submissions (game_id, task_id);

CREATE TABLE IF NOT EXISTS team_messages (
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL,
  team    CHAR(1) NOT NULL CHECK (team IN ('a', 'b')),
  user_id uuid NOT NULL,
  text    VARCHAR(500) NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (game_id, user_id) REFERENCES player_teams (game_id, user_id)
);
