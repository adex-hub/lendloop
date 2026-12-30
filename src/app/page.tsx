import { AvailableToday } from "@/components/available-today";
import { HomeAction } from "@/components/home-action";
import { ToolPicture } from "@/components/tool-picture";

const COLLAGE = ["drill", "tent", "mixer", "ladder", "washer", "saw"] as const;

export default function Home() {
  return (
    <>
      <div className="pitch">
        <div>
          <h1>Borrow what you need. Lend what you don’t.</h1>
          <HomeAction />
        </div>
        <div className="collage" aria-hidden="true">
          {COLLAGE.map((picture) => (
            <ToolPicture key={picture} of={picture} />
          ))}
        </div>
      </div>
      <h2 style={{ fontSize: 28, marginBottom: 20 }}>Available today</h2>
      <AvailableToday />
    </>
  );
}
