-- When a repair was first marked as done, and which photos it had while it was. Both stay after someone opens it again.
alter table repair add column finished_at text;
alter table photo add column proof_at text;

update repair set finished_at = coalesce(done_at, updated_at) where status = 'done';
-- Opened again earlier: only the history knows, by the title. It decides when no other repair has the same one.
update repair set finished_at = (
  select max(a.at) from audit a
  where a.workspace_id = repair.workspace_id and a.action = 'repair.done' and a.subject = repair.title and a.at >= repair.created_at
    and not exists (select 1 from repair o where o.workspace_id = repair.workspace_id and o.title = repair.title and o.id <> repair.id)
) where status = 'open';
update photo set proof_at = created_at where exists (
  select 1 from repair r where r.home_id = photo.home_id and r.finished_at is not null and (r.id = photo.repair_id or instr(r.places, photo.id))
    and (r.status = 'done' or photo.created_at <= r.finished_at)
);

-- The database sets the marks, so no way of finishing a repair can forget them.
create trigger repair_finished after update of status, places on repair when new.status = 'done'
begin
  update repair set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id and finished_at is null;
  update photo set proof_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where home_id = new.home_id and proof_at is null and (repair_id = new.id or instr(new.places, id));
end;
create trigger photo_of_finished after insert on photo when exists (select 1 from repair r where r.home_id = new.home_id and r.status = 'done' and (r.id = new.repair_id or instr(r.places, new.id)))
begin
  update photo set proof_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id;
end;
