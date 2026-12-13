import { headers } from "next/headers";
import { MapPinned } from "lucide-react";
import Home from "@/components/Explorer";
import { Sheet } from "@/components/Sheet";
export default async function Index({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const en = (await headers()).get("accept-language")?.startsWith("en");
  const demo = (await searchParams).demo !== undefined;
  return (
    <Home>
      <main className="stage" lang={en ? "en" : "de"}>
        <Sheet
          label={en ? "Resize panel" : "Ansicht vergrößern oder verkleinern"}
        >
          <h1 className="brand">
            <MapPinned className="logo" size={27} />
            UniNav
          </h1>
          <div>
            <h2>{en ? "Paderborn University" : "Universität Paderborn"}</h2>
            <p>Warburger Straße 100 · 33098 Paderborn</p>
          </div>
          {demo && <p className="demo">Demo</p>}
          <p role="status">
            {en
              ? "Loading map and search…"
              : "Karte und Suche werden geladen …"}
          </p>
          <a href="https://www.uni-paderborn.de/universitaet/anreise-lageplan">
            {en ? "Official campus map" : "Offizieller Lageplan"}
          </a>
        </Sheet>
      </main>
    </Home>
  );
}
