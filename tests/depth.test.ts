import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  parseBoolean,
  parseNonNegativeInt,
  resolveFlowDepthConfig,
  FLOW_DEPTH_ENV,
  FLOW_MAX_DEPTH_ENV,
  FLOW_STACK_ENV,
  FLOW_PREVENT_CYCLES_ENV,
} from "../src/flow/depth.js";

describe("parseBoolean", () => {
  it("returns true for '1'", () => expect(parseBoolean("1")).toBe(true));
  it("returns true for 'true'", () => expect(parseBoolean("true")).toBe(true));
  it("returns true for 'yes'", () => expect(parseBoolean("yes")).toBe(true));
  it("returns true for 'on'", () => expect(parseBoolean("on")).toBe(true));
  it("returns false for '0'", () => expect(parseBoolean("0")).toBe(false));
  it("returns false for 'false'", () => expect(parseBoolean("false")).toBe(false));
  it("returns false for 'no'", () => expect(parseBoolean("no")).toBe(false));
  it("returns false for 'off'", () => expect(parseBoolean("off")).toBe(false));
  it("returns null for random string", () => expect(parseBoolean("maybe")).toBeNull());
  it("returns null for empty string", () => expect(parseBoolean("")).toBeNull());
  it("passes through boolean true", () => expect(parseBoolean(true)).toBe(true));
  it("passes through boolean false", () => expect(parseBoolean(false)).toBe(false));
  it("returns null for number", () => expect(parseBoolean(1)).toBeNull());
  it("returns null for null", () => expect(parseBoolean(null)).toBeNull());
  it("is case-insensitive", () => expect(parseBoolean("TRUE")).toBe(true));
});

describe("parseNonNegativeInt", () => {
  it("parses '0'", () => expect(parseNonNegativeInt("0")).toBe(0));
  it("parses '3'", () => expect(parseNonNegativeInt("3")).toBe(3));
  it("returns null for negative", () => expect(parseNonNegativeInt("-1")).toBeNull());
  it("returns null for float", () => expect(parseNonNegativeInt("3.5")).toBeNull());
  it("returns null for text", () => expect(parseNonNegativeInt("abc")).toBeNull());
  it("returns null for empty", () => expect(parseNonNegativeInt("")).toBeNull());
  it("returns null for non-string", () => expect(parseNonNegativeInt(5)).toBeNull());
  it("returns null for huge number", () => expect(parseNonNegativeInt("99999999999999999999")).toBeNull());
});


