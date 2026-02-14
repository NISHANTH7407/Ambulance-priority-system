
# Smart Ambulance Priority System - Setup Instructions

## Backend (Spring Boot)
1. Ensure Java 17 and Maven are installed.
2. Navigate to the `backend` directory.
3. Run `mvn clean install`.
4. Run `mvn spring-boot:run`.
5. The API will be available at `http://localhost:8080`.
6. H2 Console: `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:ambulance_db`).

## Frontend (React)
1. This is a standard React SPA.
2. Ensure you add a valid **Google Maps API Key** in `index.html`.
3. The frontend is configured to communicate with `localhost:8080`.
4. A "Local Simulation" fallback is included if the backend is not running, allowing for immediate visual demonstrations.

## WebSocket Testing
1. The system uses STOMP/SockJS protocol concepts over native WebSockets for broadcasting.
2. Topic: `/topic/signals`.
3. Every time an ambulance moves within 300m of a signal, the backend broadcasts the status change.
