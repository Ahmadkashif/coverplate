"use client";
import { Field, Form } from "./form";
import { send } from "./send";
export const ContactForm = () => (
  <Form button="Send message" className="plate" action={async (v, f) => { await send("/api/contact", v); f.reset(); return "Thank you. We have your message and will answer by email."; }}>
    <Field label="Your name" name="name" autoComplete="name" maxLength={100} />
    <Field label="Your email" name="email" type="email" autoComplete="email" />
    <p data-part="field"><label htmlFor="c-msg">Message</label><textarea id="c-msg" name="message" rows={7} required minLength={5} maxLength={4000} /><small>Please leave out tenants&apos; names and other private details.</small></p>
  </Form>
);
