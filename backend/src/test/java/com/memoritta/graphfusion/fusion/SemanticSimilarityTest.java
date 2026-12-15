package com.memoritta.graphfusion.fusion;

import com.memoritta.graphfusion.domain.EntityKind;
import com.memoritta.graphfusion.domain.ObservedVertex;
import com.memoritta.graphfusion.domain.Position;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SemanticSimilarityTest {
    private final SemanticSimilarity similarity = new SemanticSimilarity();

    @Test
    void usesSemanticsRatherThanTechnicalIds() {
        ObservedVertex first = vertex("r0:secret-world-id", "sektor A1", List.of("OBSERVES:ROBOT"));
        ObservedVertex second = vertex("r1:another-id", "sektor A1", List.of("OBSERVES:ROBOT"));

        double score = similarity.vertexSimilarity(first, second).knownValue();

        assertEquals(1.0, score, 1.0e-9);
    }

    @Test
    void neighborhoodAndSectorAffectEvidence() {
        ObservedVertex reference = vertex("a", "sektor A1", List.of("OBSERVES:ROBOT", "NEAR:OBSTACLE"));
        ObservedVertex sameContext = vertex("b", "sektor A1", List.of("OBSERVES:ROBOT", "NEAR:OBSTACLE"));
        ObservedVertex differentContext = vertex("c", "sektor A1", List.of("OBSERVES:ROBOT"));
        ObservedVertex differentSector = vertex("d", "sektor D4", List.of("OBSERVES:ROBOT", "NEAR:OBSTACLE"));

        assertTrue(similarity.vertexSimilarity(reference, sameContext).knownValue()
                > similarity.vertexSimilarity(reference, differentContext).knownValue());
        assertTrue(similarity.vertexSimilarity(reference, differentContext).knownValue()
                > similarity.vertexSimilarity(reference, differentSector).knownValue());
    }

    @Test
    void incompatibleKindsAreExplicitlyNotIdentical() {
        ObservedVertex resource = vertex("a", "sektor A1", List.of());
        ObservedVertex obstacle = new ObservedVertex("b", EntityKind.OBSTACLE, "Zasób",
                "sektor A1", new Position(0, 0), List.of());

        assertEquals(0.0, similarity.vertexSimilarity(resource, obstacle).knownValue());
    }

    private static ObservedVertex vertex(String id, String sector, List<String> neighborhood) {
        return new ObservedVertex(id, EntityKind.RESOURCE, "Zasób", sector,
                new Position(1, 2), neighborhood);
    }
}
