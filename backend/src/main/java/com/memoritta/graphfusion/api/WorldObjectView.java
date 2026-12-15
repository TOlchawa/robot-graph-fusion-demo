package com.memoritta.graphfusion.api;

public record WorldObjectView(
        String id,
        String kind,
        String label,
        double x,
        double z,
        double rotation) {
}
