# Stage 1: build (dependency layer cached).
# Tests are NOT executed here: the build stage cannot reach the PostgreSQL
# container. The suite runs in the dedicated `backend-test` compose service
# against real PostgreSQL (see docker-compose.yml and ADR for test strategy).
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
# Copy the POM first so dependency downloads are cached as a layer.
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q package -Dmaven.test.skip=true

# Stage 2: runtime with JRE only.
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /build/target/interveloz-backend.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
