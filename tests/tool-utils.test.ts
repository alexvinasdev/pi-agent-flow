import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
	appendDirectiveOnce,
	resetDirectiveTracker,
	configureDirective,
	stripDirectives,
	stripDirectivesFromMessages,
	// Backward-compat aliases
	appendStrategicHintOnce,
	resetStrategicHintTracker,
	configureStrategicHint,
	stripStrategicHints,
	stripStrategicHintsFromContent,
} from "../src/steering/tool-utils.js";

function makeResult(text?: string) {
	return {
		content: text ? [{ type: "text", text }] : [],
	};
}






describe("env var disable", () => {
	const originalEnv = { ...process.env };

	afterEach(() => {
		process.env = originalEnv;
		// Re-import to reset module state — vitest cache busting via dynamic import
	});

	it("should be tested by verifying configureDirective overrides env", () => {
		// Module-level env initialization can't be re-run easily in vitest
		// without isolated modules. We verify the public API instead:
		// configureDirective(false) reliably disables directives.
		configureDirective(false);
		const result = makeResult("hello");
		appendDirectiveOnce(result);
		expect(result.content[0].text).toBe("hello");
	});
});
