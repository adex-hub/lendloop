import type { Doc } from "../_generated/dataModel";

// Ends every demo listing's description. It tells people that nobody is behind
// the listing, and it is how `clear` recognises the ones added to your account.
export const DEMO_NOTE = "Demo listing.";

export const NEIGHBORS = {
  marcus: { displayName: "Marcus T. (demo)", isTrustedLender: true },
  priya: { displayName: "Priya S. (demo)", isTrustedLender: true },
  joan: { displayName: "Joan W. (demo)", isTrustedLender: false },
  theo: { displayName: "Theo K. (demo)", isTrustedLender: false },
  nia: { displayName: "Nia A. (demo)", isTrustedLender: true },
  sam: { displayName: "Sam O. (demo)", isTrustedLender: false },
};

type Person = keyof typeof NEIGHBORS | "you";
type DemoTool = { owner: Person } & Pick<
  Doc<"tools">,
  "name" | "category" | "condition" | "picture" | "description"
>;

const tool = (
  owner: Person,
  name: string,
  category: DemoTool["category"],
  picture: DemoTool["picture"],
  condition: DemoTool["condition"],
  description: string,
): DemoTool => ({ owner, name, category, picture, condition, description });

// Oldest first; Browse shows the last ones at the top.
export const TOOLS = {
  // A few on your own account, so the neighbors have something to ask you for.
  yourDrill: tool(
    "you",
    "Cordless hammer drill, 18V",
    "power_tools",
    "drill",
    "good",
    "Two batteries and a charger. Fine for brick, not for concrete.",
  ),
  yourWasher: tool(
    "you",
    "Pressure washer",
    "garden",
    "washer",
    "good",
    "Needs an outdoor tap. Comes with a patio head.",
  ),
  yourLadder: tool(
    "you",
    "Extension ladder, 6 m",
    "other",
    "ladder",
    "worn",
    "Scuffed but solid. Fits on a roof rack.",
  ),
  yourShears: tool(
    "you",
    "Hedge shears",
    "garden",
    "shears",
    "good",
    "Sharpened this autumn. Wipe the blades before you return them.",
  ),

  toolbox: tool(
    "sam",
    "Household toolbox",
    "hand_tools",
    "toolbox",
    "good",
    "Screwdrivers, pliers, a tape measure and a spirit level.",
  ),
  pasta: tool(
    "nia",
    "Pasta machine",
    "kitchen",
    "pasta",
    "like_new",
    "Clamps to a worktop. Brush it clean, never wash it.",
  ),
  spade: tool(
    "joan",
    "Digging spade",
    "garden",
    "spade",
    "worn",
    "Long handle, easy on the back.",
  ),
  jigsaw: tool(
    "marcus",
    "Jigsaw",
    "power_tools",
    "saw",
    "good",
    "Comes with wood and metal blades.",
  ),
  stove: tool(
    "theo",
    "Two-burner camping stove",
    "camping",
    "stove",
    "good",
    "Gas not included. Takes standard screw-on canisters.",
  ),
  sockets: tool(
    "priya",
    "Socket set, 94 pieces",
    "hand_tools",
    "wrench",
    "like_new",
    "The 10 mm is there. Please keep it that way.",
  ),
  barrow: tool(
    "sam",
    "Wheelbarrow, 85 L",
    "garden",
    "barrow",
    "worn",
    "The tire was replaced last spring.",
  ),
  sledge: tool(
    "marcus",
    "Sledgehammer, 4 kg",
    "hand_tools",
    "hammer",
    "good",
    "Wear goggles. I can lend you those too.",
  ),
  handMixer: tool(
    "nia",
    "Hand mixer",
    "kitchen",
    "mixer",
    "good",
    "Five speeds, with whisks and dough hooks.",
  ),
  twoTent: tool(
    "theo",
    "Two-person tent",
    "camping",
    "tent",
    "good",
    "Light enough to carry on a hike.",
  ),
  stepladder: tool(
    "joan",
    "Stepladder, five steps",
    "other",
    "ladder",
    "good",
    "Has a tray for paint and tools.",
  ),
  detail: tool(
    "priya",
    "Detail sander",
    "power_tools",
    "sander",
    "good",
    "Gets into corners. A few sheets included.",
  ),
  loppers: tool(
    "sam",
    "Loppers",
    "garden",
    "shears",
    "good",
    "For branches up to 4 cm thick.",
  ),
  torque: tool(
    "marcus",
    "Torque wrench",
    "hand_tools",
    "wrench",
    "like_new",
    "Half-inch drive, 20 to 200 Nm.",
  ),
  ravioli: tool(
    "nia",
    "Pasta roller with ravioli cutter",
    "kitchen",
    "pasta",
    "good",
    "Makes enough for six people.",
  ),
  gasStove: tool(
    "joan",
    "Single-burner stove",
    "camping",
    "stove",
    "worn",
    "Small, light and slow to boil.",
  ),
  impact: tool(
    "theo",
    "Impact driver",
    "power_tools",
    "drill",
    "good",
    "For long screws. One battery.",
  ),
  edging: tool(
    "sam",
    "Edging spade",
    "garden",
    "spade",
    "good",
    "Half-moon blade for tidy lawn edges.",
  ),
  claw: tool(
    "priya",
    "Claw hammer",
    "hand_tools",
    "hammer",
    "good",
    "A plain, good hammer.",
  ),
  carWasher: tool(
    "marcus",
    "Compact pressure washer",
    "other",
    "washer",
    "good",
    "The right size for cars and bikes.",
  ),
  moving: tool(
    "theo",
    "Moving-day toolbox",
    "other",
    "toolbox",
    "good",
    "Allen keys, tape, a knife and furniture sliders.",
  ),
  mitre: tool(
    "priya",
    "Mitre saw",
    "power_tools",
    "saw",
    "like_new",
    "Heavy. Bring a car and a friend.",
  ),
  handShears: tool(
    "nia",
    "Topiary shears",
    "garden",
    "shears",
    "like_new",
    "Small and very sharp.",
  ),
  bigBarrow: tool(
    "joan",
    "Garden cart",
    "garden",
    "barrow",
    "good",
    "Four wheels, and tips to empty.",
  ),
  mixer: tool(
    "nia",
    "Stand mixer with dough hook",
    "kitchen",
    "mixer",
    "good",
    "Heavy, so plan the trip. Bowl and three attachments.",
  ),
  sander: tool(
    "priya",
    "Random orbital sander",
    "power_tools",
    "sander",
    "good",
    "Takes 125 mm discs. Bring your own.",
  ),
  tent: tool(
    "joan",
    "Four-person tent",
    "camping",
    "tent",
    "good",
    "Please dry it before you fold it.",
  ),
  saw: tool(
    "marcus",
    "Circular saw",
    "power_tools",
    "saw",
    "good",
    "185 mm blade, changed in October.",
  ),
  trimmer: tool(
    "marcus",
    "Petrol line trimmer",
    "garden",
    "strimmer",
    "good",
    "Uses a 50:1 fuel mix. Two spare spools.",
  ),
} satisfies Record<string, DemoTool>;

type DemoLoan = {
  tool: keyof typeof TOOLS;
  borrower: Person;
  // Days from today, both included.
  days: [first: number, last: number];
  status: Doc<"loans">["status"];
};

export const LOANS: DemoLoan[] = [
  // Asked of you: two that clash, one that does not, one overdue, one coming
  // up and one finished.
  { tool: "yourDrill", borrower: "joan", days: [4, 6], status: "pending" },
  { tool: "yourDrill", borrower: "marcus", days: [5, 9], status: "pending" },
  { tool: "yourShears", borrower: "nia", days: [2, 3], status: "pending" },
  { tool: "yourWasher", borrower: "theo", days: [-8, -3], status: "approved" },
  { tool: "yourLadder", borrower: "priya", days: [8, 10], status: "approved" },
  { tool: "yourShears", borrower: "sam", days: [-20, -18], status: "returned" },

  // Asked by you.
  { tool: "sander", borrower: "you", days: [-7, -2], status: "approved" },
  { tool: "tent", borrower: "you", days: [-2, 3], status: "approved" },
  { tool: "mixer", borrower: "you", days: [10, 11], status: "pending" },
  { tool: "saw", borrower: "you", days: [3, 4], status: "declined" },
  { tool: "sledge", borrower: "you", days: [-30, -28], status: "returned" },

  // Between neighbors, so some tools are away when you browse.
  { tool: "trimmer", borrower: "sam", days: [5, 7], status: "approved" },
  { tool: "mitre", borrower: "theo", days: [-1, 2], status: "approved" },
  { tool: "stove", borrower: "nia", days: [-6, -1], status: "approved" },
  { tool: "barrow", borrower: "joan", days: [0, 1], status: "approved" },
];
