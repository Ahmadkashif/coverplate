-- A photo that a finished repair needs outlives its walk. It has no walk then, so it keeps the day of the walk itself.
alter table photo add column walked_on text;
-- Photos taken off for good, so a phone that still lists one can't bring it back.
alter table walk add column removed_photos text not null default '[]';
