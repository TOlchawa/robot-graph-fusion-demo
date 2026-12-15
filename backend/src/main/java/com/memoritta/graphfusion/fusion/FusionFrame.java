package com.memoritta.graphfusion.fusion;

import com.memoritta.graphfusion.api.FusionMetrics;
import com.memoritta.graphfusion.api.GraphView;

public record FusionFrame(GraphView mergedGraph, FusionMetrics metrics) {
}
