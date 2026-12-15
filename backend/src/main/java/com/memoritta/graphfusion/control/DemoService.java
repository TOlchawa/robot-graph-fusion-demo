package com.memoritta.graphfusion.control;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.memoritta.graphfusion.api.ControlRequest;
import com.memoritta.graphfusion.api.DemoSnapshot;
import com.memoritta.graphfusion.api.FusionMetrics;
import com.memoritta.graphfusion.api.GraphView;
import com.memoritta.graphfusion.api.RobotView;
import com.memoritta.graphfusion.api.WorldObjectView;
import com.memoritta.graphfusion.domain.EntityKind;
import com.memoritta.graphfusion.domain.ObservedEdge;
import com.memoritta.graphfusion.domain.ObservedVertex;
import com.memoritta.graphfusion.fusion.FusionFrame;
import com.memoritta.graphfusion.fusion.FusionService;
import com.memoritta.graphfusion.observation.ObservationService;
import com.memoritta.graphfusion.simulation.SimulationEngine;
import com.memoritta.graphfusion.websocket.DemoWebSocketHandler;
import dev.graphmerge.Graph;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DemoService {
    private static final Logger log = LoggerFactory.getLogger(DemoService.class);

    private final SimulationEngine simulation;
    private final ObservationService observation;
    private final FusionService fusion;
    private final DemoWebSocketHandler webSocket;
    private final ObjectMapper objectMapper;

    private volatile DemoSnapshot latest;
    private List<GraphView> localGraphs = List.of();
    private GraphView mergedGraph = new GraphView("merged", "Wspólna mapa semantyczna", List.of(), List.of());
    private FusionMetrics metrics = new FusionMetrics(0, 0, 0, false,
            0, 0, 0, 0, 0, 0, 0);
    private boolean running = true;
    private double speed = 1.0;
    private long cycle;

    public DemoService(
            SimulationEngine simulation,
            ObservationService observation,
            FusionService fusion,
            DemoWebSocketHandler webSocket,
            ObjectMapper objectMapper) {
        this.simulation = simulation;
        this.observation = observation;
        this.fusion = fusion;
        this.webSocket = webSocket;
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    void initialize() {
        runCycle(false);
    }

    @Scheduled(
            fixedDelayString = "${demo.cycle-delay-ms:3000}",
            initialDelayString = "${demo.initial-delay-ms:1500}")
    public void scheduledCycle() {
        if (running) {
            runCycle(true);
        }
    }

    public synchronized DemoSnapshot runCycle(boolean advanceWorld) {
        try {
            if (advanceWorld) {
                simulation.tick(speed);
            }
            cycle++;
            List<Graph<ObservedVertex, ObservedEdge>> graphs = observation.observe(
                    simulation.robots(), simulation.entities());
            localGraphs = fusion.toLocalViews(graphs);
            FusionFrame frame = fusion.fuse(graphs, cycle);
            mergedGraph = frame.mergedGraph();
            metrics = frame.metrics();
            publish();
        } catch (RuntimeException exception) {
            log.error("Cycle {} failed", cycle, exception);
        }
        return latest;
    }

    public synchronized DemoSnapshot control(ControlRequest request) {
        String action = request.action() == null ? "" : request.action().toLowerCase();
        switch (action) {
            case "pause" -> {
                running = false;
                publish();
            }
            case "resume" -> {
                running = true;
                publish();
            }
            case "reset" -> {
                running = true;
                simulation.reset(request.robotCount() == null ? simulation.robots().size() : request.robotCount());
                fusion.reset();
                cycle = 0;
                runCycle(false);
            }
            case "robots" -> {
                simulation.setRobotCount(request.robotCount() == null ? simulation.robots().size() : request.robotCount());
                runCycle(false);
            }
            case "speed" -> {
                if (request.speed() == null || request.speed() < 0.25 || request.speed() > 2.5) {
                    throw new IllegalArgumentException("Prędkość musi mieścić się w zakresie 0,25–2,5");
                }
                speed = request.speed();
                publish();
            }
            default -> throw new IllegalArgumentException("Nieznana akcja: " + request.action());
        }
        return latest;
    }

    private void publish() {
        List<RobotView> robots = simulation.robots().stream()
                .map(robot -> new RobotView(robot.id(), robot.name(), robot.x(), robot.z(),
                        robot.heading(), robot.battery(), robot.status(),
                        robot.observedCount(), robot.color()))
                .toList();
        List<WorldObjectView> objects = simulation.entities().stream()
                .filter(entity -> entity.active())
                .map(entity -> new WorldObjectView(entity.id(), entity.kind().name(),
                        entity.label(), entity.x(), entity.z(), entity.rotation()))
                .toList();
        latest = new DemoSnapshot(cycle, System.currentTimeMillis(), running, speed,
                robots.size(), robots, objects, localGraphs, mergedGraph, metrics,
                simulation.events());
        try {
            webSocket.broadcast(objectMapper.writeValueAsString(latest));
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Cannot serialize demo snapshot", exception);
        }
    }

    public DemoSnapshot latest() {
        return latest;
    }
}
