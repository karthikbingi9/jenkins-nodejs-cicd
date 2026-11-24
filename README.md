# Jenkins Node.js CI/CD Lab

A beginner-friendly Express application with a dashboard, REST API, Jest tests, Jenkins pipeline and local systemd deployment on Ubuntu. No database, Docker or Kubernetes is required.

## Architecture

```mermaid
flowchart LR
  A[GitHub commit] --> B[Checkout] --> C[npm ci] --> D[Jest tests] --> E[Build] --> F[systemd deploy] --> G[Health check]
```

## Structure

```text
jenkins-nodejs-cicd/
├── public/ (index.html, style.css, script.js)
├── tests/server.test.js
├── scripts/ (build.sh, deploy.sh, health-check.sh)
├── deployment/nodejs-cicd.service
├── server.js
├── package.json
├── package-lock.json
├── Jenkinsfile
├── .gitignore
└── README.md
```

## 1. Prerequisites

Use Ubuntu with Git, Bash, curl, systemd, Node.js 22 or 24 LTS and npm. Install Node.js system-wide using a supported installation method for your Ubuntu release. Use a supported Jenkins LTS version and its required Java runtime; see https://www.jenkins.io/doc/book/installing/linux/ for installation instructions. Use a Linux Jenkins agent on the same Ubuntu machine as the deployment, running as the jenkins user. Do not run Jenkins as root.

```bash
sudo apt update
sudo apt install git curl
node -v
npm -v
command -v node
command -v systemctl
sudo ss -ltnp | grep ':3000 ' || true
```

If port 3000 is occupied, stop only your own conflicting application or change the service PORT and pipeline HEALTH_URL consistently. Do not modify existing Nginx or Apache configuration. The service expects /usr/bin/node and the deployment expects /usr/bin/systemctl; adjust paths consistently if necessary.

## 2. Run locally

```bash
git clone https://github.com/karthikbingi9/jenkins-nodejs-cicd.git
cd jenkins-nodejs-cicd
npm ci
npm test
npm run build
npm start
```

Open http://127.0.0.1:3000 on your Ubuntu machine. Stop the manual server with Ctrl+C before Jenkins deploys.

```bash
curl -fsS http://127.0.0.1:3000/health
curl -fsS http://127.0.0.1:3000/api/info
curl -fsS http://127.0.0.1:3000/api/time
curl -fsS -X POST http://127.0.0.1:3000/api/calculate \
  -H 'Content-Type: application/json' \
  -d '{"a":12,"b":4,"operation":"multiply"}'
```

The calculation returns {"result":48}.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | / | Dashboard |
| GET | /health | Status and version |
| GET | /api/info | Name, version, message and uptime |
| GET | /api/time | UTC server time |
| POST | /api/calculate | Add, subtract, multiply or divide |

Configuration variables: PORT (3000), HOST (127.0.0.1), APP_VERSION (package version or deployed commit), APP_MESSAGE (dashboard message). The default loopback bind avoids exposing the app publicly.

## 3. One-time deployment setup

Run these commands as your administrator from the repository directory. The Jenkins agent must run as jenkins.

```bash
id jenkins
sudo -u jenkins -H node -v
sudo -u jenkins -H npm -v
id jenkins-nodeapp >/dev/null 2>&1 || \
  sudo useradd --system --user-group --no-create-home \
    --shell /usr/sbin/nologin jenkins-nodeapp
sudo install -d -o jenkins -g jenkins -m 0755 /opt/jenkins-nodejs-cicd
sudo install -d -o jenkins -g jenkins -m 0755 /opt/jenkins-nodejs-cicd/releases
sudo install -m 0644 deployment/nodejs-cicd.service \
  /etc/systemd/system/jenkins-nodejs-cicd.service
sudo systemctl daemon-reload
sudo systemctl enable jenkins-nodejs-cicd.service
sudo visudo -f /etc/sudoers.d/jenkins-nodejs-cicd
```

Add this exact line in visudo:

```sudoers
jenkins ALL=(root) NOPASSWD: /usr/bin/systemctl restart jenkins-nodejs-cicd.service
```

Then verify:

```bash
sudo visudo -c
sudo -l -U jenkins
```

Never grant unlimited sudo. The service runs as a dedicated non-root account. Jenkins writes only the project's deployment directory, and the unit is installed by an administrator. Only trusted users should be permitted to edit this job or push code to the deployment branch.

## 4. Jenkins configuration

1. Open Jenkins (usually http://localhost:8080; use your actual port if Apache occupies 8080).
2. In Manage Jenkins → Plugins, install or verify Pipeline, Pipeline: Declarative, Git, GitHub and Timestamper.
3. Configure the Linux agent on the deployment machine; for this lab ensure it is the only eligible agent or replace agent any with its label. Verify node, npm, git and curl are on its PATH.
4. Select New Item → Pipeline. Name the job jenkins-nodejs-cicd.
5. Choose Pipeline script from SCM → Git.
6. Enter https://github.com/karthikbingi9/jenkins-nodejs-cicd.git.
7. For this public repository no Git credential is required. For a private repository use a read-only credential stored in Jenkins Credentials.
8. Set Branch Specifier to */main and Script Path to Jenkinsfile.
9. Save and click Build Now. Open Console Output.

## 5. What each pipeline stage does

| Stage | Purpose |
|---|---|
| Checkout | Fetch the Git commit and print its SHA |
| Install Dependencies | Install locked dependencies using npm ci |
| Run Tests | Execute 12 Jest/Supertest cases; failure stops deployment |
| Build | Check JavaScript syntax and copy deployable files into dist/; archive them |
| Deploy Locally | Install production dependencies in a new release directory, atomically update the current symlink and restart systemd |
| Health Check | Retry the HTTP health endpoint and verify the exact deployed commit |
| Post actions | Print clear success or failure messages |

scripts/build.sh creates a fresh artifact. scripts/deploy.sh installs a versioned release, switches the current symlink and attempts to restore the previous release if the restart command fails. scripts/health-check.sh checks both status and commit SHA. A later failed health check fails the build; investigate and manually roll back if needed.

## 6. Verify and manage the deployment

```bash
sudo systemctl status jenkins-nodejs-cicd.service --no-pager
curl -fsS http://127.0.0.1:3000/health
readlink -f /opt/jenkins-nodejs-cicd/current
sudo journalctl -u jenkins-nodejs-cicd.service -n 50 --no-pager
```

Open the dashboard; Version should show the deployed Git SHA. systemd manages the process independently of Jenkins and restarts it on boot.

## 7. Automatic builds with GitHub

The Jenkinsfile contains the GitHub push trigger. Run the first build manually to register it. GitHub must be able to reach your Jenkins webhook over HTTPS; private LAN addresses and localhost are not reachable from GitHub.

1. Configure the GitHub plugin and webhook secret where supported.
2. In the GitHub repository, open Settings → Webhooks → Add webhook.
3. Set the payload URL to your reachable Jenkins HTTPS base URL followed by /github-webhook/.
4. Set content type to application/json, select push events, and match the configured secret.
5. Save and inspect Recent Deliveries and Jenkins build history.

Do not expose an unsecured Jenkins controller to the internet. If Jenkins is local-only, manual builds or SCM polling (H/5 * * * * under Poll SCM) are suitable alternatives.

## 8. Commit a change

```bash
git status
# Edit public/index.html in your editor, keeping its tested heading intact.
git add public/index.html
git commit -m "Update dashboard"
git push origin main
```

Use SSH or a Git credential manager for authentication. Never commit credentials.

## 9. Practice exercises

Use a dedicated lab job. Restore intentionally broken code after each experiment.

| Exercise | Action | Expected result |
|---|---|---|
| Successful build | Click Build Now | Six stages pass |
| Failing test | Change the expected add result in tests/server.test.js from 16 to 17, commit and push | Tests fail, deploy skipped |
| Recovery | Restore 16, commit and push | Build succeeds |
| Automatic trigger | Edit dashboard text, commit and push | Webhook or polling starts build |
| Environment variables | With port 3000 free, run APP_MESSAGE="Hello Jenkins" npm start | Dashboard shows new message |
| Build failure | Add invalid JS syntax to public/script.js, commit and push | Build fails, deploy skipped |
| Deployment failure | In a separate lab job, temporarily make scripts/deploy.sh exit 1 before any changes | Deploy fails, health skipped |
| Health failure | Set HEALTH_URL to http://127.0.0.1:3001/health if port 3001 is unused | Health check fails |
| Rollback | Follow section 10 | Previous healthy commit serves traffic |
| Verification | Use curl, systemctl and journalctl | Confirm runtime status and version |

For deployment environment variables, run sudo systemctl edit jenkins-nodejs-cicd.service and add:

```ini
[Service]
Environment="APP_MESSAGE=Hello from systemd"
```

Restart the service. To undo, remove your added line and restart after daemon-reload.

## 10. Manual rollback

Ensure no deployment build is running. List releases and identify a previously healthy directory. Run these commands as the administrator; the interactive prompt avoids guessing a release path.

```bash
root=/opt/jenkins-nodejs-cicd
ls -ld "$root"/releases/*
read -r -p "Enter the full previous release directory: " previous
previous="$(realpath -e "$previous")"
if [[ "$previous" == "$root"/releases/* && -f "$previous/release.env" && -f "$previous/server.js" ]]; then
  tmp="$(sudo -u jenkins mktemp -d "$root/.rollback.XXXXXX")"
  sudo -u jenkins ln -s "$previous" "$tmp/current"
  sudo -u jenkins mv -Tf "$tmp/current" "$root/current"
  sudo -u jenkins rmdir "$tmp"
  sudo systemctl restart jenkins-nodejs-cicd.service
  curl -fsS http://127.0.0.1:3000/health
else
  echo "Invalid release directory"
fi
```

Keep known-good older releases for recovery; remove unused releases only after checking the current symlink.

## 11. Troubleshooting

| Error | Check |
|---|---|
| node or npm not found | Verify PATH as the Jenkins agent user; install Node.js system-wide |
| npm ci fails | Check registry connectivity, Node version and lockfile; regenerate with npm install when intentionally changing dependencies |
| Tests fail | Read Jest expected/received output; run npm test locally |
| Permission denied | Check ownership under /opt/jenkins-nodejs-cicd and sudo -l -U jenkins |
| Port in use | Check sudo ss -ltnp; avoid conflicts with existing services |
| Service fails | Read sudo journalctl -u jenkins-nodejs-cicd.service -n 50 |
| Health fails | Compare curl response with git rev-parse HEAD |
| Webhook fails | Check reachable HTTPS URL, delivery log and Jenkins GitHub trigger |
| Jenkinsfile invalid | Verify Declarative Pipeline, GitHub and Timestamper plugins |

## 12. Portfolio evidence and dependency note

Document successful stages, a deliberately failed test and its fix, a health response containing the deployed commit, and systemd status. Hide credentials and private logs.

The npm v3 lockfile uses the existing registry-resolved dependency graph from ded3v/jenkins-nodejs-ci with matching top-level versions pinned and root metadata updated. No application source was copied. Verify it with npm ci and npm test before deployment. The Jenkins pipeline performs both checks.
