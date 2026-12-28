import { describe, expect, test } from "vitest";
import {
  assertBookableRange,
  isIsoDate,
  rangesOverlap,
  todayAroundTheWorld,
} from "./dates";

const NOON = Date.parse("2027-03-10T12:00:00Z");

describe("isIsoDate", () => {
  test("accepts real days", () => {
    expect(isIsoDate("2027-03-10")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
  });

  test.each(["2027-02-30", "2027-02-29", "2027-13-01", "2027-3-1", "tomorrow", ""])(
    "rejects %j",
    (value) => {
      expect(isIsoDate(value)).toBe(false);
    },
  );
});

test("today spans the earliest and latest date in use anywhere", () => {
  expect(todayAroundTheWorld(NOON)).toEqual({
    earliest: "2027-03-10",
    latest: "2027-03-11",
  });
  expect(todayAroundTheWorld(Date.parse("2027-03-10T06:00:00Z"))).toEqual({
    earliest: "2027-03-09",
    latest: "2027-03-10",
  });
});

describe("rangesOverlap", () => {
  const booked = { startDate: "2027-03-10", endDate: "2027-03-12" };

  test.each([
    ["ends the day before", "2027-03-08", "2027-03-09", false],
    ["ends on the first day", "2027-03-08", "2027-03-10", true],
    ["sits inside", "2027-03-11", "2027-03-11", true],
    ["surrounds it", "2027-03-01", "2027-03-31", true],
    ["starts on the last day", "2027-03-12", "2027-03-14", true],
    ["starts the day after", "2027-03-13", "2027-03-14", false],
  ])("%s", (_name, startDate, endDate, expected) => {
    expect(rangesOverlap(booked, { startDate, endDate })).toBe(expected);
    expect(rangesOverlap({ startDate, endDate }, booked)).toBe(expected);
  });
});

describe("assertBookableRange", () => {
  test.each([
    ["one day, today", "2027-03-10", "2027-03-10"],
    ["exactly 30 days", "2027-03-10", "2027-04-08"],
    ["180 days ahead", "2027-09-06", "2027-09-07"],
  ])("allows %s", (_name, startDate, endDate) => {
    expect(() => assertBookableRange({ startDate, endDate }, NOON)).not.toThrow();
  });

  test.each([
    ["an end before the start", "2027-03-12", "2027-03-11"],
    ["a start in the past", "2027-03-09", "2027-03-12"],
    ["31 days", "2027-03-10", "2027-04-09"],
    ["181 days ahead", "2027-09-07", "2027-09-08"],
    ["a day that does not exist", "2027-04-30", "2027-04-31"],
  ])("rejects %s", (_name, startDate, endDate) => {
    expect(() => assertBookableRange({ startDate, endDate }, NOON)).toThrow(
      expect.objectContaining({
        data: expect.objectContaining({ code: "INVALID_INPUT" }),
      }),
    );
  });
});
