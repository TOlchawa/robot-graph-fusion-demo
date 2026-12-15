package com.memoritta.graphfusion.simulation;

import com.memoritta.graphfusion.domain.EntityKind;
import com.memoritta.graphfusion.domain.Position;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SimulationEngineTest {
    @Test
    void robotsMoveAndChangeTheEnvironment() {
        SimulationEngine world = new SimulationEngine();
        Position before = world.robots().getFirst().position();
        long initialBeacons = world.entities().stream().filter(entity -> entity.kind() == EntityKind.BEACON).count();

        for (int i = 0; i < 45; i++) world.tick(1.5);

        assertNotEquals(before, world.robots().getFirst().position());
        assertTrue(world.entities().stream().filter(entity -> entity.kind() == EntityKind.BEACON).count() > initialBeacons);
        assertTrue(world.events().size() <= 8);
    }

    @Test
    void robotCountCanChangeAtTheEndOfTheList() {
        SimulationEngine world = new SimulationEngine();
        world.setRobotCount(2);
        assertEquals(2, world.robots().size());
        world.setRobotCount(4);
        assertEquals(4, world.robots().size());
        assertEquals("R4", world.robots().getLast().name());
        assertThrows(IllegalArgumentException.class, () -> world.setRobotCount(5));
    }
}
