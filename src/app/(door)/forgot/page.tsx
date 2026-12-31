import type { Metadata } from "next";
import { ForgotForm } from "@/client/account-forms";
export const metadata: Metadata = { title: "Reset your password" };
export default function Page() { return <main><h1>Reset your password</h1><p>We email you a link to choose a new one.</p><ForgotForm /></main>; }
