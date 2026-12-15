package com.memoritta.graphfusion.fusion;

import com.memoritta.graphfusion.api.FusionMetrics;
import com.memoritta.graphfusion.domain.ObservedEdge;
import com.memoritta.graphfusion.domain.ObservedVertex;
import com.memoritta.graphfusion.observation.ObservationService;
import com.memoritta.graphfusion.simulation.SimulationEngine;
import dev.graphmerge.Graph;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FusionServiceTest {
    private final ObservationService observations = new ObservationService();

    @Test
    void repeatedlyImprovesPreviousPlanWithoutDecreasingFitness() {
        SimulationEngine world = new SimulationEngine();
        FusionService fusion = new FusionService(new SemanticSimilarity());
        List<Graph<ObservedVertex, ObservedEdge>> graphs = observations.observe(world.robots(), world.entities());
        double previous = Double.NEGATIVE_INFINITY;

        for (int cycle = 1; cycle <= 4; cycle++) {
            FusionMetrics metrics = fusion.fuse(graphs, cycle).metrics();
            assertTrue(metrics.fitness() >= previous - 1.0e-9);
            assertEquals(cycle, metrics.cycle());
            assertTrue(metrics.mergedVertices() <= metrics.inputVertices());
            assertTrue(metrics.mergedEdges() <= metrics.inputEdges());
            previous = metrics.fitness();
        }
    }

    @Test
    void adaptsPreviousPlanWhenRobotCountChanges() {
        SimulationEngine world = new SimulationEngine();
        FusionService fusion = new FusionService(new SemanticSimilarity());
        fusion.fuse(observations.observe(world.robots(), world.entities()), 1);

        world.setRobotCount(2);
        FusionFrame reduced = fusion.fuse(observations.observe(world.robots(), world.entities()), 2);
        assertEquals(2, reduced.mergedGraph().nodes().stream()
                .flatMap(node -> node.sources().stream()).distinct().count());

        world.setRobotCount(4);
        List<Graph<ObservedVertex, ObservedEdge>> expandedGraphs = observations.observe(world.robots(), world.entities());
        FusionFrame expanded = fusion.fuse(expandedGraphs, 3);
        assertEquals(4, expanded.mergedGraph().nodes().stream()
                .flatMap(node -> node.sources().stream()).distinct().count());
        assertEquals(expandedGraphs.stream().mapToInt(graph -> graph.vertices().size()).sum(),
                expanded.metrics().inputVertices());
    }
}
