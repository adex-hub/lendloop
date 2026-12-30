import type { ReactNode } from "react";
import type { Picture } from "@/lib/tools";
import type { DateRange } from "../../convex/lib/dates";
import { ToolPicture } from "./tool-picture";
import { Availability } from "./ui";

type ToolRowProps = {
  tool: {
    _id: string;
    name: string;
    picture: Picture;
    bookedRanges: DateRange[];
  };
  details: string;
  today: string;
  children: ReactNode;
};

export function ToolRow({ tool, details, today, children }: ToolRowProps) {
  return (
    <li className="row" id={`row-${tool._id}`} tabIndex={-1} data-row>
      <ToolPicture of={tool.picture} />
      <div>
        <h3>{tool.name}</h3>
        <p className="soft">{details}</p>
      </div>
      <div className="mid">
        <Availability booked={tool.bookedRanges} today={today} />
      </div>
      <div className="do">{children}</div>
    </li>
  );
}
