package com.memoritta.graphfusion.domain;

import java.util.List;
import java.util.Objects;

/**
 * One robot's observation. Equality deliberately follows the stable local observation ID so that
 * the evolutionary library can rebase the previous plan after the observed position changes.
 * That ID is never inspected by the similarity functions.
 */
public final class ObservedVertex {
    private final String id;
    private final EntityKind kind;
    private final String label;
    private final String sector;
    private final Position position;
    private final List<String> neighborhood;

    public ObservedVertex(
            String id,
            EntityKind kind,
            String label,
            String sector,
            Position position,
            List<String> neighborhood) {
        this.id = Objects.requireNonNull(id);
        this.kind = Objects.requireNonNull(kind);
        this.label = Objects.requireNonNull(label);
        this.sector = Objects.requireNonNull(sector);
        this.position = Objects.requireNonNull(position);
        this.neighborhood = List.copyOf(neighborhood);
    }

    public String id() { return id; }
    public EntityKind kind() { return kind; }
    public String label() { return label; }
    public String sector() { return sector; }
    public Position position() { return position; }
    public List<String> neighborhood() { return neighborhood; }

    @Override
    public boolean equals(Object other) {
        return other instanceof ObservedVertex vertex && id.equals(vertex.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }

    @Override
    public String toString() {
        return id + "[" + label + "]";
    }
}
