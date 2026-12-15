package com.memoritta.graphfusion.domain;

public record Position(double x, double z) {
    public double distanceTo(Position other) {
        return Math.hypot(x - other.x, z - other.z);
    }
}
