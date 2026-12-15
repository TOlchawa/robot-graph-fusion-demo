package com.memoritta.graphfusion.api;

public record FusionMetrics(
        long cycle,
        double fitness,
        double previousFitness,
        boolean improved,
        int generations,
        long evaluations,
        int inputVertices,
        int mergedVertices,
        int inputEdges,
        int mergedEdges,
        long durationMs) {
}
