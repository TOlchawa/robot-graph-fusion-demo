package com.memoritta.graphfusion.domain;

public final class WorldEntity {
    private final String id;
    private final EntityKind kind;
    private final String label;
    private double x;
    private double z;
    private double rotation;
    private boolean active = true;

    public WorldEntity(String id, EntityKind kind, String label, double x, double z) {
        this.id = id;
        this.kind = kind;
        this.label = label;
        this.x = x;
        this.z = z;
    }

    public String id() { return id; }
    public EntityKind kind() { return kind; }
    public String label() { return label; }
    public double x() { return x; }
    public double z() { return z; }
    public double rotation() { return rotation; }
    public boolean active() { return active; }
    public Position position() { return new Position(x, z); }
    public void position(double newX, double newZ) { x = newX; z = newZ; }
    public void rotate(double angle) { rotation += angle; }
    public void deactivate() { active = false; }
}
