import type { SharedContext } from "../core2/snapshot.js";

export interface FlowRenderBootstrap {
	sharedContext?: SharedContext;
	model?: string;
	maxContextTokens?: number;
	contextTokens?: number;
}

const bootstrapByToolCallId = new Map<string, FlowRenderBootstrap>();

export function setFlowRenderBootstrap(toolCallId: string, meta: FlowRenderBootstrap): void {
	bootstrapByToolCallId.set(toolCallId, meta);
}

export function getFlowRenderBootstrap(toolCallId: string | undefined): FlowRenderBootstrap | undefined {
	if (!toolCallId) return undefined;
	return bootstrapByToolCallId.get(toolCallId);
}

export function clearFlowRenderBootstrap(toolCallId: string): void {
	bootstrapByToolCallId.delete(toolCallId);
}

/** Rough context size before the child prompt is built (fork + intent + activation). */
export function estimateForkContextSeed(
	sharedContext: SharedContext | undefined,
	intent: string,
	activationOverhead = 10_000,
): number {
	const forked = sharedContext?.totalTokens ?? 0;
	return forked + Math.floor(intent.length / 4) + activationOverhead;
}
