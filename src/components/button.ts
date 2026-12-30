import { cva } from "class-variance-authority";

// Classes rather than a component, because links and buttons share the look.
// Busy buttons use aria-disabled, which keeps keyboard focus on them.
export const button = cva(
  "inline-flex items-center justify-center rounded-xl border whitespace-nowrap transition-[scale,background-color] duration-120 ease-out active:scale-98 aria-disabled:scale-100 aria-disabled:cursor-default aria-disabled:border-off aria-disabled:bg-off aria-disabled:text-soft",
  {
    variants: {
      tone: {
        plain: "border-control bg-white font-semibold hover:bg-wash",
        primary: "border-act bg-act font-semibold text-white hover:bg-act-deep",
        danger:
          "border-late bg-late font-semibold text-white hover:bg-late-deep",
        text: "border-transparent font-medium underline underline-offset-3",
      },
      size: {
        normal: "min-h-11 px-4.5",
        big: "min-h-13 px-6",
        inline: "min-h-11",
      },
    },
    defaultVariants: { tone: "plain", size: "normal" },
  },
);
