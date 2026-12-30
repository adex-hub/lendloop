import { AvailableToday } from "@/components/available-today";
import { HomeAction } from "@/components/home-action";
import { ToolPicture } from "@/components/tool-picture";

const COLLAGE = ["drill", "tent", "mixer", "ladder", "washer", "saw"] as const;

export default function Home() {
  return (
    <>
      <div className="grid items-center gap-7 pt-2 pb-10 md:grid-cols-[1.1fr_1fr] md:gap-10 md:pt-5 md:pb-15">
        <div>
          <h1 className="mb-7 text-[clamp(38px,5.6vw,64px)]/[1.03] tracking-[-0.045em]">
            Borrow what you need. Lend what you don’t.
          </h1>
          <HomeAction />
        </div>
        <div className="grid grid-cols-3 gap-3" aria-hidden="true">
          {COLLAGE.map((picture) => (
            <ToolPicture
              key={picture}
              of={picture}
              className="aspect-square rounded-pic p-[10%]"
            />
          ))}
        </div>
      </div>
      <h2 className="mb-5 text-[28px]">Available today</h2>
      <AvailableToday />
    </>
  );
}
