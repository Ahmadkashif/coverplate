import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LetterForm } from "@/client/letter-form";
import type { HomeRow } from "@/product/types";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add an inspector's letter" };
export default async function Page({ params }: PageProps<"/app/homes/[id]/letter">) {
  const home = (await pageWorkspace()).data.find<HomeRow>("home", (await params).id) ?? notFound();
  return <><h1>Inspector&apos;s letter for {home.name}</h1><LetterForm homeId={home.id} rules={home.rules} zone={home.zone} /></>;
}
