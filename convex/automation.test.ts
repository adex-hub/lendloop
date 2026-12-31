import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { hasValidSignature, signatureHeaders } from "./lib/signing";
import {
  type Backend,
  createNeighborhood,
  requestLoan,
  setDay,
} from "./test.setup";

const SECRET = "test-secret-only-used-in-tests";
const OVERDUE = "/automation/overdue-loans";
const RESULT = "/automation/reminder-result";

beforeEach(() => {
  vi.stubEnv("AUTOMATION_SECRET", SECRET);
  vi.stubEnv("N8N_WEBHOOK_URL", "https://n8n.test/webhook/loan-event");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// Stands in for n8n and keeps every call it gets.
function fakeN8n(status = 200) {
  const calls: { url: string; headers: Headers; body: string }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({
      url,
      headers: new Headers(init.headers),
      body: String(init.body),
    });
    return new Response(null, { status });
  });
  return calls;
}

// Lets the queue run, including the waits between attempts.
async function runQueue(t: Backend) {
  await t.finishAllScheduledFunctions(vi.runAllTimers);
}

async function automationsOf(t: Backend, loanId: Id<"loans">) {
  const rows = await t.run((ctx) =>
    ctx.db
      .query("automationEvents")
      .withIndex("by_loan", (q) => q.eq("loanId", loanId))
      .collect(),
  );
  return rows.map(({ kind, outcome }) => ({ kind, outcome }));
}

async function setUp() {
  const world = await createNeighborhood();
  // `setDay` only fakes the date; the queue also needs fake waiting.
  vi.useFakeTimers({ now: Date.now() });
  return world;
}

describe("signatures", () => {
  const headersOf = async (...args: Parameters<typeof signatureHeaders>) =>
    new Headers(await signatureHeaders(...args));

  test("accept what was signed and nothing else", async () => {
    const headers = await headersOf(SECRET, "loan-event", "{}");
    const check = (
      secret: string,
      purpose: "loan-event" | "reminder-result",
      body: string,
    ) => hasValidSignature(secret, purpose, headers, body);

    expect(await check(SECRET, "loan-event", "{}")).toBe(true);
    expect(await check(SECRET, "loan-event", "{ }")).toBe(false);
    expect(await check("another-secret", "loan-event", "{}")).toBe(false);
    expect(await check(SECRET, "reminder-result", "{}")).toBe(false);
  });

  test("stop working after five minutes", async () => {
    setDay("2027-03-10");
    const headers = await headersOf(SECRET, "loan-event", "{}");
    const check = () => hasValidSignature(SECRET, "loan-event", headers, "{}");

    vi.setSystemTime(Date.now() + 4 * 60 * 1000);
    expect(await check()).toBe(true);
    vi.setSystemTime(Date.now() + 2 * 60 * 1000);
    expect(await check()).toBe(false);
  });

  test("cannot be moved to a newer time", async () => {
    const headers = await headersOf(SECRET, "loan-event", "{}");
    headers.set("x-lendloop-timestamp", String(Date.now() + 1000));
    expect(await hasValidSignature(SECRET, "loan-event", headers, "{}")).toBe(
      false,
    );
  });

  test("are refused when missing or malformed", async () => {
    for (const signature of ["", "nonsense", "00".repeat(32)]) {
      const headers = new Headers({
        "x-lendloop-timestamp": String(Date.now()),
        "x-lendloop-signature": signature,
      });
      expect(await hasValidSignature(SECRET, "loan-event", headers, "")).toBe(
        false,
      );
    }
    expect(
      await hasValidSignature(SECRET, "loan-event", new Headers(), ""),
    ).toBe(false);
  });
});

describe("request notifications", () => {
  test("a request tells the owner, signed, with only what is needed", async () => {
    const calls = fakeN8n();
    const { t, borrower, toolId } = await setUp();
    const loanId = await requestLoan(
      borrower,
      toolId,
      "2027-03-20",
      "2027-03-22",
    );
    await runQueue(t);

    expect(calls).toHaveLength(1);
    const { url, headers, body } = calls[0];
    expect(url).toBe("https://n8n.test/webhook/loan-event");
    expect(JSON.parse(body)).toEqual({
      eventId: expect.any(String),
      type: "requested",
      recipientName: "Olu O.",
      otherName: "Bea O.",
      toolName: "Cordless drill",
      startDate: "2027-03-20",
      endDate: "2027-03-22",
    });
    expect(headers.get("x-lendloop-signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(await automationsOf(t, loanId)).toEqual([
      { kind: "request_notification", outcome: "sent" },
    ]);
  });

  test("each change tells the person who did not make it", async () => {
    const calls = fakeN8n();
    const { t, owner, borrower, admin, toolId } = await setUp();
    const book = (day: string) => requestLoan(borrower, toolId, day, day);

    const approved = await book("2027-03-20");
    await owner.as.mutation(api.loans.approve, { loanId: approved });
    await borrower.as.mutation(api.loans.cancel, { loanId: approved });
    const cancelledByOwner = await book("2027-03-21");
    await owner.as.mutation(api.loans.approve, { loanId: cancelledByOwner });
    await owner.as.mutation(api.loans.cancel, { loanId: cancelledByOwner });
    await book("2027-03-22");
    await admin.as.mutation(api.admin.removeTool, { toolId });
    await runQueue(t);

    const sent = calls
      .map(({ body }) => JSON.parse(body))
      .map(({ type, recipientName }) => `${type} to ${recipientName}`);
    expect(sent.sort()).toEqual(
      [
        "requested to Olu O.",
        "approved to Bea O.",
        "cancelled to Olu O.",
        "requested to Olu O.",
        "approved to Bea O.",
        "cancelled to Bea O.",
        "requested to Olu O.",
        "declined to Bea O.",
      ].sort(),
    );
    // An admin's name is nobody's business here.
    expect(calls.some(({ body }) => body.includes("Ada"))).toBe(false);
  });

  test("a failing n8n is tried six times, then recorded as failed", async () => {
    const calls = fakeN8n(500);
    const { t, borrower, toolId } = await setUp();
    const loanId = await requestLoan(
      borrower,
      toolId,
      "2027-03-20",
      "2027-03-22",
    );
    await runQueue(t);

    expect(calls).toHaveLength(6);
    expect(await automationsOf(t, loanId)).toEqual([
      { kind: "request_notification", outcome: "failed" },
    ]);
  });

  test("a refused request sends nothing", async () => {
    const calls = fakeN8n();
    const { t, owner, toolId } = await setUp();
    await expect(
      requestLoan(owner, toolId, "2027-03-20", "2027-03-22"),
    ).rejects.toThrow();
    await runQueue(t);
    expect(calls).toHaveLength(0);
  });

  test("without the n8n settings, the app works and sends nothing", async () => {
    vi.stubEnv("N8N_WEBHOOK_URL", undefined);
    const calls = fakeN8n();
    const { t, borrower, toolId } = await setUp();
    const loanId = await requestLoan(
      borrower,
      toolId,
      "2027-03-20",
      "2027-03-22",
    );
    await runQueue(t);
    expect(calls).toHaveLength(0);
    expect(await automationsOf(t, loanId)).toEqual([]);
  });

  test("loading demo data sends nothing", async () => {
    const calls = fakeN8n();
    const { t, owner } = await setUp();
    await t.mutation(internal.demo.seed, { userId: owner.id });
    await runQueue(t);
    expect(calls).toHaveLength(0);
  });
});

describe("overdue reminders", () => {
  // Due on 12 March, looked at two days later.
  async function lateLoan() {
    vi.stubEnv("N8N_WEBHOOK_URL", undefined);
    const world = await createNeighborhood();
    const loanId = await requestLoan(
      world.borrower,
      world.toolId,
      "2027-03-11",
      "2027-03-12",
    );
    await world.owner.as.mutation(api.loans.approve, { loanId });
    setDay("2027-03-14");
    return { ...world, loanId };
  }

  async function fetchOverdue(t: Backend) {
    const response = await t.fetch(OVERDUE, {
      headers: await signatureHeaders(SECRET, "overdue-loans", ""),
    });
    expect(response.status).toBe(200);
    return (await response.json()).loans;
  }

  async function report(t: Backend, result: object) {
    const body = JSON.stringify(result);
    return await t.fetch(RESULT, {
      method: "POST",
      headers: await signatureHeaders(SECRET, "reminder-result", body),
      body,
    });
  }

  test("lists late loans with only what a reminder needs", async () => {
    const { t, loanId } = await lateLoan();
    expect(await fetchOverdue(t)).toEqual([
      {
        loanId,
        reminderDate: "2027-03-14",
        borrowerName: "Bea O.",
        toolName: "Cordless drill",
        endDate: "2027-03-12",
      },
    ]);
  });

  test("a loan due today, or already returned, is not late", async () => {
    const { t, owner, loanId } = await lateLoan();
    setDay("2027-03-12");
    expect(await fetchOverdue(t)).toEqual([]);
    setDay("2027-03-14");
    await owner.as.mutation(api.loans.markReturned, { loanId });
    expect(await fetchOverdue(t)).toEqual([]);
  });

  test("a sent reminder is saved once and not handed out again that day", async () => {
    const { t, loanId } = await lateLoan();
    const sent = { loanId, reminderDate: "2027-03-14", outcome: "sent" };
    expect((await report(t, sent)).status).toBe(200);
    expect((await report(t, sent)).status).toBe(200);

    expect(await automationsOf(t, loanId)).toEqual([
      { kind: "overdue_reminder", outcome: "sent" },
    ]);
    expect(await fetchOverdue(t)).toEqual([]);

    setDay("2027-03-15");
    expect(await fetchOverdue(t)).toHaveLength(1);
  });

  test("both people and admins see the latest message on the loan", async () => {
    const { t, owner, borrower, admin, loanId } = await lateLoan();
    const seen = async () => {
      const [incoming, mine, all] = await Promise.all([
        owner.as.query(api.loans.listIncoming, {}),
        borrower.as.query(api.loans.listMyRequests, {}),
        admin.as.query(api.admin.listLoans, {
          paginationOpts: { numItems: 10, cursor: null },
        }),
      ]);
      return [incoming[0], mine[0], all.page[0]].map((loan) => loan.activity);
    };
    expect(await seen()).toEqual([null, null, null]);

    await report(t, { loanId, reminderDate: "2027-03-14", outcome: "sent" });
    setDay("2027-03-15");
    await report(t, { loanId, reminderDate: "2027-03-15", outcome: "failed" });
    const latest = {
      kind: "overdue_reminder",
      outcome: "failed",
      at: expect.any(Number),
    };
    expect(await seen()).toEqual([latest, latest, latest]);
  });

  test("a failed reminder can be tried again, and success wins", async () => {
    const { t, loanId } = await lateLoan();
    const result = { loanId, reminderDate: "2027-03-14" };
    await report(t, { ...result, outcome: "failed" });
    expect(await fetchOverdue(t)).toHaveLength(1);

    await report(t, { ...result, outcome: "sent" });
    await report(t, { ...result, outcome: "failed" });
    expect(await automationsOf(t, loanId)).toEqual([
      { kind: "overdue_reminder", outcome: "sent" },
    ]);
  });

  test("both endpoints refuse calls without a valid signature", async () => {
    const { t, loanId } = await lateLoan();
    const body = JSON.stringify({
      loanId,
      reminderDate: "2027-03-14",
      outcome: "sent",
    });
    const wrongSecret = await signatureHeaders(
      "wrong",
      "reminder-result",
      body,
    );
    const wrongPurpose = await signatureHeaders(SECRET, "loan-event", body);
    for (const headers of [{}, wrongSecret, wrongPurpose]) {
      const response = await t.fetch(RESULT, { method: "POST", headers, body });
      expect(response.status).toBe(401);
      expect((await t.fetch(OVERDUE, { headers })).status).toBe(401);
    }
    expect(await automationsOf(t, loanId)).toEqual([]);
  });

  test("both endpoints are closed while no secret is set", async () => {
    const { t } = await lateLoan();
    vi.stubEnv("AUTOMATION_SECRET", undefined);
    const headers = await signatureHeaders(SECRET, "overdue-loans", "");
    expect((await t.fetch(OVERDUE, { headers })).status).toBe(401);
  });

  test("a signed but wrong result is refused", async () => {
    const { t, loanId, toolId } = await lateLoan();
    const good = { loanId, reminderDate: "2027-03-14", outcome: "sent" };
    expect((await report(t, { ...good, outcome: "maybe" })).status).toBe(400);
    expect((await report(t, { ...good, reminderDate: "soon" })).status).toBe(
      400,
    );
    expect((await report(t, [])).status).toBe(400);
    expect((await report(t, { ...good, loanId: toolId })).status).toBe(404);
  });
});
