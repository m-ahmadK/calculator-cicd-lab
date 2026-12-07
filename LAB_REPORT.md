# CI/CD Lab Report

[GitHub submission repository](https://github.com/m-ahmadK/calculator-cicd-lab)

The Calculator API accepts safe integers and returns JSON. GitHub Actions checks changes before merging. Successful main commits can be published as Docker images and promoted through staging and production.

## Lab 1 — Git workflow and pull requests

Direct commits bypass review and can put broken code on the branch the team releases. A feature branch makes a change easy to review and gives CI a chance to run before the change reaches main.

| Merge option | Effect on history | Use |
| --- | --- | --- |
| Merge commit | Retains branch commits and adds a commit with two parents | Preserve how a group of related commits came together |
| Squash and merge | Combines the PR changes into one new commit | Keep exploratory commits out of main |
| Rebase and merge | Replays the PR commits individually as new commits on main | Keep meaningful individual commits in linear history |

The conflict exercise changes the health endpoint description on the same README line from two branches. The resolution combines readiness, environment name and configuration status into one description.

Branch protection required a PR on main and applied to administrators. PR [#1](https://github.com/m-ahmadK/calculator-cicd-lab/pull/1) used a merge commit, [#3](https://github.com/m-ahmadK/calculator-cicd-lab/pull/3) used rebase, and [#2](https://github.com/m-ahmadK/calculator-cicd-lab/pull/2) used squash after a local conflict resolution. Git marked the two proposed descriptions in README.md. The conflict markers were replaced with a single line describing readiness, environment and configuration status. The three remote feature branches were deleted. Figures 1 and 2 show the merges and the conflict.

```text
* 816cafa Describe health configuration flag (#2)
* a5b5f06 Document invalid input behavior
*   167ebd4 Merge pull request #1 from m-ahmadK/feature/clarify-health
|\  
| * 350bb84 Clarify health endpoint readiness
|/  
* c4fc335 Add starter calculator API
```

![Figure 1: Three merged GitHub pull requests](docs/screenshots/merged-prs.jpg)

![Figure 2: GitHub blocked PR #2 on a README conflict](docs/screenshots/merge-conflict.jpg)

## Lab 2 — Continuous integration

CI runs on pushes to main and pull requests targeting main. Without the pull request trigger, normal PR updates would lose their pre-merge CI checks. A job is a unit scheduled on a runner. A step runs a command or action inside that job, sharing its workspace.

The check step verifies JavaScript syntax and basic whitespace conventions. Tests cover arithmetic and every endpoint, plus invalid operands, overflow, unsupported methods and division by zero. **Required CI** is the stable gate that collects the verification jobs.

Figures 3–5 show the [successful run](https://github.com/m-ahmadK/calculator-cicd-lab/actions/runs/47796328230), [deliberate failure](https://github.com/m-ahmadK/calculator-cicd-lab/actions/runs/47796658780) and [recovery](https://github.com/m-ahmadK/calculator-cicd-lab/actions/runs/47796780884). The mutation changed addition to subtraction. For `add(0, -4)`, CI reported actual 4 and expected −4. The Node 22 and 24 jobs failed, the dependent jobs were skipped, and GitHub reported PR #4 as BLOCKED. Restoring the plus operator fixed it. An earlier run also exposed a Docker startup race with a connection reset. Retrying transient connection errors made the smoke check wait for readiness.

![Figure 3: Successful uncached CI run](docs/screenshots/ci-green.jpg)

![Figure 4: CI failure after deliberately changing addition to subtraction](docs/screenshots/ci-red.jpg)

![Figure 5: Successful CI after restoring addition](docs/screenshots/ci-fix.jpg)

## Lab 3 — Coverage, matrix, cache and mutation

The API coverage gate requires 85% of lines. Node.js 22 and 24 are tested independently to detect runtime compatibility problems. The npm cache restores package downloads for future runs. A coverage artifact is a saved result that can be inspected or downloaded after the run. This dependency-free project may show little caching benefit. A fair comparison records equivalent runs and checks that the warm cache actually hit.

Coverage measures execution. Even 100% coverage leaves open whether assertions would detect incorrect results. The mutation exercise changes addition to subtraction and checks whether the tests reject the altered implementation.

The API recorded 95.45% line coverage, 96.43% branch coverage and 100% function coverage in the first local run. The uncached GitHub run took 67 seconds. A [warm rerun](https://github.com/m-ahmadK/calculator-cicd-lab/actions/runs/47796780884/attempts/2) took 63 seconds from start to completion and both test jobs logged a cache hit. The 4-second difference includes runner and scheduling variation. Coverage and load artifacts were downloaded from run 47796328230 and saved under `docs/results/github`. Figure 6 shows the jobs that depend on the test matrix.

![Figure 6: Test matrix, dependent jobs and stable required status check](docs/screenshots/ci-graph.jpg)

## Lab 4 — Docker and the container registry

An image is the packaged filesystem and startup configuration. A container is a running instance of that image. The Dockerfile installs dependencies before copying source so that a source edit can reuse the install layer. Running as the `node` user limits privileges inside the container.

The commit SHA tag identifies the source revision used in a build. The `latest` tag moves as new revisions are published. GitHub issues the job-scoped `GITHUB_TOKEN` automatically. The publishing job uses package write access and the deployment job uses package read access.

The original local image started successfully. `docker ps` showed port 18080 mapped to 8080, `docker images` showed the local tag, `docker logs` showed startup, and `docker exec id` reported UID 1000. The browser health check returned status `ok`, environment `local` and configured `true`. Rebuilding with a changed source file reused the package-copy and npm-install layers. Figures 7 and 8 show the inspection output and health response.

![Figure 7: Browser view of captured Docker command output](docs/screenshots/docker-inspection.jpg)

![Figure 8: Health response from the local Docker container](docs/screenshots/docker-health.jpg)

GHCR published both latest and full commit SHA tags. The first image, 780096432d361a0dae5e942a232b652f6587faea, was pulled and run locally. The local registry-image health check returned status ok, environment registry-test and configured true. [Registry package](https://github.com/users/m-ahmadK/packages/container/package/calculator-cicd-lab).

## Lab 5 — Load testing

The Node load script alternates between addition and multiplication and checks both status and returned values. A baseline measures ordinary traffic. A stress test gradually increases concurrency to find the capacity boundary. A spike test suddenly increases traffic and then checks recovery. A soak test sustains moderate load long enough to reveal gradual degradation.

The performance gate requires p95 below 500 ms and errors below 1%. A p95 of 30 ms means roughly 95% of the observed requests completed at or below 30 ms. A mean can hide slow responses. Heavy tests on shared or production systems can exhaust resources and interrupt real users.

The start of saturation was visible as throughput leveled off and p95 continued to rise. The first measured stage to fail the 500 ms latency goal was 768 users, with p95 1,409.21 ms. The measured error rate remained zero. During the spike, p95 rose to 174.99 ms and returned to 8.57 ms after the load dropped. The three-minute soak averaged 9.57 ms, with 16.32 ms p95 and zero observed errors. The 30-second GitHub run recorded 0.45 ms p95 and zero errors. The CI run started Node directly on its runner, so its throughput is a separate measurement from Docker Desktop.

| Scenario | Users | Seconds | Mean ms | p95 ms | Requests/s | Error rate |
| --- | --- | --- | --- | --- | --- | --- |
| baseline | 8 | 30 | 4.90 | 8.70 | 1616.4 | 0.00% |
| stress | 16 | 10 | 10.83 | 19.12 | 1454.9 | 0.00% |
| stress | 32 | 10 | 19.81 | 31.38 | 1614.3 | 0.00% |
| stress | 64 | 10 | 39.06 | 57.88 | 1635.6 | 0.00% |
| stress | 128 | 10 | 73.22 | 107.13 | 1742.1 | 0.00% |
| stress | 256 | 10 | 157.30 | 212.87 | 1623.3 | 0.00% |
| stress | 512 | 10 | 272.23 | 365.30 | 1865.2 | 0.00% |
| stress-extended | 768 | 10 | 642.36 | 1409.21 | 1160.5 | 0.00% |
| stress-extended | 1024 | 10 | 715.65 | 1040.61 | 1404.6 | 0.00% |
| spike | 8 | 10 | 7.68 | 14.64 | 1033.7 | 0.00% |
| spike | 256 | 10 | 143.18 | 174.99 | 1759.3 | 0.00% |
| spike | 8 | 10 | 4.82 | 8.57 | 1660.3 | 0.00% |
| soak | 16 | 180 | 9.57 | 16.32 | 1669.4 | 0.00% |

The original API reparsed identical URLs on repeated arithmetic calls. An experiment tested a bounded 32-entry cache for successful calculations. This first paired comparison controlled the scenario and concurrency, using the same machine and base image.

| 8 users, 30 seconds | Mean ms | p95 ms | Requests/s | Error rate |
| --- | --- | --- | --- | --- |
| Original | 7.91 | 14.80 | 1008.8 | 0.00% |
| Bounded cache | 10.41 | 22.50 | 765.1 | 0.00% |

The cache performed worse in the first pair. Four additional 15-second trials alternated the test order. Original runs averaged 1,226 requests/s and cache runs averaged 1,162 requests/s. The result varied by trial, so the release kept the original implementation. The measured experiment does not establish a performance gain. Figure 9 shows the initial local scenario measurements.

![Figure 9: Measured baseline, stress, spike and soak results from Docker](docs/screenshots/docker-load.jpg)

## Lab 6 — Secrets, environments and deployment

Repository variables hold non-sensitive configuration. Repository secrets provide encrypted values to eligible workflows. Environment secrets supply scoped values to jobs that enter the named environment, after protection rules pass. The lab uses a repository demo secret and distinct environment demo secrets under the same name. Health checks return a boolean configuration flag.

GitHub masks recognized secret values in logs. Transformations and encodings can escape masking, so the workflow verifies presence without emitting the value. A fork PR normally receives no repository or environment secrets and gets a restricted token to limit what untrusted contributor code can access.

Continuous delivery keeps a verified release ready for approval. Continuous deployment automatically releases every verified change to production. This pipeline demonstrates continuous delivery because production has a reviewer gate. Its deployment jobs start and verify containers on GitHub runners to simulate the stages.

If a real credential is committed, revoke or rotate it immediately, investigate usage, update dependent systems, and coordinate any history rewrite with collaborators. Treat copies and forks as potentially exposed.

The repository secret and variable and both environment-scoped demo secrets were configured. Branch history and application/workflow files were checked for common GitHub token, AWS access key and private-key patterns. The check found no matching paths, and Git ignored local .env paths. The fork-specific job is configured to verify absence of the secret. A live fork run requires a second GitHub namespace with permission to fork the repository.

The first publish run pushed the image successfully, but staging received an empty secret. Binding both environment jobs in the deployment workflow fixed secret resolution. The [subtraction release](https://github.com/m-ahmadK/calculator-cicd-lab/actions/runs/47800094211) published the image and passed staging. The reviewer approved production and the production health check passed.

## Lab 7 — End-to-end pipeline and rollback

The pipeline diagram is in [PIPELINE.md](PIPELINE.md). The reusable deployment workflow is the extra improvement. It keeps staging and production checks identical while each stage uses its own environment.

| AI review suggestion | Accepted | Reason |
| --- | --- | --- |
| Limit the publisher to a successful push run from this repository and check out its specific SHA | Yes | Prevents privileged publishing of a PR run or an unrelated revision |
| Restrict token permissions per job and disable checkout credential persistence | Yes | Each action receives only the access the job requires |
| Share deployment steps using a reusable workflow | Yes | Keeps the environment health check consistent |
| Print a secret value to demonstrate masking | No | A presence check verifies wiring without disclosing the input |
| Treat a warm dependency cache as a guaranteed speedup | No | A dependency-free application has very little download work |

Rollback selects a previously published full SHA in **Deploy image**, verifies staging, waits for production approval, then verifies production. The workflow does not rebuild or change `latest` during the rollback.

The final feature, [subtraction](https://github.com/m-ahmadK/calculator-cicd-lab/pull/6), adds an endpoint with tests for negative results and integer overflow. Local lint passed. All 15 tests passed, and API line coverage was 95.56%.

The SHA-based rollback workflow is present. The live rollback drill and its elapsed time were skipped at the lab cutoff.

### Reflection draft for personal review

AI was most useful for giving the lab a structure I could verify one piece at a time. Keeping the app small meant that I could understand the pipeline without first learning a large framework. It helped identify cases that a simple arithmetic demo might overlook, such as missing operands, special characters, unsafe integers and division by zero. It also helped turn those cases into assertions that check the HTTP status and response body.

The part I had to think about most was what a passing check actually establishes. A green test run establishes that those assertions passed on that revision. A coverage number tells me which parts of the source ran. To assess whether assertions can catch a logical mistake, I need an experiment such as changing addition into subtraction and observing the failure. Performance numbers need similar care. I can report the latency and error rate observed in the experiment, while recognizing that the same application may behave differently on another machine or with different request data.

AI can make configuration look finished before the surrounding service has been configured. A workflow can name a protected environment and still require me to configure its secrets and required reviewer in GitHub. Recommendations can also assume that a cache produces noticeable savings, even when the project downloads no third-party dependencies. Measured results tell me whether that assumption holds.

Before releasing anything, I would read the triggers, token permissions, image reference, secret handling and production approvals line by line. I would check which revision passed CI, which revision entered the registry and which revision the health check actually verified. I would also practise selecting the last known-good SHA before I needed a rollback under pressure. These checks connect the YAML to the real behaviour it controls.


## Release screenshots


![Figure 10: Commit-tagged calculator image in GitHub Container Registry](docs/screenshots/image-package.jpg)

![Figure 11: GitHub waiting for the production reviewer](docs/screenshots/production-approval.jpg)

## Viva walkthrough

1. Start with the application. The browser sends a GET request such as `/add?a=5&b=8`. Node reads the URL, checks that both inputs are safe integers, and sends a JSON result or a meaningful HTTP error. An ES module is roughly the role of a Java class file containing exported functions.
2. Explain the feature branch. A branch points to a separate line of commits. A pull request proposes bringing those changes to main and exposes the diff and checks. When two branches edit the same line, combine the intended changes, commit the resolution and update the PR.
3. Walk through CI. Checkout gets the revision, setup-node selects a runtime, npm ci uses the lockfile, lint checks the source, and node:test runs assertions. Think of npm here as the build tooling around a Java project, and node:test as the role JUnit plays.
4. Explain parallel jobs. The matrix runs Node 22 and 24. The container and load jobs wait for both test jobs. The stable required check blocks merging if any of those verification jobs fails.
5. Describe the image. Docker follows a recipe and produces an image. Running the image creates a container. The host port maps to the container's port, and the application runs as a non-root user. A successful health response is the smoke test.
6. Describe the load test. Eight concurrent workers repeatedly call two endpoints. The load script measures latency, throughput and errors. The p95 matters because it reveals slower responses that the mean can conceal. A performance gate fails the workflow when a budget is exceeded.
7. Follow the release. A verified merge publishes the image under its commit SHA and latest. Staging pulls the SHA first and checks health using environment configuration. Production waits for a reviewer, then runs the same check. That approval is why the pipeline demonstrates continuous delivery.
8. Describe rollback. Select the preceding known-good full SHA, run the same deployment workflow, approve production and verify the image and health check in its log.
