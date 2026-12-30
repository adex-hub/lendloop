import type { ReactNode } from "react";
import type { Picture } from "@/lib/tools";
import type { DateRange } from "../../convex/lib/dates";
import { Row } from "./row";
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
    <Row
      id={tool._id}
      picture={tool.picture}
      title={tool.name}
      details={details}
      middle={<Availability booked={tool.bookedRanges} today={today} />}
      actions={children}
    />
  );
}
