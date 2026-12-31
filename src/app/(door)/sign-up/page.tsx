import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/client/account-forms";
export const metadata: Metadata = { title: "Create account" };
export default function Page() {
  return <main><h1>Create your account</h1><p>Free for 30 days with up to 3 homes. No card needed.</p><SignUpForm /><p>Have an account? <Link href="/sign-in">Sign in</Link></p></main>;
}
