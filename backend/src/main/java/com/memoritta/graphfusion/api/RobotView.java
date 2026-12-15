package com.memoritta.graphfusion.api;

public record RobotView(
        int id,
        String name,
        double x,
        double z,
        double heading,
        double battery,
        String status,
        int observedCount,
        String color) {
}
