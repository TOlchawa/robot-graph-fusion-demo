package com.memoritta.graphfusion.api;

import java.util.List;

public record GraphView(
        String id,
        String title,
        List<GraphNodeView> nodes,
        List<GraphEdgeView> edges) {
}
