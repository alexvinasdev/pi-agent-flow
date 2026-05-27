import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
	looksLikeUrlPrompt,
	looksLikeWebSearchPrompt,
} from "../src/tools/web-ops.js";
import {
	validateFetchUrl,
	runWebOps,
} from "../src/tools/web-ops.js";





describe("validateFetchUrl", () => {
	it("accepts https URLs", () => {
		expect(() => validateFetchUrl("https://example.com")).not.toThrow();
	});

	it("accepts http URLs", () => {
		expect(() => validateFetchUrl("http://example.com")).not.toThrow();
	});

	it("rejects data: URIs", () => {
		expect(() => validateFetchUrl("data:text/html,<h1>hi</h1>")).toThrow("Unsupported URL scheme");
	});

	it("rejects file: URIs", () => {
		expect(() => validateFetchUrl("file:///etc/passwd")).toThrow("Unsupported URL scheme");
	});

	it("rejects javascript: URIs", () => {
		expect(() => validateFetchUrl("javascript:alert(1)")).toThrow("Unsupported URL scheme");
	});

	it("rejects ftp: URIs", () => {
		expect(() => validateFetchUrl("ftp://evil.com/payload")).toThrow("Unsupported URL scheme");
	});

	it("rejects localhost", () => {
		expect(() => validateFetchUrl("http://localhost:3000")).toThrow("private or internal");
	});

	it("rejects 127.0.0.1", () => {
		expect(() => validateFetchUrl("http://127.0.0.1:8080")).toThrow("private or internal");
	});

	it("rejects 169.254.x.x metadata endpoints", () => {
		expect(() => validateFetchUrl("http://169.254.169.254/latest/meta-data/")).toThrow(
			"private or internal",
		);
	});

	it("rejects 10.x.x.x private ranges", () => {
		expect(() => validateFetchUrl("http://10.0.0.1/admin")).toThrow("private or internal");
	});

	it("rejects 192.168.x.x private ranges", () => {
		expect(() => validateFetchUrl("http://192.168.1.1")).toThrow("private or internal");
	});

	it("rejects 172.16-31.x.x private ranges", () => {
		expect(() => validateFetchUrl("http://172.16.0.1")).toThrow("private or internal");
		expect(() => validateFetchUrl("http://172.31.255.1")).toThrow("private or internal");
	});

	it("allows 172.32.x.x (not private)", () => {
		expect(() => validateFetchUrl("http://172.32.0.1")).not.toThrow();
	});

	it("rejects .local domains", () => {
		expect(() => validateFetchUrl("http://myserver.local/api")).toThrow("private or internal");
	});

	it("rejects .internal domains", () => {
		expect(() => validateFetchUrl("http://service.internal/health")).toThrow("private or internal");
	});

	it("rejects invalid URLs", () => {
		expect(() => validateFetchUrl("not-a-url")).toThrow("Invalid URL");
	});
});

describe("looksLikeUrlPrompt", () => {
	it("detects http URLs", () => {
		expect(looksLikeUrlPrompt("Check http://example.com")).toBe(true);
	});

	it("detects https URLs", () => {
		expect(looksLikeUrlPrompt("See https://docs.rs/foo")).toBe(true);
	});

	it("detects www URLs", () => {
		expect(looksLikeUrlPrompt("Go to www.example.com")).toBe(true);
	});

	it("returns false for plain text", () => {
		expect(looksLikeUrlPrompt("Just a regular question")).toBe(false);
	});
});

describe("looksLikeWebSearchPrompt", () => {
	it("detects 'latest version'", () => {
		expect(looksLikeWebSearchPrompt("What is the latest version of Node?")).toBe(true);
	});

	it("detects 'search the web'", () => {
		expect(looksLikeWebSearchPrompt("search the web for React hooks")).toBe(true);
	});

	it("detects 'official documentation'", () => {
		expect(looksLikeWebSearchPrompt("Find the official documentation for Vite")).toBe(true);
	});

	it("returns false for unrelated prompts", () => {
		expect(looksLikeWebSearchPrompt("Refactor this function")).toBe(false);
	});

	it("does not trigger on 'current' alone", () => {
		expect(looksLikeWebSearchPrompt("set current to 5")).toBe(false);
	});

	it("does not trigger on 'docs' alone", () => {
		expect(looksLikeWebSearchPrompt("read the docs folder")).toBe(false);
	});

	it("does not trigger on 'changelog' alone", () => {
		expect(looksLikeWebSearchPrompt("update the changelog file")).toBe(false);
	});

	it("does not trigger on 'news' alone", () => {
		expect(looksLikeWebSearchPrompt("fix the news component")).toBe(false);
	});

	it("does not trigger on 'article' alone", () => {
		expect(looksLikeWebSearchPrompt("add an article element")).toBe(false);
	});

	it("does not trigger on 'google' alone", () => {
		expect(looksLikeWebSearchPrompt("rename google variable")).toBe(false);
	});

	it("detects 'news about' pattern", () => {
		expect(looksLikeWebSearchPrompt("any news about the React 20 release?")).toBe(true);
	});
});


describe("validateFetchUrl edge cases", () => {
	it("rejects 0.0.0.0", () => {
		expect(() => validateFetchUrl("http://0.0.0.0/admin")).toThrow("private or internal");
	});

	it("rejects [::1]", () => {
		expect(() => validateFetchUrl("http://[::1]/admin")).toThrow("private or internal");
	});

	it("allows public IPs", () => {
		expect(() => validateFetchUrl("http://8.8.8.8/")).not.toThrow();
	});
});


describe("looksLikeWebSearchPrompt additional patterns", () => {
	it("detects 'up to date'", () => {
		expect(looksLikeWebSearchPrompt("Is Node.js up to date?")).toBe(true);
	});

	it("detects 'on the web'", () => {
		expect(looksLikeWebSearchPrompt("Find it on the web")).toBe(true);
	});

	it("detects 'what changed in'", () => {
		expect(looksLikeWebSearchPrompt("what changed in React 19?")).toBe(true);
	});

	it("detects 'current price'", () => {
		expect(looksLikeWebSearchPrompt("What is the current price of Bitcoin?")).toBe(true);
	});

	it("detects 'current status'", () => {
		expect(looksLikeWebSearchPrompt("current status of the server")).toBe(true);
	});

	it("detects 'google how'", () => {
		expect(looksLikeWebSearchPrompt("google how to use useEffect")).toBe(true);
	});

	it("detects 'google what'", () => {
		expect(looksLikeWebSearchPrompt("google what is TypeScript")).toBe(true);
	});

	it("detects 'google why'", () => {
		expect(looksLikeWebSearchPrompt("google why is the sky blue")).toBe(true);
	});

	it("detects 'google when'", () => {
		expect(looksLikeWebSearchPrompt("google when was Node released")).toBe(true);
	});
});

describe("runWebOps", () => {
	const mockCtx = { sessionManager: { getSessionDir: () => "/tmp/test-session" } };

	beforeEach(() => {
		vi.stubGlobal(
			"fetch",
			vi.fn((url: string) => {
				if (url.includes("search.brave.com")) {
					return Promise.resolve({
						ok: true,
						headers: { get: () => null },
						text: () =>
							Promise.resolve(
								`<html><body><a data-testid="result-title-a" href="https://example.com">Test Result</a><div data-type="web">Test snippet</div></body></html>`,
							),
					});
				}
				return Promise.reject(new Error("Network disabled in tests"));
			}),
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("handles per-op errors without aborting the array", async () => {
		const result = await runWebOps(
			{
				op: [
					{ o: "fetch", u: "not-a-url" },
					{ o: "search", q: "test query" },
				],
			},
			mockCtx,
		);

		expect(result.details.ops).toHaveLength(2);
		expect(result.details.ops[0]).toMatchObject({
			op: "fetch",
			status: "error",
			error: expect.stringContaining("Invalid URL"),
		});
		expect(result.details.ops[1]).toMatchObject({
			op: "search",
			q: "test query",
			status: "ok",
		});
		expect(result.content[0].text).toContain("Invalid URL");
		expect(result.content[0].text).toContain("Test Result");
	});

	it("rejects unknown web operations", async () => {
		const result = await runWebOps(
			{
				op: [{ o: "unknown" as any, q: "test" }],
			},
			mockCtx,
		);

		expect(result.details.ops[0]).toMatchObject({
			op: "unknown",
			status: "error",
			error: "Unknown web operation: unknown",
		});
	});
});
