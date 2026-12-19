from locust import HttpUser, task, between


class CrashAlertUser(HttpUser):
    wait_time = between(0.5, 1.5)

    @task
    def send_alert(self):
        self.client.post(
            "/alert",
            json={
                "device_id": "LOCUST-DEV",
                "lat": 12.9185,
                "lng": 79.2450,
                "speed_kmh": 80.0,
                "g_force": 7.2,
                "gyro_spike": 260.0,
            },
        )
