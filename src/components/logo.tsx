// The "oo" in LendLoop drawn as an infinity sign: two neighbors, one loop. The
// app icon, src/app/icon.svg, has the same shape in paler colours.
const LOOP =
  "M32 32C38 23 42 20 48 20a12 12 0 0 1 0 24C42 44 38 41 32 32C26 23 22 20 16 20a12 12 0 0 0 0 24C22 44 26 41 32 32Z";

export function Logo() {
  return (
    <span className="block">
      <span className="sr-only">LendLoop</span>
      <span
        aria-hidden="true"
        className="block text-[23px]/none font-bold tracking-[-0.03em]"
      >
        LendL
        <svg
          viewBox="0 16 64 32"
          className="mx-[0.05em] inline-block h-[0.6em] w-[1.2em] align-[-0.03em]"
        >
          <g fill="none" strokeWidth="8">
            <path
              d={LOOP}
              className="stroke-loop [clip-path:inset(0_50%_0_0)]"
            />
            <path
              d={LOOP}
              className="stroke-act [clip-path:inset(0_0_0_50%)]"
            />
          </g>
        </svg>
        p
      </span>
      {/* Between phone and laptop widths the menu needs this room. */}
      <span className="mt-1.5 block text-[11px]/none font-medium whitespace-nowrap text-soft md:max-lg:hidden">
        Borrow what you need. Lend what you don’t.
      </span>
    </span>
  );
}
