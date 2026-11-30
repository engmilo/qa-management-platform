# Automation & Tools Module Guide

The **Automation & Tools** section in the sidebar provides four specialized testing modules for different aspects of SaaS application quality assurance. Each module addresses a distinct testing pillar.

---

## Overview

| Module | Icon | Primary Use Case | Best For |
|--------|------|------------------|----------|
| **Functional Testing** | ⚡ | Verify business logic & user flows | Regression testing, CI/CD pipelines |
| **Performance Testing** | 📊 | Load, stress, scalability analysis | Capacity planning, bottleneck detection |
| **API Testing** | 🔗 | Contract & functional API validation | Backend services, microservices |
| **Visual Testing** | 👁️ | Layout regression & rendering bugs | UI consistency, cross-browser testing |

---

## 1. Functional Testing

### Purpose
Validate that your application's features work correctly from the user's perspective. This is your **regression testing** workhorse.

### Key Features
- **Test Suite Management** — Organize tests by feature area (Auth, Shopping, Checkout, etc.)
- **Pass/Fail Tracking** — Visual status badges with execution time
- **Filtering** — Filter by suite, status (Passed/Failed/Pending)
- **Run Integration** — Trigger selected tests from the UI

### When to Use
- ✅ Every release/deployment (smoke + regression)
- ✅ Pull request validation in CI/CD
- ✅ Manual QA sign-off before production

### Workflow
```
1. Browse test suites in the sidebar
2. Filter by suite/status to find relevant tests
3. Click "Run Selected" to execute via your test runner (Playwright/Cypress)
4. View results with pass/fail status and duration
```

### Demo Data
The page comes pre-loaded with sample tests:
- `FT-001` User Login Authentication (Auth) — Passed
- `FT-002` Add to Cart Persistence (Shopping) — Passed
- `FT-003` Payment Gateway Validation (Checkout) — Failed
- `FT-004` Password Reset Flow (Auth) — Passed
- `FT-005` Profile Image Upload (Settings) — Passed

---

## 2. Performance Testing

### Purpose
Simulate real-world load to answer: **"Can our system handle X concurrent users?"** and **"What breaks first under peak traffic?"**

### Key Features
- **Test Configuration** — Define VUs, duration, ramp-up, thresholds
- **Live Metrics Dashboard** — Real-time VUs, Throughput (RPS), Latency (p50/p95/p99), Error Rate
- **Interactive Charts** — Response time distribution & throughput over time
- **Test History** — Compare runs, track trends
- **k6 Integration** — Export/run via Grafana k6

### When to Use
- ✅ Before major releases (load test)
- ✅ Capacity planning for traffic spikes (Black Friday, launches)
- ✅ Finding performance regressions
- ✅ SLA verification

### Workflow
```
1. Click "New Test" → Configure:
   - Test Type: Load / Stress / Spike / Soak / Smoke
   - Virtual Users: e.g., 500
   - Duration: e.g., 300s (5 min)
   - Ramp-up: e.g., 60s
   - Base URL + Endpoints: /api/health, /api/users, /api/orders
2. Click "Run Test" → Watch live metrics
3. Review summary: Total requests, Pass rate, Avg/P95 latency, Error rate
4. Export report or compare with previous runs
```

### Demo Data
Pre-loaded with 3 tests:
- **Checkout Load Test** — 500 VUs, 5min, Completed (98.7% pass, 180ms p50)
- **Auth API Stress Test** — 1000 VUs, 10min, Completed (96.6% pass, 250ms p50)
- **Search Soak Test** — 200 VUs, 24hr, Running (live metrics)

### Metrics Explained
| Metric | Meaning | Healthy Target |
|--------|---------|----------------|
| **VUs** | Virtual Users simulating concurrent users | Match expected peak |
| **RPS** | Requests Per Second (throughput) | Higher = better |
| **p50 Latency** | Median response time | < 200ms |
| **p95 Latency** | 95th percentile (most users) | < 500ms |
| **p99 Latency** | Tail latency (worst 1%) | < 1000ms |
| **Error Rate** | Failed requests / total | < 1% |

---

## 3. API Testing

### Purpose
Validate your backend APIs — contracts, functionality, and performance — independently of the UI.

### Key Features
- **Postman Import** — Paste exported collection JSON, auto-generates test cases
- **OpenAPI/Swagger Support** — Import from spec files
- **Test Case Editor** — Define method, path, headers, query params, body, assertions
- **Variable Substitution** — Use `{{variable}}` in URLs, headers, body
- **Assertion Engine** — Status codes, response time, header values, JSON body paths
- **Collection Runner** — Execute all tests in order, view detailed results

### When to Use
- ✅ Contract testing (breaking changes detection)
- ✅ API regression testing
- ✅ Integration testing between services
- ✅ Performance baselines for endpoints

### Workflow
```
1. Click "Import Postman" → Paste collection JSON → Auto-creates test cases
   OR
   Click "New Collection" → Add test cases manually:
   - Method: GET/POST/PUT/DELETE/PATCH
   - Path: /api/users/{{userId}}
   - Assertions: Status=200, ResponseTime<500ms, Body.id exists
2. Configure Base URL, Auth (Bearer/API Key), Global Headers
3. Click "Run Collection" → Watch real-time results
4. Drill into each test: Request/Response, Assertions, Timing
5. View summary: Pass rate, failed assertions, avg response time
```

### Demo Data
- **User Service API** (8 tests) — Auth, CRUD operations
- **Payment Gateway** (12 tests) — Stripe integration
- **Product Catalog** (6 tests) — Search, filtering

Each test shows: Method badge, path, assertions, execution time, status code, pass/fail.

### Assertion Types
| Type | Example | Use Case |
|------|---------|----------|
| `status` | `equals 200` | HTTP status verification |
| `responseTime` | `lessThan 500` | Performance SLA |
| `header` | `Content-Type contains application/json` | Content negotiation |
| `body` | `$.data.id exists` | JSON response validation |

---

## 4. Visual Testing

### Purpose
Catch **layout regressions** and **rendering bugs** that functional tests miss — misaligned buttons, broken CSS, font changes, responsive issues.

### Key Features
- **Baseline Management** — Capture/reference screenshots per screen/viewport
- **Multi-Browser** — Chromium, Firefox, WebKit
- **Responsive Viewports** — Desktop (1280x720), Mobile (375x667), Tablet, Custom
- **Pixel Diff Engine** — Configurable threshold (default 1%)
- **Diff Visualization** — Side-by-side or overlay diff images
- **Approval Workflow** — Approve changes as new baseline or flag as regression

### When to Use
- ✅ Every UI deployment
- ✅ Design system changes
- ✅ Cross-browser compatibility
- ✅ Responsive design verification
- ✅ Component library updates

### Workflow
```
1. Create Visual Project:
   - Name: "E-commerce Frontend"
   - Browsers: [chromium, firefox]
   - Viewports: [1280x720, 375x667]
   - Threshold: 1% (0.01)
2. Add Baselines:
   - "Homepage" → https://shop.example.com/
   - "Product Detail" → https://shop.example.com/product/123 (selector: .product-container)
   - "Checkout" → https://shop.example.com/checkout (selector: #checkout-form)
   - "Mobile Home" → https://shop.example.com/ (375x667)
3. Click "Run Visual Test" → Captures screenshots, compares to baselines
4. Review Results:
   - ✅ Approved (diff < 1%)
   - ⚠️ Changes Detected (diff > 1%) — View diff image
   - ❌ Failed (capture error)
5. For Changes Detected: "Approve as New Baseline" or "Reject"
```

### Demo Data
- **E-commerce Frontend** project with 4 baselines
- **Admin Dashboard** project with 1 baseline
- **Release v2.4.0** run showing 2 approved, 2 changes detected
- **Nightly Check** run showing 100% approved
- Diff results with placeholder images showing diff percentages

### Playwright Integration
The module includes a ready-to-use Playwright script:
```javascript
// Save as: visual-test-runner.js
// Run: npx playwright test visual-test-runner.js

import { test } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import fs from 'fs';

const baselines = [
  { name: 'homepage', url: 'https://app.example.com/', selector: null },
  { name: 'login', url: 'https://app.example.com/login', selector: '#login-form' },
];

test('visual regression', async ({ page }) => {
  for (const baseline of baselines) {
    await page.goto(baseline.url);
    if (baseline.selector) await page.waitForSelector(baseline.selector);
    
    const screenshot = await page.screenshot({ path: `actual-${baseline.name}.png` });
    // Compare with pixelmatch, upload diff if > threshold
  }
});
```

---

## Quick Comparison

| Aspect | Functional | Performance | API | Visual |
|--------|------------|-------------|-----|--------|
| **Runs In** | Browser | Load Generator | HTTP Client | Browser |
| **Speed** | Slow (sec-min) | Slow (min) | Fast (ms-sec) | Medium (sec) |
| **Detects** | Logic bugs | Bottlenecks | Contract breaks | UI regressions |
| **CI/CD** | Every PR | Nightly/Weekly | Every PR | Every PR |
| **Data** | Pass/Fail | Metrics/Charts | Pass/Fail + payloads | Screenshots + Diffs |
| **Tools** | Playwright, Cypress | k6, JMeter, Locust | Postman, Newman, Pact | Percy, Chromatic, Playwright |

---

## Getting Started

### 1. Access the Modules
```
1. Start the app: npm run dev
2. Open http://localhost:3000
3. Log in
4. Sidebar → "Automation & Tools" section
```

### 2. Apply Database (For Persistent Data)
Run the migration in Supabase SQL Editor:
```sql
-- Copy contents of supabase_migrations/001_add_testing_modules.sql
```

### 3. Configure Integrations (Optional)
| Module | Integration | Setup |
|--------|-------------|-------|
| Performance | k6 Cloud / Self-hosted | Add k6 API token in service config |
| API | Postman API | Use Import feature with exported JSON |
| Visual | Percy / Chromatic / Playwright | Add Playwright runner as CI job |

---

## Tips

### Performance Testing
- Start with **Smoke Test** (low VUs, short duration) to verify script works
- Use **Load Test** for baseline, **Stress Test** for breaking point
- Set thresholds: `http_req_duration < 500`, `error_rate < 0.01`

### API Testing
- Use `{{variables}}` for dynamic values (auth tokens, IDs from previous responses)
- Import Postman collections for fastest setup
- Group related endpoints into collections per service

### Visual Testing
- Use **CSS selectors** to test specific components (avoid full-page flakiness)
- Set **threshold** based on noise level (0.5%-2% typical)
- Run on **multiple viewports** for responsive coverage

### Functional Testing
- Tag tests by type: `@smoke`, `@regression`, `@critical`
- Link tests to requirements for traceability
- Run smoke tests on every PR, full regression nightly

---

## Support

For questions or issues with these modules:
- Check the demo data — all pages work without database
- Review the service files in `src/lib/services/` for integration patterns
- Open an issue for feature requests or bugs