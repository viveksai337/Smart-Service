# Smart Service & Smart Billing

React demo for table-wise restaurant ordering, localStorage authentication, smart billing, and admin order management.

## Demo Credentials

User Login:

- Email: `guest@smartbill.com`
- Password: `guest123`

Admin Login:

- Billing Counter: `billing@smartbill.com` / `billing123`
- Kitchen Counter: `kitchen@smartbill.com` / `kitchen123`

## Workflow

1. Open the website and login as the demo customer.
2. Enter one allocated table serial, for example `SSB-A01-7421`.
3. Add menu items, select PhonePe, Cash, or Card, then place the order.
4. Login as Billing Counter or Kitchen Counter admin.
5. Track table-wise orders, billing status, payment status, and kitchen preparation status.

All authentication and orders are stored in browser localStorage.

## Run

```bash
npm install
npm run dev
```

## Deploy to GitHub Pages

Push the project to the `main` or `master` branch of the `Smart-Service` repository. The GitHub Actions workflow builds the Vite app and publishes the generated `dist/` folder to GitHub Pages.

In the repository settings, set Pages to use GitHub Actions as the source. The app is configured for the published URL:

```text
https://viveksai337.github.io/Smart-Service/
```

Do not publish the raw source `index.html` directly to Pages. It references development files such as `/src/main.jsx`, which will show a blank page on GitHub Pages.

### Web Upload Alternative

If you are uploading files through the GitHub website, upload the generated `docs/` folder and set GitHub Pages to:

```text
Source: Deploy from a branch
Branch: main
Folder: /docs
```

The `docs/` folder must contain:

```text
docs/index.html
docs/assets/index-*.css
docs/assets/index-*.js
```
