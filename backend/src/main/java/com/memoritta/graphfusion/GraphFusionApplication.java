package com.memoritta.graphfusion;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class GraphFusionApplication {
    public static void main(String[] args) {
        SpringApplication.run(GraphFusionApplication.class, args);
    }
}
