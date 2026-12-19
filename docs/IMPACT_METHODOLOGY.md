# Impact Methodology

- **Simulation**: `simulation/monte_carlo.py` simulates 1,000 crashes along NH-48 Tamil Nadu with randomized locations, 22% cellular dead zones, and 15% ambulance busy rates.
- **Baseline**: Bystander discovery + 108 call delay (4–13 min, +3–7 min in dead zones) + nearest-facility routing without trauma gating.
- **Mortality Estimate**: Conservative 12%–18% relative reduction in severe trauma mortality, derived from published prehospital EMS response-time literature (Blackwell & Kaufman, *Acad Emerg Med*; WHO Prehospital Trauma Care Systems). Presented strictly as a modeled range, not a guaranteed outcome.
