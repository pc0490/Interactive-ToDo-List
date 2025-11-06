# Interactive ToDo (React + Spring Boot + MySQL)

## Prerequisites
- Java 17+
- Maven 3.9+
- Node.js 18+
- MySQL 8+

## Backend (Spring Boot)

1. Update database credentials in `backend/src/main/resources/application.properties`.
2. Run the backend:
   - Build: `mvn -f backend/pom.xml clean package`
   - Start: `mvn -f backend/pom.xml spring-boot:run`
   - API base URL: `http://localhost:8083`

### REST API
- `GET /api/todos` — list (page,size,completed optional)
- `POST /api/todos` — create
- `GET /api/todos/{id}` — get by id
- `PUT /api/todos/{id}` — update
- `DELETE /api/todos/{id}` — delete

## Frontend (React + Vite)

1. Install deps: `npm install` inside `frontend`.
2. Start dev server: `npm run dev` (default `http://localhost:5173`).

The frontend expects the backend at `http://localhost:8083` and uses `framer-motion` for animated transitions. Dark theme is enabled by default.

## Scripts
- Start backend: `mvn -f backend/pom.xml spring-boot:run`
- Start frontend: `cd frontend && npm run dev`


