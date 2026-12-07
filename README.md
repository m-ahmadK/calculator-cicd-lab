# Calculator API CI/CD Lab

[![CI](https://github.com/m-ahmadK/calculator-cicd-lab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/m-ahmadK/calculator-cicd-lab/actions/workflows/ci.yml)

A small Node.js HTTP service with no third-party application dependencies. It accepts safe integers and returns JSON.

| Request | Example response |
| --- | --- |
| `GET /add?a=2&b=3` | `{"result":5}` |
| `GET /subtract?a=5&b=8` | `{"result":-3}` |
| `GET /multiply?a=2&b=3` | `{"result":6}` |
| `GET /divide?a=7&b=2` | `{"result":3.5}` |
| `GET /health` | Readiness, active environment, and whether its configuration is present |

Use Node.js 24.21.0 and npm. Run `npm ci`, `npm run lint`, `npm run coverage`, then `npm start`. Open [a sample request](http://localhost:8080/add?a=2&b=3).

To run in Docker:

```sh
docker build -t calculator-ci-lab:local .
docker run --rm --name calculator -p 127.0.0.1:8080:8080 --env-file .env.example calculator-ci-lab:local
```

Use a gitignored `.env` for local configuration. Run `node --env-file=.env src/server.mjs` locally or pass `--env-file .env` to Docker. The health endpoint reports only whether `APP_SECRET` is configured.

Use `npm run load -- http://127.0.0.1:8080 baseline load-results/baseline.json` to measure the running lab server. Scenario names are `baseline`, `stress`, `spike`, `soak`, and `ci`.

See [PIPELINE.md](PIPELINE.md) for the workflow and [LAB_REPORT.md](LAB_REPORT.md) for the lab record.

Missing, empty or invalid operands return HTTP 400.
