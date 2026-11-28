import type { Metadata } from "next";
import FitStudio from "@/features/archit/FitStudio";

export const metadata: Metadata = {
  title: "Enquiné · Try it on",
  description: "Scan your body, get Gen Z looks for your shape, and try them on live.",
};

export default function Page() {
  return <FitStudio />;
}
