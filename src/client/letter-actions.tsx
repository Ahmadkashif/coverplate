"use client";
import { useState } from "react";
import { fromClock, toClock } from "@/engine/deadlines";
import { Do } from "./account-forms";
import { Field, Form } from "./form";
import { send } from "./send";

export function LetterActions({ letter, zone }: { letter: { id: string; notifiedAt: string; extendedTo: string | null; closed: boolean }; zone: string }) {
  const [edit, setEdit] = useState(false);
  return (
    <>
      <p className="acts noprint"><Do path={`/api/letters/${letter.id}`} method="PATCH" body={{ closed: !letter.closed }}>{letter.closed ? "Open again" : "The home passed"}</Do> <button type="button" className="link" aria-expanded={edit} onClick={() => setEdit(!edit)}>Change dates</button> <Do path={`/api/letters/${letter.id}`} method="DELETE" confirm="Delete this letter and its repairs?">Delete letter</Do></p>
      {edit && <Form button="Save dates" action={async (v) => { await send(`/api/letters/${letter.id}`, { notifiedAt: fromClock(v.told!, zone), extendedTo: v.extendedTo || null }, "PATCH"); window.location.reload(); }}>
        <Field label="When were you told?" name="told" type="datetime-local" defaultValue={toClock(letter.notifiedAt, zone)} />
        <Field label="Later date they agreed to, if any" name="extendedTo" type="date" required={false} defaultValue={letter.extendedTo ?? ""} hint="Doesn't apply to 24-hour items." />
      </Form>}
    </>
  );
}
