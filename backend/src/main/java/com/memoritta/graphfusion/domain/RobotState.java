package com.memoritta.graphfusion.domain;

public final class RobotState {
    public static final String[] COLORS = {"#8AB2D1", "#FFC09A", "#AAF7B3", "#C6A1CE"};

    private final int id;
    private final String name;
    private double x;
    private double z;
    private double heading;
    private double battery = 100;
    private String status = "Mapowanie";
    private int observedCount;
    private double interactionCooldown;

    public RobotState(int id, double x, double z, double heading) {
        this.id = id;
        this.name = "R" + (id + 1);
        this.x = x;
        this.z = z;
        this.heading = heading;
    }

    public int id() { return id; }
    public String name() { return name; }
    public double x() { return x; }
    public double z() { return z; }
    public double heading() { return heading; }
    public double battery() { return battery; }
    public String status() { return status; }
    public int observedCount() { return observedCount; }
    public String color() { return COLORS[id]; }
    public Position position() { return new Position(x, z); }
    public void position(double newX, double newZ) { x = newX; z = newZ; }
    public void heading(double value) { heading = value; }
    public void battery(double value) { battery = Math.max(0, Math.min(100, value)); }
    public void status(String value) { status = value; }
    public void observedCount(int value) { observedCount = value; }
    public double interactionCooldown() { return interactionCooldown; }
    public void interactionCooldown(double value) { interactionCooldown = Math.max(0, value); }
}
