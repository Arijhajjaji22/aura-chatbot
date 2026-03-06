# ✅ Remplacez alpine par la version full
FROM eclipse-temurin:17-jdk-alpine AS build
WORKDIR /app
COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw
RUN ./mvnw dependency:go-offline -B
COPY src ./src
RUN ./mvnw package -DskipTests

# ✅ Utilisez debian/ubuntu au lieu d'alpine
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
RUN mkdir -p /app/uploads/images /app/uploads/pdfs
EXPOSE 9095
ENTRYPOINT ["java", "-jar", "app.jar"]