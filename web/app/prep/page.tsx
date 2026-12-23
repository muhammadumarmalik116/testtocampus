import type { Metadata } from "next";
import { PREP_HTML } from "@/content/prep";

export const metadata: Metadata = { title: "Prep Material", description: "Official syllabi, free PDFs, recommended books and quick notes for MDCAT, ECAT, NUST NET and FAST." };

// The prep content is HTML written by our team, carried over from the old site.
export default function PrepPage() {
  return <div dangerouslySetInnerHTML={{ __html: PREP_HTML }} />;
}
