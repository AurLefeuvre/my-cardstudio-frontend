.PHONY: install dev build lint format format-check test test-watch test-coverage precommit-install precommit secrets-scan

install:
	npm install

run:
	npm run dev

build:
	npm run build

lint:
	npm run lint

format:
	npm run format

format-check:
	npm run format:check

test:
	npm run test:run

test-watch:
	npm test

test-coverage:
	npm run test:coverage

precommit-install:
	npm run prepare

precommit:
	npx lint-staged

secrets-scan:
	gitleaks detect --source=. --no-banner --redact
