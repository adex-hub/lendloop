"use client";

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
import { Dialog } from "./dialog";
import { CATEGORY_PICTURE, PICTURES, ToolPicture } from "./tool-picture";
import { ErrorNote } from "./ui";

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
    <Dialog title={tool ? "Edit tool" : "Add a tool"} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} style={{ display: "grid", gap: 16 }}>
        <div className="field">
          <label htmlFor={`${id}-name`}>Name</label>
          <input
            type="text"
            id={`${id}-name`}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={shown.name !== ""}
            aria-describedby={`${id}-name-error ${id}-name-hint`}
          />
          <p className="err" id={`${id}-name-error`}>
            {shown.name}
          </p>
          <p className="hint" id={`${id}-name-hint`}>
            {name.trim().length} of {NAME_LIMIT} characters
          </p>
        </div>

        <div className="field">
          <label htmlFor={`${id}-category`}>Category</label>
          <select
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
          <p className="err" id={`${id}-category-error`}>
            {shown.category}
          </p>
        </div>

        <fieldset className="field">
          <legend>Picture</legend>
          <div className="pics">
            {entries(PICTURES).map(([value, { label }]) => (
              <label key={value}>
                <input
                  type="radio"
                  name={`${id}-picture`}
                  aria-label={label}
                  checked={picture === value}
                  onChange={() => setPicked(value)}
                />
                <ToolPicture of={value} />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend>Condition</legend>
          <div className="radios">
            {entries(CONDITIONS).map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name={`${id}-condition`}
                  checked={condition === value}
                  onChange={() => setCondition(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="field">
          <label htmlFor={`${id}-description`}>Description</label>
          <textarea
            id={`${id}-description`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            aria-invalid={shown.description !== ""}
            aria-describedby={`${id}-description-error ${id}-description-hint`}
          />
          <p className="err" id={`${id}-description-error`}>
            {shown.description}
          </p>
          <p className="hint" id={`${id}-description-hint`}>
            {description.trim().length} of {DESCRIPTION_LIMIT} characters
          </p>
        </div>

        <ErrorNote error={error} />
        <div className="foot">
          <button
            type="submit"
            className="btn btn-primary"
            aria-disabled={busy}
          >
            {busy ? "Saving…" : tool ? "Save changes" : "List this tool"}
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
