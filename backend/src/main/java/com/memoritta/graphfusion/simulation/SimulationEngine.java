package com.memoritta.graphfusion.simulation;

import com.memoritta.graphfusion.domain.EntityKind;
import com.memoritta.graphfusion.domain.Position;
import com.memoritta.graphfusion.domain.RobotState;
import com.memoritta.graphfusion.domain.WorldEntity;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Component
public class SimulationEngine {
    private static final double[][] STARTS = {
            {-7.0, -5.0}, {7.0, 5.0}, {-7.0, 5.0}, {7.0, -5.0}
    };

    private final List<RobotState> robots = new ArrayList<>();
    private final List<WorldEntity> entities = new ArrayList<>();
    private final List<WorldEntity> pendingEntities = new ArrayList<>();
    private final List<String> events = new ArrayList<>();
    private long tick;
    private int beaconSequence;

    public SimulationEngine() {
        reset(3);
    }

    public synchronized void reset(int robotCount) {
        robots.clear();
        entities.clear();
        pendingEntities.clear();
        events.clear();
        tick = 0;
        beaconSequence = 0;
        for (int i = 0; i < robotCount; i++) {
            robots.add(new RobotState(i, STARTS[i][0], STARTS[i][1], i * Math.PI / 2));
        }
        addResource(-5.4, -3.2);
        addResource(-1.4, -4.5);
        addResource(4.4, -3.4);
        addResource(6.0, 1.8);
        addResource(1.2, 4.2);
        addResource(-4.2, 4.3);
        addResource(-6.0, 0.8);
        addResource(3.1, 0.1);
        addObstacle("O1", -2.2, -0.3);
        addObstacle("O2", 2.0, -1.7);
        addObstacle("O3", 0.2, 2.2);
        addObstacle("O4", 5.2, 4.7);
        addObstacle("O5", -5.2, -5.0);
        entities.add(new WorldEntity("C1", EntityKind.CHARGER, "Ładowarka", -7.0, 5.0));
        entities.add(new WorldEntity("B0", EntityKind.BEACON, "Sygnalizator", 6.2, -5.0));
        events.add("Symulacja gotowa — centrala czeka na obserwacje");
    }

    public synchronized void tick(double speed) {
        tick++;
        for (RobotState robot : robots) {
            robot.interactionCooldown(robot.interactionCooldown() - 1);
            moveRobot(robot, speed);
        }
        entities.addAll(pendingEntities);
        pendingEntities.clear();
        resolveInteractions();
        robots.forEach(robot -> robot.battery(robot.battery() - 0.055 * speed));
    }

    private void moveRobot(RobotState robot, double speed) {
        WorldEntity target = findTarget(robot);
        if (target != null) {
            double desired = Math.atan2(target.z() - robot.z(), target.x() - robot.x());
            robot.heading(turnToward(robot.heading(), desired, 0.22 * speed));
        } else {
            robot.heading(robot.heading() + Math.sin(tick * 0.035 + robot.id()) * 0.055 * speed);
        }

        double step = 0.34 * speed;
        double nextX = clamp(robot.x() + Math.cos(robot.heading()) * step, -8.2, 8.2);
        double nextZ = clamp(robot.z() + Math.sin(robot.heading()) * step, -6.2, 6.2);
        robot.position(nextX, nextZ);
        robot.status(target != null && target.kind() == EntityKind.CHARGER ? "Szukam ładowarki" : "Mapowanie");

        for (WorldEntity entity : entities) {
            if (!entity.active()) continue;
            double distance = robot.position().distanceTo(entity.position());
            if (entity.kind() == EntityKind.RESOURCE && distance < 0.72) {
                collectResource(robot, entity);
            } else if (entity.kind() == EntityKind.CHARGER && distance < 1.1) {
                robot.battery(robot.battery() + 3.8);
                robot.status("Ładowanie");
            } else if (entity.kind() == EntityKind.OBSTACLE && distance < 0.82) {
                pushObstacle(robot, entity);
            }
        }
        if (Math.abs(robot.x()) >= 8.15 || Math.abs(robot.z()) >= 6.15) {
            robot.heading(robot.heading() + Math.PI * 0.72);
        }
    }

    private WorldEntity findTarget(RobotState robot) {
        EntityKind desired = robot.battery() < 26 ? EntityKind.CHARGER : EntityKind.RESOURCE;
        return entities.stream()
                .filter(WorldEntity::active)
                .filter(entity -> entity.kind() == desired)
                .min(Comparator.comparingDouble(entity -> robot.position().distanceTo(entity.position())))
                .orElse(null);
    }

    private void collectResource(RobotState robot, WorldEntity resource) {
        resource.deactivate();
        double x = resource.x();
        double z = resource.z();
        robot.battery(robot.battery() + 7);
        robot.status("Zasób zebrany");
        String beaconId = "B" + (++beaconSequence);
        pendingEntities.add(new WorldEntity(beaconId, EntityKind.BEACON, "Sygnalizator", x, z));
        events.addFirst(robot.name() + " zebrał zasób i ustawił sygnalizator " + beaconId);
        trimEvents();
    }

    private void pushObstacle(RobotState robot, WorldEntity obstacle) {
        double dx = obstacle.x() - robot.x();
        double dz = obstacle.z() - robot.z();
        double length = Math.max(0.1, Math.hypot(dx, dz));
        obstacle.position(clamp(obstacle.x() + dx / length * 0.18, -8.0, 8.0),
                clamp(obstacle.z() + dz / length * 0.18, -6.0, 6.0));
        obstacle.rotate(0.24);
        robot.heading(robot.heading() + 0.48);
        robot.status("Omijam przeszkodę");
        if (robot.interactionCooldown() <= 0) {
            events.addFirst(robot.name() + " przesunął przeszkodę — grafy wymagają aktualizacji");
            robot.interactionCooldown(6);
            trimEvents();
        }
    }

    private void resolveInteractions() {
        for (int first = 0; first < robots.size(); first++) {
            for (int second = first + 1; second < robots.size(); second++) {
                RobotState a = robots.get(first);
                RobotState b = robots.get(second);
                if (a.position().distanceTo(b.position()) < 1.4) {
                    a.status("Wymiana mapy");
                    b.status("Wymiana mapy");
                    a.heading(a.heading() + 0.18);
                    b.heading(b.heading() - 0.18);
                    if (a.interactionCooldown() <= 0 && b.interactionCooldown() <= 0) {
                        events.addFirst(a.name() + " ↔ " + b.name() + ": wymiana lokalnych map");
                        a.interactionCooldown(7);
                        b.interactionCooldown(7);
                        trimEvents();
                    }
                }
            }
        }
    }

    public synchronized void setRobotCount(int count) {
        if (count < 2 || count > 4) {
            throw new IllegalArgumentException("Liczba robotów musi wynosić 2–4");
        }
        while (robots.size() > count) {
            robots.removeLast();
        }
        while (robots.size() < count) {
            int id = robots.size();
            robots.add(new RobotState(id, STARTS[id][0], STARTS[id][1], id * Math.PI / 2));
        }
        events.addFirst("Aktywne roboty: " + count + " — poprzedni plan zostanie zaadaptowany");
        trimEvents();
    }

    private void addResource(double x, double z) {
        entities.add(new WorldEntity("E" + (entities.size() + 1), EntityKind.RESOURCE, "Zasób", x, z));
    }

    private void addObstacle(String id, double x, double z) {
        entities.add(new WorldEntity(id, EntityKind.OBSTACLE, "Przeszkoda", x, z));
    }

    private void trimEvents() {
        if (events.size() > 8) {
            events.removeLast();
        }
    }

    private static double turnToward(double current, double desired, double maximum) {
        double difference = Math.atan2(Math.sin(desired - current), Math.cos(desired - current));
        return current + clamp(difference, -maximum, maximum);
    }

    private static double clamp(double value, double minimum, double maximum) {
        return Math.max(minimum, Math.min(maximum, value));
    }

    public synchronized List<RobotState> robots() { return List.copyOf(robots); }
    public synchronized List<WorldEntity> entities() { return List.copyOf(entities); }
    public synchronized List<String> events() { return List.copyOf(events); }
    public synchronized long tick() { return tick; }
}
