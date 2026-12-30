"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { formatRange } from "@/lib/dates";
import { focusRow } from "@/lib/focus";
import { CATEGORIES, CONDITIONS } from "@/lib/tools";
import { useToday } from "@/lib/use-today";
import { api } from "../../convex/_generated/api";
import { button } from "./button";
import { ConfirmDialog, Dialog } from "./dialog";
import { LoadBoundary } from "./load-boundary";
import { ToolForm } from "./tool-form";
import { ToolRow } from "./tool-row";
import { Blank, PageHead, SkeletonRows } from "./ui";

type MyTool = FunctionReturnType<typeof api.tools.listMine>[number];

export function MyListings() {
  return (
    <>
      <PageHead
        title="My listings"
        intro="The tools you lend."
        action={<AddTool />}
      />
      <LoadBoundary what="your listings">
        <Listings />
      </LoadBoundary>
    </>
  );
}

function Listings() {
  const today = useToday();
  const tools = useQuery(api.tools.listMine, { today });
  if (!tools) return <SkeletonRows />;
  if (tools.length === 0) {
    return (
      <Blank
        title="You haven’t listed a tool"
        body="Add one and neighbors can ask to borrow it. You approve every request."
      />
    );
  }
  return (
    <ul className="border-t border-line">
      {tools.map((tool) => (
        <ToolRow
          key={tool._id}
          tool={tool}
          today={today}
          details={`${CATEGORIES[tool.category]}, ${CONDITIONS[tool.condition].toLowerCase()}`}
        >
          <EditTool tool={tool} />
          <RemoveTool tool={tool} today={today} />
        </ToolRow>
      ))}
    </ul>
  );
}

function AddTool() {
  const [open, setOpen] = useState(false);
  const create = useMutation(api.tools.create);
  return (
    <>
      <button
        type="button"
        className={button({ tone: "primary" })}
        onClick={() => setOpen(true)}
      >
        Add a tool
      </button>
      {open && (
        <ToolForm
          onSave={create}
          onDone={(name) => {
            setOpen(false);
            toast.success(`${name} is listed`);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function EditTool({ tool }: { tool: MyTool }) {
  const [open, setOpen] = useState(false);
  const update = useMutation(api.tools.update);
  return (
    <>
      <button type="button" className={button()} onClick={() => setOpen(true)}>
        Edit<span className="sr-only"> {tool.name}</span>
      </button>
      {open && (
        <ToolForm
          tool={tool}
          onSave={(fields) => update({ toolId: tool._id, ...fields })}
          onDone={(name) => {
            setOpen(false);
            toast.success(`Saved ${name}`);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

type RemoveToolProps = {
  tool: MyTool;
  today: string;
};

function RemoveTool({ tool, today }: RemoveToolProps) {
  const [open, setOpen] = useState(false);
  const remove = useMutation(api.tools.remove);
  const close = () => setOpen(false);
  const isOut = tool.bookedRanges.some((range) => range.startDate <= today);
  const bookings = tool.bookedRanges.map(formatRange).join(" and ");
  return (
    <>
      <button type="button" className={button()} onClick={() => setOpen(true)}>
        Remove<span className="sr-only"> {tool.name}</span>
      </button>
      {open && tool.bookedRanges.length > 0 && (
        <Dialog title={`You can’t remove ${tool.name} yet`} onClose={close}>
          <p>
            {isOut
              ? "It’s out on loan. Mark it returned once it’s back, then remove the listing."
              : `It’s booked for ${bookings}. Cancel that loan first, then remove the listing.`}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link
              className={button({ tone: "primary" })}
              href="/incoming"
              onClick={close}
            >
              Go to Incoming requests
            </Link>
            <button type="button" className={button()} onClick={close}>
              Close
            </button>
          </div>
        </Dialog>
      )}
      {open && tool.bookedRanges.length === 0 && (
        <ConfirmDialog
          title={`Remove ${tool.name}?`}
          confirm="Remove listing"
          busy="Removing…"
          danger
          onConfirm={() => remove({ toolId: tool._id })}
          onDone={() => {
            close();
            toast.success(`Removed ${tool.name}`);
            focusRow(tool._id);
          }}
          onClose={close}
        >
          <p>
            Neighbors will no longer see it, and any requests waiting for your
            answer will be declined. You can’t undo this.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
