# Pipeline

```mermaid
flowchart TD
  A["Feature branch and pull request"] --> B["CI: lint and coverage on Node 22 and 24"]
  B --> C["Build container and smoke-test /health"]
  B --> D["Load test and upload results"]
  C --> E["Required CI check"]
  D --> E
  E --> F["Merge to main and rerun CI"]
  F --> G["Publish latest and commit SHA images to GHCR"]
  G --> H["Staging environment secret and health check"]
  H --> I["Production reviewer approval"]
  I --> J["Production environment secret and health check"]
  K["Manual rollback using previous image SHA"] --> H
```

CI jobs run on fresh runners. Matrix jobs upload their coverage reports. The stable **Required CI** job succeeds only when the matrix, container smoke test and performance gate pass. Protect main with this check and require PRs after the initial push.

Publish accepts a successful CI run for a push to main in this repository, checks out the tested SHA and uses the job-scoped GitHub token for GHCR. Configure repository secret `APP_SECRET` and variable `APP_ENV`. Create `staging` and `production` environments with distinct demo secrets named `APP_SECRET`, set their `DEPLOY_ENV` variables to the corresponding environment names, and set a required reviewer on production. For a solo lab the reviewer can approve their own run if self-review prevention is disabled.

Deploy jobs pull the full SHA tag and set the selected environment's configuration before checking `/health`. The runner-local containers simulate deployment. To rehearse rollback, run **Deploy image** manually on main, enter the preceding known-good SHA, verify staging, approve production and verify the same SHA in its logs.
