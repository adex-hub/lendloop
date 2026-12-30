import type { ReactNode } from "react";
import type { Picture } from "@/lib/tools";
import { ToolPicture } from "./tool-picture";

type RowProps = {
  id: string;
  picture: Picture;
  title: string;
  details: string;
  middle: ReactNode;
  actions: ReactNode;
  note?: ReactNode;
};

// Picture and name on the left, dates in the middle, buttons on the right. The
// buttons drop underneath on a tablet, and everything stacks on a phone.
export const rowGrid =
  "grid grid-cols-[56px_minmax(0,1fr)] items-start gap-x-4.5 gap-y-1.5 border-b border-line py-3 md:grid-cols-[64px_minmax(0,1fr)_minmax(0,0.8fr)] md:items-center lg:grid-cols-[64px_minmax(0,1.5fr)_minmax(0,1fr)_auto]";

// `focusRow` finds a row by its id, to follow it when it changes section.
export function Row({
  id,
  picture,
  title,
  details,
  middle,
  actions,
  note,
}: RowProps) {
  return (
    <li className={rowGrid} id={`row-${id}`} tabIndex={-1}>
      <ToolPicture
        of={picture}
        className="h-11.5 w-14 rounded-[10px] p-[5px] md:h-13 md:w-16"
      />
      <div>
        <h3 className="text-base/[1.3] tracking-[-0.005em] wrap-anywhere">
          {title}
        </h3>
        <p className="text-[15px] text-soft">{details}</p>
      </div>
      <div className="col-start-2 grid gap-px md:col-start-auto">{middle}</div>
      <div className="col-start-2 -col-end-1 flex gap-2 max-md:[&>button]:flex-1 lg:col-auto lg:min-w-50 lg:justify-end">
        {actions}
      </div>
      {note && (
        <div className="col-start-1 -col-end-1 md:col-start-2">{note}</div>
      )}
    </li>
  );
}

export function RowHint({ children }: { children: ReactNode }) {
  return (
    <p className="w-fit rounded-lg bg-note-wash px-3 py-[7px] text-[15px] text-note">
      {children}
    </p>
  );
}
