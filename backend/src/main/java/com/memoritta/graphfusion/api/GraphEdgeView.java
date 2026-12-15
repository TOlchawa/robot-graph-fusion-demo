package com.memoritta.graphfusion.api;

public record GraphEdgeView(
        String id,
        String source,
        String target,
        String label,
        int observations) {
}
