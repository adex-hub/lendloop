"use client";

import clsx from "clsx";
import { type FormEvent, useId, useState } from "react";
import {
  CATEGORIES,
  type Category,
  CONDITIONS,
  type Condition,
  entries,
  type Picture,
} from "@/lib/tools";
import { useAction } from "@/lib/use-action";
import { button } from "./button";
import { Dialog, DialogActions } from "./dialog";
import { CATEGORY_PICTURE, PICTURES, ToolPicture } from "./tool-picture";
import { ErrorNote } from "./ui";

const control =
  "w-full rounded-xl border border-control bg-white px-3 py-2.5 aria-invalid:border-2 aria-invalid:border-late";

const NAME_LIMIT = 80;
const DESCRIPTION_LIMIT = 500;

type ToolFields = {
  name: string;
  category: Category;
  condition: Condition;
  description: string;
  picture: Picture;
};

function textProblem(value: string, limit: number, ifEmpty: string): string {
  const length = value.trim().length;
  if (length === 0) return ifEmpty;
  return length > limit ? `Shorten this by ${length - limit} characters.` : "";
}

type ToolFormProps = {
  tool?: ToolFields;
  onSave: (fields: ToolFields) => Promise<unknown>;
  onDone: (name: string) => void;
  onClose: () => void;
};

export function ToolForm({ tool, onSave, onDone, onClose }: ToolFormProps) {
  const id = useId();
  const [name, setName] = useState(tool?.name ?? "");
  const [category, setCategory] = useState<Category | "">(tool?.category ?? "");
  const [condition, setCondition] = useState(tool?.condition ?? "good");
  const [description, setDescription] = useState(tool?.description ?? "");
  const [picked, setPicked] = useState<Picture | null>(tool?.picture ?? null);
  const [submitted, setSubmitted] = useState(false);
  const { busy, error, run } = useAction();

  // Until the owner picks a picture, suggest one that fits the category.
  const picture = picked ?? (category ? CATEGORY_PICTURE[category] : "toolbox");

  const problems = {
    name: textProblem(name, NAME_LIMIT, "Give the tool a name."),
    category: category ? "" : "Choose a category.",
    description: textProblem(
      description,
      DESCRIPTION_LIMIT,
      "Describe the tool in a sentence or two.",
    ),
  };
  const shown = submitted
    ? problems
    : { name: "", category: "", description: "" };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    const firstBad = (["name", "category", "description"] as const).find(
      (field) => problems[field],
    );
    if (firstBad || !category) {
      document.getElementById(`${id}-${firstBad}`)?.focus();
      return;
    }
    const fields = {
      name: name.trim(),
      category,
      condition,
      description: description.trim(),
      picture,
    };
    if (await run(() => onSave(fields))) onDone(fields.name);
  }

  return (
    <Dialog
      title={tool ? "Edit tool" : "Add a tool"}
      onClose={onClose}
      ignoreClicksOutside
    >
      <form noValidate onSubmit={onSubmit} className="grid gap-4">
        <div className="grid gap-[5px]">
          <label className="font-semibold" htmlFor={`${id}-name`}>
            Name
          </label>
          <input
            type="text"
            className={clsx(control, "min-h-11.5")}
            id={`${id}-name`}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={shown.name !== ""}
            aria-describedby={`${id}-name-error ${id}-name-hint`}
          />
          <p
            className="font-medium text-late empty:hidden"
            id={`${id}-name-error`}
          >
            {shown.name}
          </p>
          <p className="text-sm/normal text-soft" id={`${id}-name-hint`}>
            {name.trim().length} of {NAME_LIMIT} characters
          </p>
        </div>

        <div className="grid gap-[5px]">
          <label className="font-semibold" htmlFor={`${id}-category`}>
            Category
          </label>
          <select
            className={clsx(control, "min-h-11.5")}
            id={`${id}-category`}
            value={category}
            onChange={(event) => setCategory(event.target.value as Category)}
            aria-invalid={shown.category !== ""}
            aria-describedby={`${id}-category-error`}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {entries(CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <p
            className="font-medium text-late empty:hidden"
            id={`${id}-category-error`}
          >
            {shown.category}
          </p>
        </div>

        <fieldset className="grid gap-[5px]">
          <legend className="mb-1.5 font-semibold">Picture</legend>
          <div className="grid grid-cols-4 gap-2 md:grid-cols-6">
            {entries(PICTURES).map(([value, { label }]) => (
              <label key={value} className="relative font-medium">
                <input
                  type="radio"
                  className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                  name={`${id}-picture`}
                  aria-label={label}
                  checked={picture === value}
                  onChange={() => setPicked(value)}
                />
                <ToolPicture
                  of={value}
                  className="aspect-[1.15] rounded-[10px] p-1 peer-checked:shadow-[0_0_0_2px_#fff,0_0_0_5px_var(--color-act)] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-5 peer-focus-visible:outline-ink"
                />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="grid gap-[5px]">
          <legend className="mb-1.5 font-semibold">Condition</legend>
          <div className="flex flex-wrap gap-2">
            {entries(CONDITIONS).map(([value, label]) => (
              <label key={value} className="relative font-medium">
                <input
                  type="radio"
                  className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                  name={`${id}-condition`}
                  checked={condition === value}
                  onChange={() => setCondition(value)}
                />
                <span className="grid min-h-11 place-items-center rounded-full border border-control px-4 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-5 peer-focus-visible:outline-ink">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-[5px]">
          <label className="font-semibold" htmlFor={`${id}-description`}>
            Description
          </label>
          <textarea
            className={clsx(control, "min-h-26 resize-y")}
            id={`${id}-description`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            aria-invalid={shown.description !== ""}
            aria-describedby={`${id}-description-error ${id}-description-hint`}
          />
          <p
            className="font-medium text-late empty:hidden"
            id={`${id}-description-error`}
          >
            {shown.description}
          </p>
          <p className="text-sm/normal text-soft" id={`${id}-description-hint`}>
            {description.trim().length} of {DESCRIPTION_LIMIT} characters
          </p>
        </div>

        <ErrorNote error={error} />
        <DialogActions>
          <button type="button" className={button()} onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className={button({ tone: "primary" })}
            aria-disabled={busy}
          >
            {busy ? "Saving…" : tool ? "Save changes" : "List this tool"}
          </button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
