# Flight Telemetry System

A real-time flight telemetry monitoring and analysis system with live tracking, mission replay, and anomaly detection capabilities.

## Overview

This system provides comprehensive monitoring of aircraft telemetry data including position, altitude, speed, battery status, and system health. It consists of three main components:

- **Backend API**: FastAPI-based REST API and WebSocket server for telemetry ingestion and distribution
- **Frontend Dashboard**: React-based web interface with real-time maps, charts, and flight analytics
- **Telemetry Simulator**: Python script for generating realistic flight telemetry data for testing

## Features

- Real-time telemetry monitoring via WebSocket connections
- Interactive map view with flight path visualization
- Live and historical flight data visualization
- Mission replay functionality
- Anomaly detection and alerting
- Multi-aircraft fleet management
- Flight phase tracking (Takeoff, Climb, Cruise, Descent, Landing)
- Battery and system health monitoring

## Screenshots

### Landing Page

![Landing Page](screenshots/landing.png)

The landing page provides an overview of the SKYNET Console platform with quick access to enter the dashboard.

### Live Mission Dashboard

![Live Mission Dashboard](screenshots/livemission.png)

Real-time telemetry monitoring with interactive map view, flight path visualization, and live telemetry data including altitude, speed, battery status, and system health.

### Mission Replay

![Mission Replay](screenshots/missionreplay.png)

Frame-by-frame analysis of past missions with playback controls, timeline scrubbing, and detailed telemetry data for each recorded moment.

### Fleet Health Audit

![Fleet Health Audit](screenshots/anomalies.png)

Automated safety violation detection and incident logging with detailed anomaly reports, safety protocol definitions, and remote command capabilities.

## Project Structure

```
telemetry/
├── backend/          # FastAPI backend application
│   ├── api/          # REST API endpoints
│   ├── core/         # Business logic and state management
│   ├── storage/      # Database repositories
│   ├── websocket/    # WebSocket handlers
│   └── main.py       # Application entry point
├── frontend/         # React frontend application
│   ├── src/
│   │   ├── api/      # API client code
│   │   ├── components/  # React components
│   │   ├── pages/    # Page components
│   │   └── hooks/    # Custom React hooks
│   └── package.json
├── simulator/        # Telemetry data simulator
│   └── telemetry_simulator.py
└── requirements.txt  # Python dependencies
```

## Prerequisites

- Python 3.10 or higher
- Node.js 18 or higher
- npm or yarn

## Installation

### Backend Setup

1. Navigate to the project root directory
2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - Windows:
     ```bash
     venv\Scripts\activate
     ```
   - macOS/Linux:
     ```bash
     source venv/bin/activate
     ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   pip install -r backend/requirements.txt
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Simulator Setup

The simulator uses the same Python environment as the backend. Ensure the backend virtual environment is activated and install simulator dependencies if needed.

## Running the Application

### Start the Backend Server

From the project root with the virtual environment activated:

```bash
cd backend
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`
API documentation is available at `http://localhost:8000/docs`

### Start the Frontend Development Server

In a new terminal, navigate to the frontend directory:

```bash
cd frontend
npm run dev
```

The frontend will be available at `http://localhost:5173`

### Run the Telemetry Simulator

In a new terminal, with the virtual environment activated:

```bash
cd simulator
python telemetry_simulator.py
```

The simulator will start generating telemetry data for multiple aircraft and sending it to the backend.

## Usage

1. Start the backend server
2. Start the frontend development server
3. Optionally start the simulator to generate test data
4. Open your browser and navigate to `http://localhost:5173`
5. Use the navigation sidebar to access different views:
   - **Live Mission**: Real-time telemetry monitoring
   - **Mission Replay**: Historical flight data replay
   - **Anomalies**: View detected anomalies and alerts

## API Endpoints

### REST API

- `GET /api/health` - Health check endpoint
- `POST /api/flights/start` - Start a new flight
- `POST /api/flights/end` - End a flight
- `GET /api/flights` - List all flights
- `GET /api/flights/{flight_id}` - Get flight details
- `POST /api/telemetry` - Ingest telemetry data

### WebSocket

- `ws://localhost:8000/ws/telemetry` - Real-time telemetry stream
  - Optional query parameter: `?flight_id={id}` to filter by flight

## Configuration

### Backend

The backend uses SQLite for data storage. The database file is created automatically at `backend/storage/telemetry.db`.

CORS is configured to allow connections from `http://localhost:5173` and `http://127.0.0.1:5173`.

### Simulator

The simulator configuration can be adjusted in `simulator/config.py`:
- Number of aircraft
- Telemetry update frequency
- Backend API URL

## Development

### Running Tests

Frontend tests:
```bash
cd frontend
npm test
```

### Building for Production

Frontend production build:
```bash
cd frontend
npm run build
```

The built files will be in the `frontend/dist` directory.

## Technologies

- **Backend**: FastAPI, SQLite, WebSockets
- **Frontend**: React, Vite, React Router, Leaflet, Recharts
- **Simulator**: Python, aiohttp

## License

This project is provided as-is for development and educational purposes.
