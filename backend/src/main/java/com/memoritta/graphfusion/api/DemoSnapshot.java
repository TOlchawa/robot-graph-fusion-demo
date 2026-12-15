package com.memoritta.graphfusion.api;

import java.util.List;

public record DemoSnapshot(
        long cycle,
        long timestamp,
        boolean running,
        double speed,
        int robotCount,
        List<RobotView> robots,
        List<WorldObjectView> objects,
        List<GraphView> localGraphs,
        GraphView mergedGraph,
        FusionMetrics metrics,
        List<String> events) {
}
