import type { Metadata } from "next";
import { HomeForm } from "@/client/home-form";
import { localChoices } from "@/product/choices";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";
export const metadata: Metadata = { title: "Add a home" };
export default async function Page() { return <><h1>Add a home</h1><HomeForm locals={localChoices(today(await pageWorkspace()))} /></>; }
