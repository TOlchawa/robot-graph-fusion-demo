package com.memoritta.graphfusion.fusion;

import com.memoritta.graphfusion.domain.EntityKind;
import com.memoritta.graphfusion.domain.ObservedEdge;
import com.memoritta.graphfusion.domain.ObservedVertex;
import dev.graphmerge.EdgeRef;
import dev.graphmerge.Similarity;
import dev.graphmerge.SimilarityFunction;
import dev.graphmerge.VertexRef;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

/** Semantic evidence only: no local or world identifier participates in these calculations. */
@Component
public class SemanticSimilarity {
    public SimilarityFunction<VertexRef<ObservedVertex>> vertices() {
        return (first, second) -> vertexSimilarity(first.vertex(), second.vertex());
    }

    public SimilarityFunction<EdgeRef<ObservedVertex, ObservedEdge>> edges() {
        return (first, second) -> {
            ObservedEdge a = first.edge().id();
            ObservedEdge b = second.edge().id();
            if (a.relation() != b.relation()) {
                return Similarity.known(0.0);
            }
            ObservedVertex aSource = first.edge().source();
            ObservedVertex aTarget = first.edge().target();
            ObservedVertex bSource = second.edge().source();
            ObservedVertex bTarget = second.edge().target();
            double direct = endpointScore(aSource, aTarget, bSource, bTarget);
            double reversed = endpointScore(aSource, aTarget, bTarget, bSource);
            return Similarity.known(0.12 + 0.88 * Math.max(direct, reversed));
        };
    }

    Similarity vertexSimilarity(ObservedVertex a, ObservedVertex b) {
        if (a.kind() != b.kind()) {
            return Similarity.known(0.0);
        }
        if (!a.label().equals(b.label())) {
            return Similarity.known(0.0);
        }
        if (a.kind() != EntityKind.ROBOT && !a.sector().equals(b.sector())) {
            return Similarity.known(0.04);
        }
        if (a.neighborhood().isEmpty() && b.neighborhood().isEmpty()) {
            return Similarity.unknown();
        }
        double neighborhood = jaccard(a.neighborhood(), b.neighborhood());
        return Similarity.known(0.72 + 0.28 * neighborhood);
    }

    private static double endpointScore(
            ObservedVertex aSource,
            ObservedVertex aTarget,
            ObservedVertex bSource,
            ObservedVertex bTarget) {
        double source = endpointSimilarity(aSource, bSource);
        double target = endpointSimilarity(aTarget, bTarget);
        return (source + target) / 2.0;
    }

    private static double endpointSimilarity(ObservedVertex a, ObservedVertex b) {
        if (a.kind() != b.kind() || !a.label().equals(b.label())) {
            return 0.0;
        }
        double neighborhood = jaccard(a.neighborhood(), b.neighborhood());
        double sector = a.kind() == EntityKind.ROBOT || a.sector().equals(b.sector()) ? 1.0 : 0.0;
        return 0.45 + 0.25 * neighborhood + 0.30 * sector;
    }

    private static double jaccard(java.util.List<String> first, java.util.List<String> second) {
        if (first.isEmpty() && second.isEmpty()) {
            return 0.0;
        }
        Set<String> a = new HashSet<>(first);
        Set<String> b = new HashSet<>(second);
        Set<String> intersection = new HashSet<>(a);
        intersection.retainAll(b);
        Set<String> union = new HashSet<>(a);
        union.addAll(b);
        return (double) intersection.size() / union.size();
    }
}
