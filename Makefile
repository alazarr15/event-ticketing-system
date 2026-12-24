.PHONY: up down build logs migrate seed test

up:
	docker compose up --build

down:
	docker compose down

logs:
	docker compose logs -f

migrate:
	docker compose exec backend python manage.py migrate

seed:
	docker compose exec backend python manage.py seed_demo

test:
	docker compose exec backend pytest -v
