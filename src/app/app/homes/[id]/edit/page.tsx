import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomeForm } from "@/client/home-form";
import { given, localChoices } from "@/product/choices";
import type { HomeRow } from "@/product/types";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";
export const metadata: Metadata = { title: "Change a home" };
export default async function Page({ params }: PageProps<"/app/homes/[id]/edit">) {
  const ws = await pageWorkspace(), home = ws.data.find<HomeRow>("home", (await params).id) ?? notFound();
  return <><h1>Change {home.name}</h1><p>Walks you already started keep the details they began with.</p><HomeForm home={given(home)} locals={localChoices(today(ws))} /></>;
}
