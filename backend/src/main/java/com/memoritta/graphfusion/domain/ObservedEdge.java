package com.memoritta.graphfusion.domain;

/** Stable local edge identifier; semantic similarity uses only label and relation. */
public record ObservedEdge(String id, String label, RelationKind relation) {
}
