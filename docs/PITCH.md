# GoldenMinute — One-Page Pitch

## The Problem
On Indian national highways, severe crashes often go unreported for 6–14 minutes, especially in rural stretches (70.8% of fatalities) and low-connectivity zones. Victims are frequently taken to the nearest clinic rather than a trauma-capable hospital, causing preventable secondary transfers.

## The Solution
GoldenMinute turns any rider's smartphone into an automatic crash sensor:
1. **On-device detection** fuses accelerometer, gyroscope, and GPS speed drop.
2. **10-second cancel window** with loud alarm prevents false-alarm dispatches.
3. **Dual-channel delivery** tries cellular Data (3s timeout) and falls back to a compact SMS (`GM|lat|lng|speed|g|severity|ts|deviceId`).
4. **Trauma-gated dispatch** assigns the nearest available 108 ambulance (with 20s auto-escalation) and routes to the highest-scoring trauma-capable hospital.
