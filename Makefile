.PHONY: dev seed test simulate

dev:
	docker compose up --build

seed:
	cd backend && python seed.py

test:
	cd backend && python -m pytest -v
	cd frontend && npm run build

simulate:
	cd simulation && python monte_carlo.py
