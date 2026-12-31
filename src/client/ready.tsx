"use client";
import { useEffect, useState } from "react";
import { send } from "./send";

/** Quietly gets this phone ready to walk with no signal, and sends anything still waiting. */
export function KeepReady() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("indexedDB" in window)) return;
    void navigator.serviceWorker.register("/sw.js").catch(() => {});
    void import("./offline").then(async (o) => { await o.sync(); setLeft(await o.waiting()); }).catch(() => {});
  }, []);
  return left ? <p role="note" className="strip">This phone still has work that isn&apos;t in your account. <a href="/walk">Open your walks</a></p> : null;
}

/** Signing out clears the phone, so it first says what would be lost. */
export function SignOut() {
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const out = async (sure: boolean) => {
    setBusy(true); setError("");
    try {
      const o = await import("./offline");
      if (!sure) { await o.sync().catch(() => {}); const n = await o.waiting().catch(() => 0); if (n) { setLeft(n); setBusy(false); return; } }
      await send("/api/auth/sign-out");
      await o.local.clear().catch(() => {});
      window.location.assign("/");
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  return (
    <span data-part="do">
      {left ? <span role="group" aria-label="Sign out"><strong>{left} {left === 1 ? "thing" : "things"} on this phone {left === 1 ? "hasn't" : "haven't"} been saved to your account.</strong> Signing out deletes {left === 1 ? "it" : "them"}. <button type="button" className="second" autoFocus onClick={() => setLeft(0)}>Stay signed in</button> <button type="button" className="danger" disabled={busy} onClick={() => out(true)}>Sign out and delete</button></span>
        : <button type="button" className="link" disabled={busy} onClick={() => out(false)}>Sign out</button>}
      <span role="alert" className="error">{error}</span>
    </span>
  );
}
