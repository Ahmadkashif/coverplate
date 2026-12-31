import type { Metadata } from "next";
import { HomeForm } from "@/client/home-form";
import { localChoices } from "@/product/choices";
export const metadata: Metadata = { title: "Add a home" };
export default function Page() { return <><h1>Add a home</h1><HomeForm locals={localChoices} /></>; }
