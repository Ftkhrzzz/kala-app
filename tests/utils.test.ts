import test, { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cn, hashString, formatDateIndo, timeAgo } from "../src/lib/utils.ts";

describe("Kala Utility Suite", () => {
  describe("cn (tailwind merge)", () => {
    it("merges standard class names", () => {
      assert.strictEqual(cn("px-2", "py-1"), "px-2 py-1");
    });

    it("resolves conflicting tailwind classes correctly", () => {
      assert.strictEqual(cn("p-2", "p-4"), "p-4");
      assert.strictEqual(cn("bg-red-500", "bg-blue-500"), "bg-blue-500");
    });

    it("handles falsy and conditional values cleanly", () => {
      const condition = false;
      assert.strictEqual(cn("btn", condition && "active", undefined, null), "btn");
    });
  });

  describe("hashString (SHA-256 client hashing)", () => {
    it("produces a valid 64-character hex string", async () => {
      const hash = await hashString("123456");
      assert.strictEqual(typeof hash, "string");
      assert.strictEqual(hash.length, 64);
      assert.match(hash, /^[0-9a-f]{64}$/);
    });

    it("produces deterministic hash for the same input", async () => {
      const hash1 = await hashString("kala-secret-phrase");
      const hash2 = await hashString("kala-secret-phrase");
      assert.strictEqual(hash1, hash2);
    });

    it("trims whitespace before hashing", async () => {
      const hash1 = await hashString("123456");
      const hash2 = await hashString("  123456  ");
      assert.strictEqual(hash1, hash2);
    });

    it("produces different hashes for different inputs", async () => {
      const hash1 = await hashString("passcodeA");
      const hash2 = await hashString("passcodeB");
      assert.notStrictEqual(hash1, hash2);
    });
  });

  describe("formatDateIndo & timeAgo", () => {
    it("formats date in Indonesian locale", () => {
      const date = new Date(2026, 10, 8); // 8 November 2026
      const formatted = formatDateIndo(date);
      assert.match(formatted, /8 November 2026/);
    });

    it("formats recent timestamps with timeAgo", () => {
      const now = new Date();
      assert.strictEqual(timeAgo(now), "Baru saja");

      const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
      assert.strictEqual(timeAgo(tenMinutesAgo), "10 menit yang lalu");

      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
      assert.strictEqual(timeAgo(twoHoursAgo), "2 jam yang lalu");

      const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
      assert.strictEqual(timeAgo(threeDaysAgo), "3 hari yang lalu");
    });
  });
});

