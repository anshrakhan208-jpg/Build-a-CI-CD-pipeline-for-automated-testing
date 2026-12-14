# SauceDemo CI/CD Test Pipeline

Automated browser tests for the [SauceDemo](https://www.saucedemo.com/) demo shop, run by GitHub Actions on every pull request to `main` and every push to `main`. The HTML test report is published to GitHub Pages **only** when a push to `main` passes.

| Item | Value |
|---|---|
| Application under test | https://www.saucedemo.com/ |
| Automation framework | Playwright Test (`@playwright/test` 1.66.0, TypeScript) |
| Browser | Chromium (headless) |
| CI service | GitHub Actions (`.github/workflows/ci.yml`) |
| Report website | GitHub Pages: `https://anshrakhan208-jpg.github.io/Build-a-CI-CD-pipeline-for-automated-testing/` |
| Repository | `https://github.com/anshrakhan208-jpg/Build-a-CI-CD-pipeline-for-automated-testing` |

## Project structure

```
.github/workflows/ci.yml   CI/CD pipeline (test job, then deploy job)
playwright.config.ts       Playwright settings (headless, reports, screenshots, traces)
tests/helpers.ts           Shared login, cart and price helpers
tests/auth.spec.ts         TC01, TC02, TC07, TC08
tests/cart.spec.ts         TC03, TC04, TC12, TC13
tests/checkout.spec.ts     TC05, TC06, TC14, TC15
tests/inventory.spec.ts    TC09, TC10, TC11
scripts/build-site.mjs     Builds the report website with the tested commit ID
docs/evidence/             Records for the pipeline proof
```

## Setup and run commands

Requirements: Node.js 20 or newer, and Git.

```bash
# 1. Install dependencies (creates package-lock.json with exact versions)
npm install

# 2. Install the Chromium browser used by Playwright
npx playwright install --with-deps chromium

# 3. Run the full suite headlessly (all 15 tests)
npx playwright test

# Run a single test by its ID
npx playwright test -g "TC06"

# Run with a visible browser
npx playwright test --headed

# Open the HTML report from the last run
npx playwright show-report
```

The local command that runs the full suite is **`npx playwright test`** (also available as `npm test`).

## Test design

- **Independent tests:** Playwright gives every test a new browser context, so cookies and `localStorage` (where SauceDemo stores the cart) start empty. No test depends on another, and any test can run on its own with `-g "TCxx"`.
- **No fixed sleeps:** every wait is on an observable condition. Examples are `expect(locator).toBeVisible()`, `toHaveURL()`, `toHaveText()` and `toHaveCount()`, which retry until the condition is true or the timeout is reached.
- **Money in cents:** prices are converted to integer cents before arithmetic (TC10, TC14), to avoid floating-point errors.
- **Failure evidence:** for a failed test Playwright keeps a screenshot, a trace (`trace.zip`), a video and an error-context file. These are attached to the HTML report and uploaded as a CI artifact.
- **No retries:** `retries: 0`, so one failed assertion fails the job.

## Test plan (15 cases)

Demo accounts: `standard_user` / `secret_sauce`, `locked_out_user` / `secret_sauce`.
Unless stated otherwise, the starting state is a fresh browser session with an empty cart.

| ID | Title | Starting state | Inputs | Steps | Expected result (asserted) |
|---|---|---|---|---|---|
| TC01 | Valid login | Login page, logged out | `standard_user` / `secret_sauce` | 1. Open `/` 2. Enter username and password 3. Click Login | URL is `/inventory.html`, title "Products" is shown, the inventory list is visible with 6 products |
| TC02 | Invalid password | Login page, logged out | `standard_user` / `wrong_password` | 1. Open `/` 2. Enter username and wrong password 3. Click Login | Error "Username and password do not match any user in this service" is shown; URL is not the inventory; Login button still visible |
| TC03 | Add product to cart | Logged in as `standard_user`, inventory page | Product "Sauce Labs Backpack" | 1. Click Add to cart on the Backpack 2. Open the cart | Cart contains exactly one row, the Backpack, with quantity `1` |
| TC04 | Remove product from cart | Logged in, inventory page | Product "Sauce Labs Bike Light" | 1. Add the Bike Light 2. Open cart 3. Click Remove | The Bike Light row is gone, the cart has 0 items, no cart badge |
| TC05 | Checkout validation | Logged in, Backpack in cart | First name "Asha", last name "Khan", postal code empty | 1. Add Backpack 2. Open cart 3. Checkout 4. Fill first and last name only 5. Continue | Error "Error: Postal Code is required" is shown; URL stays `/checkout-step-one.html`; overview is not shown |
| TC06 | Complete checkout | Logged in, Backpack in cart | Asha / Khan / 54000 | 1. Add Backpack 2. Cart 3. Checkout 4. Fill all fields 5. Continue 6. Finish | URL is `/checkout-complete.html` and "Thank you for your order!" is shown; cart badge is gone |
| TC07 | Locked-out user | Login page, logged out | `locked_out_user` / `secret_sauce` | 1. Open `/` 2. Enter locked user credentials 3. Click Login | Error contains "this user has been locked out"; username, password and Login button remain visible |
| TC08 | Logout | Logged in as `standard_user` | none | 1. Log in 2. Open the burger menu 3. Click Logout | Login form (username field and Login button) is visible again; URL is not the inventory |
| TC09 | Product detail | Logged in, inventory page | Product "Sauce Labs Fleece Jacket" | 1. Read the product's name and price in the list 2. Click the product name | Detail page (`/inventory-item.html?id=…`) shows the same name and the same price |
| TC10 | Sort by price low to high | Logged in, inventory page | Sort option "Price (low to high)" | 1. Choose the sort option 2. Read all 6 prices | The 6 prices are in ascending numeric order |
| TC11 | Sort by name Z to A | Logged in, inventory page | Sort option "Name (Z to A)" | 1. Choose the sort option 2. Read all 6 names | The 6 names are in descending alphabetical order |
| TC12 | Two products in cart | Logged in, inventory page | "Sauce Labs Backpack", "Sauce Labs Bolt T-Shirt" | 1. Add both products 2. Check the badge 3. Open the cart | Badge shows `2`; cart has 2 rows containing both names |
| TC13 | Continue shopping | Logged in, inventory page | Product "Sauce Labs Onesie" | 1. Add Onesie 2. Open cart 3. Click Continue Shopping | Inventory page reopens; badge shows `1`; the Onesie shows a Remove button; reopening the cart still lists the Onesie |
| TC14 | Overview totals | Logged in, inventory page | "Sauce Labs Bike Light", "Sauce Labs Fleece Jacket"; Asha / Khan / 54000 | 1. Note both prices and add both 2. Cart 3. Checkout 4. Fill details 5. Continue to overview | Overview prices match the inventory prices; Item total = sum of the two prices; Total = Item total + Tax |
| TC15 | Cancel checkout | Logged in, Bolt T-Shirt in cart | Product "Sauce Labs Bolt T-Shirt" | 1. Add the T-Shirt 2. Cart 3. Checkout 4. Click Cancel on the information page | URL is `/cart.html`; the T-Shirt is still in the cart; badge shows `1` |

TC01 → TC03 → TC06 together cover a complete user journey (login, add to cart, checkout, confirmation). TC02, TC05 and TC07 are negative cases.

## CI/CD pipeline

File: `.github/workflows/ci.yml`

**Triggers:** every pull request targeting `main`, every push to `main`, and a manual run (`workflow_dispatch`).

**Job 1: `test`** (clean `ubuntu-latest` runner)
1. Check out the code.
2. Set up Node.js 20.
3. Install dependencies (`npm ci` with the committed lock file).
4. Install Chromium and its system libraries (`npx playwright install --with-deps chromium`).
5. Run the full suite headlessly (`npx playwright test`). A failed assertion makes Playwright exit with a non-zero code, which fails the job.
6. Upload the HTML report and the JSON/JUnit results as an artifact **for both passing and failing runs** (`if: !cancelled()`).
7. On failure, also upload `test-results/` with the screenshot, trace and video of each failed test.
8. Only on a successful push to `main`: build the report website (`scripts/build-site.mjs`) and upload it as the Pages artifact.

**Job 2: `deploy`**
- `needs: test`. It runs only if the test job succeeded, so a failed test job marks it as **skipped**.
- `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`, so pull requests never deploy.
- Publishes the site with `actions/deploy-pages`.

**Report website:** the landing page shows the full tested commit SHA, links to the commit and to the workflow run, a pass/fail table, and a link to the full Playwright HTML report (`/report/`). `build-info.json` contains the same data in machine-readable form.

### One-time GitHub setup

1. Create a public repository on GitHub, for example `saucedemo-ci`.
2. Push this project to it (see the commands below).
3. In the repository, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
4. Optional: in **Settings → Branches**, add a branch protection rule for `main` that requires the "Run Playwright tests" check before merging.

```bash
npm install                      # creates package-lock.json, which must be committed
git init
git add .
git commit -m "Add SauceDemo Playwright suite and CI/CD pipeline"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

## Proving the pipeline enforces the rule

Follow these steps in order and fill in the links in the evidence table.

**Step 1: Passing baseline.** After the first push to `main`, wait for both jobs to pass. Open the Pages URL and note the commit ID shown on the page (`git rev-parse HEAD` shows the same ID).

**Step 2: Pull-request run.**
```bash
git checkout -b pr-demo
# make a small change, for example add a line to README.md
git commit -am "Docs: small README change for the PR demo"
git push -u origin pr-demo
```
Open a pull request into `main`. The `test` job runs and the `deploy` job is skipped. Copy the run link.

**Step 3: Deliberately broken assertion on `main`.** In `tests/cart.spec.ts` (TC03), change:
```ts
await expect(item.locator('.cart_quantity')).toHaveText('1');
```
to
```ts
await expect(item.locator('.cart_quantity')).toHaveText('2');
```
```bash
git checkout main
git commit -am "TEMP: deliberately wrong TC03 quantity assertion"
git push
```
Expected outcome: TC03 fails (the expected value is "2" but the cart shows "1"), the `test` job fails, `deploy` is **skipped**, and the Pages site still shows the **baseline** commit ID. Take screenshots of the failed assertion, the skipped deploy job and the site.

**Step 4: Restore.** Change `'2'` back to `'1'` and push it as a new commit:
```bash
git commit -am "Restore correct TC03 quantity assertion"
git push
```
Both jobs pass and the site now shows the new commit ID.

### Evidence

| Run | Commit ID | Run link | Result |
|---|---|---|---|
| Pull request | `9cf439564c16c89c87ad9cf6da73bb5c03b32e5f` | https://github.com/anshrakhan208-jpg/Build-a-CI-CD-pipeline-for-automated-testing/actions/runs/49255901767 | 15 passed, deploy skipped |
| Baseline (main) | `9cf439564c16c89c87ad9cf6da73bb5c03b32e5f` | https://github.com/anshrakhan208-jpg/Build-a-CI-CD-pipeline-for-automated-testing/actions/runs/49256534870 | 15 passed, deployed |
| Failed (main) | `e0bc3147bde70c5692928157f9f84cb14667d4f4` | https://github.com/anshrakhan208-jpg/Build-a-CI-CD-pipeline-for-automated-testing/actions/runs/49256781437 | TC03 failed (expected "2", received "1"), 14 passed, deploy skipped |
| Restored (main) | `c35447bc90efdd84284daedb8f08cba8e513316e` | https://github.com/anshrakhan208-jpg/Build-a-CI-CD-pipeline-for-automated-testing/actions/runs/49257345919 | 15 passed, deployed |

Report website: https://anshrakhan208-jpg.github.io/Build-a-CI-CD-pipeline-for-automated-testing/

The deployment history recorded after the failed run, before the restore, is in [`docs/evidence/deployments-after-failed-run.txt`](docs/evidence/deployments-after-failed-run.txt). The latest deployment at that point was the baseline commit.

### Why the previous report stayed online

The TC03 assertion was temporarily changed to expect a cart quantity of `2`, but SauceDemo correctly showed `1`, so Playwright reported a failed assertion and the `test` job exited with an error. The `deploy` job has `needs: test`, so GitHub Actions skipped it and nothing new was uploaded to GitHub Pages. The site therefore kept serving the last successful deployment, which showed the baseline commit ID, until the corrected assertion passed and was deployed.
