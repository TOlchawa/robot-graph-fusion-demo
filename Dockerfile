FROM node:22-alpine AS frontend
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM maven:3.9.11-eclipse-temurin-21 AS backend
WORKDIR /build
COPY backend/pom.xml ./backend/pom.xml
COPY backend/src ./backend/src
COPY --from=frontend /build/dist ./dist
RUN mvn -B -f backend/pom.xml package -DskipTests

FROM eclipse-temurin:21-jre
RUN groupadd --system robotfusion && useradd --system --gid robotfusion robotfusion
WORKDIR /opt/robot-graph-fusion
COPY --from=backend /build/backend/target/robot-graph-fusion-demo-1.0.0.jar ./app.jar
USER robotfusion
ENV PORT=8085
EXPOSE 8085
ENTRYPOINT ["java", "-jar", "/opt/robot-graph-fusion/app.jar"]
