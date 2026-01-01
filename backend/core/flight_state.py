class FlightState:
    def __init__(self) -> None:
        self.active_flights: set[int] = set()

    def start(self, flight_id: int) -> None:
        self.active_flights.add(flight_id)

    def end(self, flight_id: int) -> None:
        self.active_flights.discard(flight_id)

    def get_active(self) -> set[int]:
        return self.active_flights

