# StockNest Inventory Management

StockNest follows the inventory workflow documented in `inventory.docx`:

1. Sign up or log in, then manage user access.
2. Set up products, customers, and vendors.
3. Record purchases to increase stock.
4. Create sales bills to validate and reduce stock.
5. Review invoices, reports, income, expenses, and tasks.

The project has a Node/Express/MongoDB API, a React business application, and a separate React admin panel.

## Requirements

- Node.js 20 or newer and npm
- MongoDB local or Atlas connection
- SMTP settings for email and Razorpay test keys for those optional flows

## Configure

Copy `backend/.env.example` to `backend/.env` and set the database, JWT, email, and payment values you use. Keep `.env` private; it is ignored by Git.

The web app and admin panel default to `http://localhost:5000/api`. To change it, copy each app's `.env.example` to `.env` and set `REACT_APP_API_URL`.

## Run locally

Open three terminals from this directory:

```powershell
cd backend
npm install
npm start
```

```powershell
cd frontend
npm install
npm start
```

```powershell
cd admin
npm install
npm start
```

The API uses port `5000`, the business app uses `3000`, and the admin panel uses `4000`.

## Source acknowledgments

This consolidated working copy is based on the existing StockNest project components. Their upstream repositories are:

- [Inventory-management-node](https://github.com/Hardik-Vanani/Inventory-management-node)
- [InventoryManagementFrontEnd](https://github.com/Vasoyasharan/InventoryManagementFrontEnd)
- [InventoryAdminPanel](https://github.com/Vasoyasharan/InventoryAdminPanel)

The upstream Git metadata and remotes are not included in this new repository. Existing local project folders are left untouched.
