package com.memoritta.graphfusion.observation;

import com.memoritta.graphfusion.domain.EntityKind;
import com.memoritta.graphfusion.domain.ObservedEdge;
import com.memoritta.graphfusion.domain.ObservedVertex;
import com.memoritta.graphfusion.domain.Position;
import com.memoritta.graphfusion.domain.RelationKind;
import com.memoritta.graphfusion.domain.RobotState;
import com.memoritta.graphfusion.domain.WorldEntity;
import dev.graphmerge.Edge;
import dev.graphmerge.Graph;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ObservationService {
    private static final double SENSOR_RANGE = 5.2;
    private static final double PROXIMITY_RANGE = 2.9;

    public List<Graph<ObservedVertex, ObservedEdge>> observe(
            List<RobotState> robots,
            List<WorldEntity> entities) {
        List<Graph<ObservedVertex, ObservedEdge>> graphs = new ArrayList<>();
        for (RobotState robot : robots) {
            graphs.add(observeRobot(robot, robots, entities));
        }
        return List.copyOf(graphs);
    }

    private Graph<ObservedVertex, ObservedEdge> observeRobot(
            RobotState robot,
            List<RobotState> robots,
            List<WorldEntity> entities) {
        List<Target> targets = new ArrayList<>();
        for (WorldEntity entity : entities) {
            if (entity.active() && robot.position().distanceTo(entity.position()) <= SENSOR_RANGE) {
                targets.add(new Target(entity.id(), entity.kind(), entity.label(), entity.position()));
            }
        }
        for (RobotState other : robots) {
            if (other.id() != robot.id()
                    && robot.position().distanceTo(other.position()) <= SENSOR_RANGE) {
                targets.add(new Target("robot-" + other.id(), EntityKind.ROBOT,
                        other.name(), other.position()));
            }
        }
        targets.sort(Comparator.comparing(Target::id));

        Map<String, VertexData> vertices = new LinkedHashMap<>();
        String selfId = localId(robot, "self");
        vertices.put(selfId, new VertexData(selfId, EntityKind.ROBOT,
                robot.name(), "ROBOT", robot.position()));
        for (Target target : targets) {
            String id = localId(robot, target.id());
            vertices.put(id, new VertexData(id, target.kind(), target.label(),
                    sector(target.position()), target.position()));
        }

        List<Edge<VertexData, ObservedEdge>> rawEdges = new ArrayList<>();
        for (Target target : targets) {
            VertexData targetVertex = vertices.get(localId(robot, target.id()));
            RelationKind relation = target.kind() == EntityKind.ROBOT
                    ? RelationKind.INTERACTS : RelationKind.OBSERVES;
            addEdge(rawEdges, vertices, selfId, targetVertex.id, relation);
        }
        for (int first = 0; first < targets.size(); first++) {
            for (int second = first + 1; second < targets.size(); second++) {
                Target a = targets.get(first);
                Target b = targets.get(second);
                if (a.position().distanceTo(b.position()) <= PROXIMITY_RANGE) {
                    addEdge(rawEdges, vertices, localId(robot, a.id()),
                            localId(robot, b.id()), RelationKind.NEAR);
                }
            }
        }

        List<ObservedVertex> resultVertices = vertices.values().stream()
                .map(VertexData::toObservedVertex)
                .toList();
        Map<VertexData, ObservedVertex> byId = new HashMap<>();
        for (ObservedVertex vertex : resultVertices) {
            byId.put(vertices.get(vertex.id()), vertex);
        }
        List<Edge<ObservedVertex, ObservedEdge>> resultEdges = rawEdges.stream()
                .map(edge -> new Edge<>(edge.id(), byId.get(edge.source()), byId.get(edge.target())))
                .toList();
        robot.observedCount(resultVertices.size());
        return Graph.undirected(resultVertices, resultEdges);
    }

    private static void addEdge(
            List<Edge<VertexData, ObservedEdge>> edges,
            Map<String, VertexData> vertices,
            String sourceId,
            String targetId,
            RelationKind relation) {
        VertexData source = vertices.get(sourceId);
        VertexData target = vertices.get(targetId);
        String edgeId = sourceId + "|" + relation + "|" + targetId;
        ObservedEdge observedEdge = new ObservedEdge(edgeId, relationLabel(relation), relation);
        edges.add(new Edge<>(observedEdge, source, target));
        source.neighborhood.add(relation + ":" + target.kind);
        target.neighborhood.add(relation + ":" + source.kind);
    }

    private static String relationLabel(RelationKind relation) {
        return switch (relation) {
            case OBSERVES -> "widzi";
            case NEAR -> "blisko";
            case INTERACTS -> "wymiana mapy";
        };
    }

    private static String localId(RobotState robot, String entityId) {
        return "r" + robot.id() + ":" + entityId;
    }

    private static String sector(Position position) {
        int x = (int) Math.floor((position.x() + 9) / 3.0);
        int z = (int) Math.floor((position.z() + 7) / 3.0);
        return "sektor " + (char) ('A' + x) + (z + 1);
    }

    private record Target(String id, EntityKind kind, String label, Position position) {
    }

    private static final class VertexData {
        private final String id;
        private final EntityKind kind;
        private final String label;
        private final String sector;
        private final Position position;
        private final List<String> neighborhood = new ArrayList<>();

        private VertexData(String id, EntityKind kind, String label, String sector, Position position) {
            this.id = id;
            this.kind = kind;
            this.label = label;
            this.sector = sector;
            this.position = position;
        }

        private ObservedVertex toObservedVertex() {
            return new ObservedVertex(id, kind, label, sector, position,
                    neighborhood.stream().sorted().distinct().toList());
        }
    }
}
