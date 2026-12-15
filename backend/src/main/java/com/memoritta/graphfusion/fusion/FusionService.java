package com.memoritta.graphfusion.fusion;

import com.memoritta.graphfusion.api.FusionMetrics;
import com.memoritta.graphfusion.api.GraphEdgeView;
import com.memoritta.graphfusion.api.GraphNodeView;
import com.memoritta.graphfusion.api.GraphView;
import com.memoritta.graphfusion.domain.ObservedEdge;
import com.memoritta.graphfusion.domain.ObservedVertex;
import dev.graphmerge.EdgeGroup;
import dev.graphmerge.EdgeRef;
import dev.graphmerge.EvolutionConfig;
import dev.graphmerge.EvolutionResult;
import dev.graphmerge.EvolutionaryGraphMerger;
import dev.graphmerge.Graph;
import dev.graphmerge.MergePlan;
import dev.graphmerge.VertexGroup;
import dev.graphmerge.VertexRef;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class FusionService {
    private final SemanticSimilarity similarity;
    private MergePlan<ObservedVertex, ObservedEdge> incumbent;
    private double incumbentFitness;

    public FusionService(SemanticSimilarity similarity) {
        this.similarity = similarity;
    }

    public synchronized FusionFrame fuse(
            List<Graph<ObservedVertex, ObservedEdge>> graphs,
            long cycle) {
        long started = System.nanoTime();
        EvolutionConfig config = EvolutionConfig.builder()
                .populationSize(30)
                .maxGenerations(28)
                .stagnationLimit(9)
                .maxMutationsPerChild(2)
                .randomSeed(10_000 + cycle)
                .vertexMergeCost(0.04)
                .edgeMergeCost(0.025)
                .build();
        EvolutionaryGraphMerger<ObservedVertex, ObservedEdge> merger = new EvolutionaryGraphMerger<>(
                graphs, similarity.vertices(), similarity.edges(), config);
        EvolutionResult<ObservedVertex, ObservedEdge> result = incumbent == null
                ? merger.merge()
                : merger.improve(incumbent);

        double previousFitness = incumbentFitness;
        boolean improved = incumbent == null
                || result.bestFitness().total() > incumbentFitness + 1.0e-12;
        incumbent = result.bestPlan();
        incumbentFitness = result.bestFitness().total();
        long durationMs = (System.nanoTime() - started) / 1_000_000;

        FusionMetrics metrics = new FusionMetrics(
                cycle,
                incumbentFitness,
                previousFitness,
                improved,
                result.generationsRun(),
                result.fitnessEvaluations(),
                incumbent.inputVertexCount(),
                incumbent.vertexGroups().size(),
                incumbent.inputEdgeCount(),
                incumbent.edgeGroups().size(),
                durationMs);
        return new FusionFrame(toMergedView(incumbent), metrics);
    }

    public synchronized void reset() {
        incumbent = null;
        incumbentFitness = 0;
    }

    public List<GraphView> toLocalViews(List<Graph<ObservedVertex, ObservedEdge>> graphs) {
        List<GraphView> views = new ArrayList<>();
        for (int graphIndex = 0; graphIndex < graphs.size(); graphIndex++) {
            Graph<ObservedVertex, ObservedEdge> graph = graphs.get(graphIndex);
            int currentGraphIndex = graphIndex;
            List<GraphNodeView> nodes = graph.vertices().stream()
                    .map(vertex -> toLocalNode(vertex, currentGraphIndex))
                    .toList();
            List<GraphEdgeView> edges = graph.edges().stream()
                    .map(edge -> new GraphEdgeView(
                            edge.id().id(),
                            edge.source().id(),
                            edge.target().id(),
                            edge.id().label(),
                            1))
                    .toList();
            views.add(new GraphView("robot-" + graphIndex,
                    "Robot R" + (graphIndex + 1), nodes, edges));
        }
        return views;
    }

    private static GraphNodeView toLocalNode(ObservedVertex vertex, int graphIndex) {
        return new GraphNodeView(
                vertex.id(),
                vertex.label(),
                vertex.kind().name(),
                vertex.position().x(),
                vertex.position().z(),
                List.of(graphIndex),
                vertex.sector() + " · " + String.join(", ", vertex.neighborhood()));
    }

    private static GraphView toMergedView(MergePlan<ObservedVertex, ObservedEdge> plan) {
        List<GraphNodeView> nodes = new ArrayList<>();
        for (int index = 0; index < plan.vertexGroups().size(); index++) {
            VertexGroup<ObservedVertex> group = plan.vertexGroups().get(index);
            ObservedVertex representative = group.members().getFirst().vertex();
            double x = group.members().stream().mapToDouble(ref -> ref.vertex().position().x()).average().orElse(0);
            double y = group.members().stream().mapToDouble(ref -> ref.vertex().position().z()).average().orElse(0);
            List<Integer> sources = group.members().stream().map(VertexRef::graphIndex).sorted().toList();
            String detail = group.members().size() + " obserwacji · " + representative.sector();
            nodes.add(new GraphNodeView("g" + index, representative.label(),
                    representative.kind().name(), x, y, sources, detail));
        }

        List<GraphEdgeView> edges = new ArrayList<>();
        for (int index = 0; index < plan.edgeGroups().size(); index++) {
            EdgeGroup<ObservedVertex, ObservedEdge> group = plan.edgeGroups().get(index);
            EdgeRef<ObservedVertex, ObservedEdge> representative = group.members().getFirst();
            edges.add(new GraphEdgeView(
                    "ge" + index,
                    "g" + group.endpointA(),
                    "g" + group.endpointB(),
                    representative.edge().id().label(),
                    group.members().size()));
        }
        return new GraphView("merged", "Wspólna mapa semantyczna", nodes, edges);
    }
}
