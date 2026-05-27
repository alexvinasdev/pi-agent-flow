import { describe, it, expect, beforeEach } from "vitest";
import {
	clearFlowRenderBootstrap,
	estimateForkContextSeed,
	getFlowRenderBootstrap,
	setFlowRenderBootstrap,
} from "../src/tui/flow-render-bootstrap.js";

describe("flow-render-bootstrap", () => {
	beforeEach(() => {
		clearFlowRenderBootstrap("call-1");
		clearFlowRenderBootstrap("call-2");
	});

	it("estimateForkContextSeed includes fork, intent, and activation overhead", () => {
		const seed = estimateForkContextSeed(
			{ messageCount: 5, userMessageCount: 2, assistantMessageCount: 3, toolCalls: {}, totalTokens: 5000, preview: "" },
			"read src/main.ts",
			10_000,
		);
		expect(seed).toBeGreaterThan(15_000);
	});

	it("stores and retrieves bootstrap by toolCallId", () => {
		setFlowRenderBootstrap("call-1", {
			contextTokens: 12_000,
			maxContextTokens: 260_000,
			model: "fireworks/kimi-k2p6-turbo",
		});
		expect(getFlowRenderBootstrap("call-1")?.contextTokens).toBe(12_000);
		expect(getFlowRenderBootstrap("call-2")).toBeUndefined();
		clearFlowRenderBootstrap("call-1");
		expect(getFlowRenderBootstrap("call-1")).toBeUndefined();
	});
});
