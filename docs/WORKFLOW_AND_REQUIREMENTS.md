# Workflow and requirements alignment

This note maps the supplied Inventory Management System report to the implementation in this repository. It distinguishes implemented product behavior from features that the report itself lists as future enhancements or operational targets.

## Implemented workflow

| Report requirement | Implementation |
| --- | --- |
| Sign up, login, role access | JWT login, hashed passwords, user/admin roles, protected admin routes, and a one-time initial-admin bootstrap script. |
| Product, customer, vendor CRUD | React forms/lists backed by authenticated Express and MongoDB endpoints. |
| Purchase and stock increase | Purchase bills validate vendor/products and increase product stock. |
| Sales and stock decrease | Sale bills validate customer/products and available stock, then decrease stock. |
| Invoice and reports | Sales/purchase bills, invoice endpoints, transaction reports, summary cards, and dashboard charts. |
| Expenses, income, tasks | Separate authenticated CRUD modules and screens. |
| Low-stock and task/plan notifications | Header notifications; the plan-expiry and low-stock notices are now combined so one does not replace the other. Low stock is currently defined as five units or fewer. |
| Admin activity records | Authenticated write requests are logged without request bodies or credentials; admins can read paginated entries at `GET /api/audit-logs`. |

## Data relationships

```mermaid
erDiagram
  USER ||--o{ PRODUCT : owns
  USER ||--o{ CUSTOMER : owns
  USER ||--o{ VENDOR : owns
  USER ||--o{ PURCHASE_BILL : creates
  USER ||--o{ SALE_BILL : creates
  USER ||--o{ EXPENSE : records
  USER ||--o{ INCOME : records
  USER ||--o{ TASK : assigns
  USER ||--o{ AUDIT_LOG : performs
  VENDOR ||--o{ PURCHASE_BILL : supplies
  CUSTOMER ||--o{ SALE_BILL : buys
  PURCHASE_BILL ||--|{ PURCHASE_ITEM : contains
  SALE_BILL ||--|{ SALE_ITEM : contains
  PRODUCT ||--o{ PURCHASE_ITEM : received
  PRODUCT ||--o{ SALE_ITEM : sold
  PURCHASE_BILL ||--o{ REPORT : produces
  SALE_BILL ||--o{ REPORT : produces
```

## Request flow

```mermaid
flowchart LR
  UI[React business app or admin panel] --> API[Express API]
  API --> AUTH[JWT and active-account check]
  AUTH --> RULES[Validation and business rules]
  RULES --> DB[(MongoDB)]
  RULES --> STOCK[Purchase adds stock / sale removes stock]
  DB --> API
  API --> UI
```

## Report items intentionally left as future work

The supplied report lists barcode scanning, multi-warehouse support, automatic supplier purchase-order creation, accounting integrations, offline/mobile apps, and advanced forecasting/analytics as future enhancements. They are not included in the current release. The app has basic transaction charts and low-stock notices, but it does not claim advanced profit/loss analytics or automatic reordering.

## Operational items that still need deployment setup

- The report's 99% uptime and 100-concurrent-user targets need a deployment environment and load/availability monitoring; they are not established by a local development build.
- Regular database backups need a chosen destination, retention policy, and scheduler (MongoDB Atlas backups or an operator-managed `mongodump` job). No backup destination or schedule was specified, so the app does not create backups automatically.
- The implementation test suites cover selected unit behavior. They do not replace production load, security, or end-to-end tests against an isolated test database.
