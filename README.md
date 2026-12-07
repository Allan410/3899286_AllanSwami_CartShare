# CartShare — Collaborative Shopping Ecosystem

CartShare is a real-time, collaborative shared-cart web application built with HTML5, CSS3 (Flexbox, Grid, `@media print`), Bootstrap 5, and vanilla JavaScript. It solves group purchase coordination problems by syncing items across browser sessions, tracking free-shipping thresholds, logging participant actions, and generating printable audit receipts.

## Features Implemented
- **Room Creation & Joining:** Create a unique room code or join an existing session with a custom display name.
- **Real-Time Multi-Tab Sync:** Uses `localStorage` paired with the browser `storage` event listener to update cart items, totals, and participant lists across open tabs instantaneously.
- **Free Delivery Threshold Tracker:** Live progress bar tracking progress toward the ₹999.00 free-shipping minimum.
- **Transparent Expense Splitting:** Automatically calculates each participant's itemized share.
- **Live Activity Log:** Timestamped audit trail of room joins, item additions, quantity updates, and removals.
- **Audit-Ready Printable Receipt:** Dedicated `@media print` stylesheet formatting a clean group invoice and member settlement summary.

## Folder Structure
```text
BatchID_AllanSwami_CartShare/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   └── app.js
└── assets/