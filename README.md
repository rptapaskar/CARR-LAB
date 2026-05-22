# CARR Lab - Component Issuing Portal

A highly aesthetic, premium, state-of-the-art client-side inventory and issuance management portal for the **CARR Lab**. 

This system is designed for **Instructors** to seamlessly manage physical hardware inventory, issue components to **Students** or **Faculty members** with extensive details, record automated timestamped transaction logs, and preserve all logs via robust Excel spreadsheet backups.

---

## 🚀 Key Features

*   **Secure Session Authentication**: Full glassmorphic login screen overlay on entry. Restricts access to authenticated instructors only. Logs out automatically on tab close or manual selection.
*   **Premium Glassmorphic Dark UI**: Modern dark mode layout featuring dynamic CSS neon gradients, micro-interactive hover transitions, responsive dashboards, and glowing input states.
*   **Unified Dashboard**: High-level statistics outlining total components, outstanding active loans, checkout percentages, student vs. faculty loans, recent transactions, and automated real-time warnings for low or depleted stock.
*   **Flexible Issuance wizard**:
    *   **Open Hardware Input**: Rather than being constrained to a fixed dropdown, instructors can type any component name! It provides dynamic autocomplete suggestions from the existing inventory datalist. Typing a *new* component **automatically registers** it in the system with 1 unit, making checkout fluid and immediate.
    *   **Open Department Fields**: Supports any custom campus department naming conventions by converting structured dropdowns to open text fields with standard datalist recommendations.
*   **Dual-Role Issuance fields**: Dynamically adjusts required form validations based on borrower:
    *   **Student Details**: Full Name, Roll / Reg Number, Department (Open Field), Current Semester, Email, and Phone.
    *   **Faculty Details**: Full Name, Employee ID, Department (Open Field), Academic Designation, Email, and Phone.
*   **Automatic Timestamps**: Logs precise dates and times for issuances and returns.
*   **Return Management System**: Simple one-click "Return Item" interface that automatically updates inventory levels and registers completion stamps.
*   **Advanced Logs Ledger**: Complete list of all historical records, supported by instant multi-column search filters and clean page-by-page pagination.
*   **Printable Receipts**: Generates highly styled, formatted voucher invoices upon checkout completion—perfect for digital archives or physical printing.
*   **Dynamic Excel Portal (SheetJS Integration)**:
    *   **Export Logs**: Compiles and downloads a professionally styled `.xlsx` document with customized column widths containing two sheets: *Transaction Logs* and *Inventory Status*.
    *   **Import / Database Restore**: Upload any previously exported CARR Lab Excel workbook to instantly restore all inventory counts and transaction databases.

---

## 🔐 Authentication Credentials

To enter the dashboard during local testing or active operations, use the following instructor credentials:
*   **Username:** `admin`
*   **Password:** `carrlab2026`

*A stylish hint with these credentials is listed directly at the bottom of the login card for reference.*

---

## ⚡ How to Open and Run the Application

Since the application is fully client-side and self-contained, there are no complicated installation steps!

### Method 1: Direct Double-Click (Easiest)
1. Navigate to the project directory: `c:\Users\Lenovo\Downloads\Test`
2. Double-click the `index.html` file to open it instantly in any modern web browser.

### Method 2: Local Development Server
If you wish to host it via a local development server for active testing:
1. Run a lightweight server like `live-server` or `serve` within the directory:
   ```bash
   npx live-server
   ```
2. Or let Vite serve it if integrated into a larger workspace.

---

## 💾 Data Persistence & Portability (Crucial Instructions)

> [!IMPORTANT]
> **Understanding Local Storage Caching:**
> All data in this application is saved inside your browser's local sandbox memory (`localStorage`). 
> 
> *   **Safe Operations**: Closing the browser tab, shutting down your computer, or reloading the page **will NOT** erase your lab logs.
> *   **Risk Factors**: Clearing your browser's search history, cleaning site cookies, or utilizing an "Incognito / Private" tab **will reset** the local database.
> 
> **How to Keep Permanent Records:**
> To guarantee that you never lose records, go to the **Excel Portal** tab in the sidebar and click **Export Excel (.xlsx)** periodically. If you ever switch computers or clear cache, simply use the **Import Logs** file dropzone to instantly restore your entire database.

---

## 🧪 Verification & Acceptance Testing Script

To verify the updated authentication and open input behaviors:

1.  **Authentication Control**:
    *   Load the page. Verify the dashboard is blocked, and the login card displays.
    *   Attempt login with wrong passwords. Verify the shake animation and access denied toast trigger.
    *   Log in using `admin` and `carrlab2026`. Verify redirection to the dashboard.
2.  **Open Component Auto-Registration**:
    *   Navigate to **Issue Component** tab.
    *   Type a completely new name in the Component Name field, e.g., `Raspberry Pi Pico W`.
    *   Fill out Student borrower parameters (entering a custom Department like `Space Robotics Unit`).
    *   Click **Issue Component**.
    *   *Result*: Checkout registers successfully. In the **Inventory Hub**, verify that a new card `Raspberry Pi Pico W` has been registered under "Miscellaneous" with 1 Total Stock and 0 Available Stock (since it is checked out).
3.  **Active Loans & Returns**:
    *   Go to **Active Loans** and click **Return Item** for the `Raspberry Pi Pico W` borrow.
    *   Verify stock updates. In **Inventory Hub**, the Pico W stock level shifts to 1 Available, 1 Total.
4.  **Logging Out**:
    *   Click **Logout Session** in the sidebar. Verify immediate lock-out and return to the login interface.
