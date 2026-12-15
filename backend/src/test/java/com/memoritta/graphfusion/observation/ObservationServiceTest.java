package com.memoritta.graphfusion.observation;

import com.memoritta.graphfusion.domain.ObservedEdge;
import com.memoritta.graphfusion.domain.ObservedVertex;
import com.memoritta.graphfusion.simulation.SimulationEngine;
import dev.graphmerge.Graph;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ObservationServiceTest {
    private final ObservationService observations = new ObservationService();

    @Test
    void createsOneSmallConsistentGraphPerRobot() {
        SimulationEngine world = new SimulationEngine();

        List<Graph<ObservedVertex, ObservedEdge>> graphs = observations.observe(world.robots(), world.entities());

        assertEquals(3, graphs.size());
        graphs.forEach(graph -> {
            assertTrue(graph.vertices().size() >= 2);
            assertTrue(graph.vertices().size() < 30);
            graph.edges().forEach(edge -> {
                assertTrue(graph.vertices().contains(edge.source()));
                assertTrue(graph.vertices().contains(edge.target()));
            });
        });
    }

    @Test
    void sensorRangeLimitsLocalKnowledge() {
        SimulationEngine world = new SimulationEngine();
        world.robots().get(0).position(0, 0);
        world.robots().get(1).position(0.5, 0);

        List<Graph<ObservedVertex, ObservedEdge>> graphs = observations.observe(world.robots(), world.entities());
        long totalObservations = graphs.stream().mapToLong(graph -> graph.vertices().size()).sum();

        assertTrue(totalObservations > world.entities().size(),
                "Shared objects should appear in more than one local graph");
        graphs.forEach(graph -> assertTrue(graph.vertices().stream()
                .allMatch(vertex -> vertex.id().startsWith("r"))));
    }
}
