package com.memoritta.graphfusion.api;

import java.util.List;

public record GraphNodeView(
        String id,
        String label,
        String kind,
        double x,
        double y,
        List<Integer> sources,
        String detail) {
}
