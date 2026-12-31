create table home (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  address text not null default '',
  profile text not null,
  rules text not null default 'hud',
  zone text not null default 'America/New_York',
  inspection_on text,
  archived_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index home_workspace on home (workspace_id, name);

-- The id is made on the phone, so a walk can start with no signal. Answers are kept as one merged document.
create table walk (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  home_id text not null references home(id) on delete cascade,
  walked_on text not null,
  profile text not null,
  rules text not null,
  answers text not null default '[]',
  started_by text not null default '',
  finished_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index walk_home on walk (home_id, walked_on);

create table letter (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  home_id text not null references home(id) on delete cascade,
  notified_at text not null,
  extended_to text,
  closed_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- A list of repairs given to one helper, who opens it with a link.
create table handover (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  message text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

create table repair (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  home_id text not null references home(id) on delete cascade,
  walk_id text references walk(id) on delete set null,
  letter_id text references letter(id) on delete cascade,
  handover_id text references handover(id) on delete set null,
  key text not null,
  def text,
  item text not null default '',
  title text not null,
  fix text not null default '',
  trade text not null,
  severity text not null check (severity in ('life', 'severe', 'moderate', 'low')),
  places text not null default '[]',
  status text not null default 'open' check (status in ('open', 'done')),
  cost_cents integer,
  note text not null default '',
  done_at text,
  done_by text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index repair_home on repair (home_id, status);
create index repair_workspace on repair (workspace_id, status);

-- Joins a photo to its stored file. "before" photos belong to a walk, "after" photos to a repair.
create table photo (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  home_id text not null references home(id) on delete cascade,
  walk_id text references walk(id) on delete cascade,
  repair_id text references repair(id) on delete cascade,
  file_id text not null references file(id) on delete cascade,
  created_by text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index photo_walk on photo (walk_id);
create index photo_repair on photo (repair_id);
