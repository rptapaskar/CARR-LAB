/* ==========================================================================
   CARR LAB COMPONENT ISSUING PORTAL - APPLICATION LOGIC (app.js)
   ========================================================================== */

// --------------------------------------------------------------------------
// 1. DATA MODELS & STATE MANAGEMENT
// --------------------------------------------------------------------------

// Pre-seeded Default Inventory (used if localStorage is empty)
const DEFAULT_INVENTORY = [
    { id: "COMP-101", name: "Arduino Uno R3 Board", category: "Microcontrollers", location: "Cabinet A, Shelf 1", totalQty: 25, availableQty: 24 },
    { id: "COMP-102", name: "Raspberry Pi 4 Model B (4GB)", category: "Microcontrollers", location: "Cabinet A, Shelf 2", totalQty: 10, availableQty: 10 },
    { id: "COMP-103", name: "Ultrasonic Sensor (HC-SR04)", category: "Sensors", location: "Cabinet B, Shelf 1", totalQty: 40, availableQty: 40 },
    { id: "COMP-104", name: "SG90 Micro Servo Motor 9g", category: "Actuators", location: "Cabinet B, Shelf 3", totalQty: 30, availableQty: 29 },
    { id: "COMP-105", name: "MB-102 Solderless Breadboard", category: "Prototyping", location: "Cabinet C, Shelf 1", totalQty: 50, availableQty: 50 },
    { id: "COMP-106", name: "Premium Jumper Wires M-M Pack", category: "Connectors & Wires", location: "Cabinet C, Shelf 2", totalQty: 60, availableQty: 60 },
    { id: "COMP-107", name: "5V 2A DC Power Adapter USB", category: "Power Supply", location: "Cabinet D, Shelf 1", totalQty: 15, availableQty: 15 },
    { id: "COMP-108", name: "10K Ohm Rotary Potentiometer", category: "Miscellaneous", location: "Cabinet B, Shelf 4", totalQty: 20, availableQty: 20 }
];

// Pre-seeded Default Transaction Logs (used if localStorage is empty)
const DEFAULT_LOGS = [
    {
        id: "TXN-2026-0001",
        componentId: "COMP-104",
        componentName: "SG90 Micro Servo Motor 9g",
        recipientType: "Student",
        recipientName: "Sarah Jenkins",
        recipientId: "CSR-2025-012",
        department: "Computer Science & Eng.",
        email: "sarah.jenkins@university.edu",
        phone: "+91 99988 87766",
        extraValue: "4th Semester", // holds semester
        issuedBy: "Dr. Richard Feynman",
        issueTime: "2026-05-22T09:30:00.000Z",
        returnTime: null,
        status: "Issued",
        notes: "Robotics course lab experiment"
    },
    {
        id: "TXN-2026-0002",
        componentId: "COMP-101",
        componentName: "Arduino Uno R3 Board",
        recipientType: "Faculty",
        recipientName: "Prof. Charles Babbage",
        recipientId: "EMP-1002",
        department: "Computer Science & Eng.",
        email: "charles.babbage@university.edu",
        phone: "+91 98888 77777",
        extraValue: "Associate Professor", // holds designation
        issuedBy: "Dr. Richard Feynman",
        issueTime: "2026-05-21T10:15:00.000Z",
        returnTime: "2026-05-21T14:45:00.000Z",
        status: "Returned",
        notes: "Classroom IoT demonstration"
    }
];

// Application state
let state = {
    inventory: [],
    logs: [],
    currentView: "dashboard",
    currentRecipientType: "Student", // Student or Faculty
    pagination: {
        currentPage: 1,
        pageSize: 10
    }
};

// --------------------------------------------------------------------------
// 2. CORE SYSTEM INITIALIZATION & AUTHENTICATION
// --------------------------------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
    // Load databases from localStorage
    loadStateFromStorage();

    // Check authentication status
    checkAuth();

    // Setup active clock
    initClock();

    // Setup view event listeners
    initNavigation();

    // Render Initial UI Elements
    renderDashboard();
    renderInventory();
    renderActiveLoans();
    renderLogs();

    // Initialize HTML form validations
    toggleRecipientType("Student");
});

// Authentication Controller
function checkAuth() {
    const isAuthed = sessionStorage.getItem("carr_lab_auth") === "true";
    const loginScreen = document.getElementById("login-screen");
    
    if (isAuthed) {
        loginScreen.classList.remove("active");
        populateComponentSuggestions();
    } else {
        loginScreen.classList.add("active");
    }
}

function handleLoginSubmit(event) {
    event.preventDefault();
    
    const user = document.getElementById("login-username").value.trim();
    const pass = document.getElementById("login-password").value;

    // Standard client-side authentication
    if (user.toLowerCase() === "admin" && pass === "carrlab2026") {
        sessionStorage.setItem("carr_lab_auth", "true");
        showToast("Authenticated", "Welcome back, Instructor!", "success");
        checkAuth();
        
        // Render systems
        renderDashboard();
        renderInventory();
        renderActiveLoans();
        renderLogs();
    } else {
        // glowing shake on card
        const box = document.querySelector(".login-box");
        box.style.animation = "none";
        // trigger reflow
        void box.offsetWidth;
        box.style.animation = "login-shake 0.4s ease-in-out";
        showToast("Access Denied", "Invalid username or password. Check the hint below.", "error");
    }
}

function handleLogout(event) {
    if (event) event.preventDefault();
    
    if (confirm("Are you sure you want to end your active session?")) {
        sessionStorage.removeItem("carr_lab_auth");
        showToast("Logged Out", "Active session closed successfully.", "info");
        
        // Reset forms
        document.getElementById("login-form").reset();
        
        checkAuth();
        navigateToView("dashboard");
    }
}

// Add simple CSS shake animation for errors in DOM dynamically
const shakeStyle = document.createElement("style");
shakeStyle.innerHTML = `
@keyframes login-shake {
    0%, 100% { transform: translateX(0); }
    20%, 60% { transform: translateX(-10px); }
    40%, 80% { transform: translateX(10px); }
}
`;
document.head.appendChild(shakeStyle);

// Load state from localStorage or seed database if fresh install
function loadStateFromStorage() {
    try {
        const storedInventory = localStorage.getItem("carr_lab_inventory");
        const storedLogs = localStorage.getItem("carr_lab_logs");

        if (storedInventory) {
            state.inventory = JSON.parse(storedInventory);
        } else {
            state.inventory = [...DEFAULT_INVENTORY];
            localStorage.setItem("carr_lab_inventory", JSON.stringify(state.inventory));
        }

        if (storedLogs) {
            state.logs = JSON.parse(storedLogs);
        } else {
            state.logs = [...DEFAULT_LOGS];
            localStorage.setItem("carr_lab_logs", JSON.stringify(state.logs));
        }
    } catch (e) {
        console.error("Storage loading error:", e);
        showToast("System Error", "Failed to retrieve local cache. Falling back to default data.", "error");
        state.inventory = [...DEFAULT_INVENTORY];
        state.logs = [...DEFAULT_LOGS];
    }
}

// Synchronize state with LocalStorage
function saveStateToStorage() {
    try {
        localStorage.setItem("carr_lab_inventory", JSON.stringify(state.inventory));
        localStorage.setItem("carr_lab_logs", JSON.stringify(state.logs));
    } catch (e) {
        console.error("Storage write error:", e);
        showToast("Backup Alert", "Storage limit reached. Clear logs or export to free space.", "warning");
    }
}

// --------------------------------------------------------------------------
// 3. UTILITIES & CLOCK FUNCTIONS
// --------------------------------------------------------------------------

function initClock() {
    const clockEl = document.getElementById("current-time");
    function updateClock() {
        const now = new Date();
        clockEl.innerText = now.toLocaleString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            second: "2-digit",
            hour12: true
        });
    }
    updateClock();
    setInterval(updateClock, 1000);
}

function formatDate(isoString) {
    if (!isoString) return "-";
    const date = new Date(isoString);
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "2-digit"
    }) + " " + date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

// --------------------------------------------------------------------------
// 4. NAVIGATION CONTROL
// --------------------------------------------------------------------------

function initNavigation() {
    const links = document.querySelectorAll(".sidebar .nav-link");
    links.forEach(link => {
        // Skip logout button
        if (link.id === "btn-logout") return;
        
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const viewName = link.getAttribute("data-view");
            navigateToView(viewName);
        });
    });

    window.addEventListener("hashchange", () => {
        const hash = window.location.hash.substring(1);
        if (hash && hash !== "logout") {
            const normalizedView = hash === "logs" ? "logs" : hash;
            const link = document.querySelector(`.sidebar .nav-link[data-view="${normalizedView}"]`);
            if (link) navigateToView(normalizedView);
        }
    });
}

function navigateToView(viewName) {
    // Validate viewName exists
    const nextView = document.getElementById(`${viewName}-view`);
    if (!nextView) return;

    // Toggle nav active classes
    document.querySelectorAll(".sidebar .nav-link").forEach(link => {
        if (link.getAttribute("data-view") === viewName) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });

    // Fade out previous active view and fade in next
    document.querySelectorAll(".app-view").forEach(view => {
        view.classList.remove("active");
    });
    nextView.classList.add("active");

    // Dynamic Header Title & Subtitles
    const titleEl = document.getElementById("view-title");
    const subtitleEl = document.getElementById("view-subtitle");

    switch(viewName) {
        case "dashboard":
            titleEl.innerText = "Dashboard";
            subtitleEl.innerText = "Real-time statistics & quick operations overview";
            renderDashboard();
            break;
        case "inventory":
            titleEl.innerText = "Inventory Hub";
            subtitleEl.innerText = "Monitor cabinet locations, update quantities, and track stock levels";
            renderInventory();
            break;
        case "issue":
            titleEl.innerText = "Issue Component";
            subtitleEl.innerText = "Step-by-step assistant to record component checkout logs";
            populateComponentSuggestions();
            break;
        case "active-loans":
            titleEl.innerText = "Active Loans";
            subtitleEl.innerText = "Process returns and manage active student or faculty checkouts";
            renderActiveLoans();
            break;
        case "logs":
            titleEl.innerText = "Transaction Logs";
            subtitleEl.innerText = "Complete list of historical loans, returns, and timestamps";
            state.pagination.currentPage = 1;
            renderLogs();
            break;
        case "excel-hub":
            titleEl.innerText = "Excel Portal";
            subtitleEl.innerText = "Download permanent logbook backups or upload an archive file";
            break;
    }

    state.currentView = viewName;
    window.location.hash = viewName;
}

// --------------------------------------------------------------------------
// 5. TOAST NOTIFICATIONS
// --------------------------------------------------------------------------

function showToast(title, message, type = "success") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;

    let icon = "fa-circle-check";
    if (type === "error") icon = "fa-circle-exclamation";
    if (type === "warning") icon = "fa-triangle-exclamation";
    if (type === "info") icon = "fa-circle-info";

    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()"><i class="fa-solid fa-xmark"></i></button>
    `;

    container.appendChild(toast);

    // Auto-destruct toast after 5 seconds
    setTimeout(() => {
        if (toast.parentElement) {
            toast.style.animation = "slide-in-toast 0.35s reverse forwards";
            setTimeout(() => toast.remove(), 350);
        }
    }, 5000);
}

// --------------------------------------------------------------------------
// 6. DASHBOARD LOGIC & RENDERING
// --------------------------------------------------------------------------

function renderDashboard() {
    // 1. Stats Calculation
    const totalComponentTypes = state.inventory.length;
    const activeLoans = state.logs.filter(l => l.status === "Issued").length;
    const studentLoans = state.logs.filter(l => l.status === "Issued" && l.recipientType === "Student").length;
    const facultyLoans = state.logs.filter(l => l.status === "Issued" && l.recipientType === "Faculty").length;

    // Available percentage
    const totalPhysicalItems = state.inventory.reduce((acc, c) => acc + c.totalQty, 0);
    const availablePhysicalItems = state.inventory.reduce((acc, c) => acc + c.availableQty, 0);
    const checkedOutPercent = totalPhysicalItems > 0 
        ? Math.round(((totalPhysicalItems - availablePhysicalItems) / totalPhysicalItems) * 100) 
        : 0;

    // Apply values to UI
    document.getElementById("stat-total-items").innerText = totalComponentTypes;
    document.getElementById("stat-active-loans").innerText = activeLoans;
    document.getElementById("stat-issued-percent").innerText = `${checkedOutPercent}% Issued`;
    document.getElementById("stat-student-loans").innerText = studentLoans;
    document.getElementById("stat-faculty-loans").innerText = facultyLoans;

    // Update active badges trends labels
    document.getElementById("stat-student-loans-lbl").innerHTML = `<i class="fa-solid fa-graduation-cap"></i> ${state.logs.filter(l => l.recipientType === "Student").length} Total`;
    document.getElementById("stat-faculty-loans-lbl").innerHTML = `<i class="fa-solid fa-briefcase"></i> ${state.logs.filter(l => l.recipientType === "Faculty").length} Total`;

    // 2. Recent Logs
    const recentLogs = [...state.logs]
        .sort((a, b) => new Date(b.issueTime) - new Date(a.issueTime))
        .slice(0, 5);

    const recentTbody = document.getElementById("recent-logs-tbody");
    recentTbody.innerHTML = "";

    if (recentLogs.length === 0) {
        recentTbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                    <i class="fa-solid fa-folder-open" style="font-size: 1.5rem; margin-bottom: 0.5rem; display: block;"></i>
                    No transactions found.
                </td>
            </tr>
        `;
    } else {
        recentLogs.forEach(log => {
            const tr = document.createElement("tr");
            const statusClass = log.status === "Issued" ? "badge-warning" : "badge-success";
            
            tr.innerHTML = `
                <td>
                    <div style="font-weight: 600; color: var(--text-primary);">${log.recipientName}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${log.recipientType} • ${log.recipientId}</div>
                </td>
                <td><strong>${log.componentName}</strong></td>
                <td>${log.issuedBy}</td>
                <td style="font-size: 0.8rem; font-family: monospace;">${formatDate(log.issueTime)}</td>
                <td><span class="badge ${statusClass}">${log.status}</span></td>
            `;
            recentTbody.appendChild(tr);
        });
    }

    // 3. Stock Warnings Panel
    const warningContainer = document.getElementById("stock-warnings-container");
    warningContainer.innerHTML = "";

    const lowStockItems = state.inventory.filter(c => c.availableQty <= 2);
    if (lowStockItems.length === 0) {
        warningContainer.innerHTML = `
            <div style="color: var(--text-muted); font-size: 0.85rem; text-align: center; padding: 1.5rem 0;">
                <i class="fa-solid fa-circle-check" style="color: #10b981; font-size: 1.5rem; display: block; margin-bottom: 0.5rem;"></i>
                All inventory levels normal.
            </div>
        `;
    } else {
        lowStockItems.forEach(item => {
            const warningCard = document.createElement("div");
            warningCard.style.cssText = "background: rgba(239, 68, 68, 0.05); border: 1px solid rgba(239, 68, 68, 0.15); border-radius: var(--radius-sm); padding: 0.75rem 1rem; display: flex; justify-content: space-between; align-items: center;";
            
            let stockStatus = `${item.availableQty} available`;
            let stockIcon = "fa-triangle-exclamation";
            let stockColor = "#f59e0b";

            if (item.availableQty === 0) {
                stockStatus = "Out of Stock";
                stockColor = "#ef4444";
                stockIcon = "fa-circle-xmark";
                warningCard.style.borderLeft = "3px solid #ef4444";
            } else {
                warningCard.style.borderLeft = "3px solid #f59e0b";
            }

            warningCard.innerHTML = `
                <div>
                    <div style="font-size: 0.85rem; font-weight: 700; color: var(--text-primary);">${item.name}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${item.location}</div>
                </div>
                <div style="color: ${stockColor}; font-size: 0.8rem; font-weight: 700; text-align: right;">
                    <i class="fa-solid ${stockIcon}" style="margin-right: 0.25rem;"></i> ${stockStatus}
                </div>
            `;
            warningContainer.appendChild(warningCard);
        });
    }
}

// --------------------------------------------------------------------------
// 7. INVENTORY MANAGEMENT (CRUD)
// --------------------------------------------------------------------------

function renderInventory() {
    const gridContainer = document.getElementById("inventory-cards-container");
    gridContainer.innerHTML = "";

    const searchVal = document.getElementById("inventory-search").value.toLowerCase();
    const catVal = document.getElementById("inventory-category-filter").value;

    const filtered = state.inventory.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchVal) || 
                              item.category.toLowerCase().includes(searchVal) || 
                              item.location.toLowerCase().includes(searchVal) || 
                              item.id.toLowerCase().includes(searchVal);
        const matchesCat = catVal === "all" || item.category === catVal;
        return matchesSearch && matchesCat;
    });

    if (filtered.length === 0) {
        gridContainer.innerHTML = `
            <div style="grid-column: span 3; text-align: center; color: var(--text-muted); padding: 4rem 0;">
                <i class="fa-solid fa-boxes-packing" style="font-size: 3rem; margin-bottom: 1rem; display: block;"></i>
                <h4>No Components Found</h4>
                <p style="font-size: 0.85rem; margin-top: 0.25rem;">Refine your search parameters or add a new hardware component.</p>
            </div>
        `;
        return;
    }

    filtered.forEach(item => {
        const card = document.createElement("div");
        card.className = "component-card";

        // Available stock status styling
        let stockLabel = "In Stock";
        let stockClass = "in-stock";
        const percent = Math.round((item.availableQty / item.totalQty) * 100);

        if (item.availableQty === 0) {
            stockLabel = "Out of Stock";
            stockClass = "out-of-stock";
        } else if (item.availableQty <= 2) {
            stockLabel = "Low Stock";
            stockClass = "low-stock";
        }

        card.innerHTML = `
            <div class="card-header">
                <span class="category-badge">${item.category}</span>
                <span class="stock-indicator ${stockClass}">
                    <i class="fa-solid fa-circle" style="font-size: 0.5rem; margin-right: 0.2rem;"></i>
                    ${stockLabel}
                </span>
            </div>
            <div class="card-body">
                <h3>${item.name}</h3>
                <div class="location">
                    <i class="fa-solid fa-location-dot"></i> ${item.location}
                </div>
            </div>
            <div>
                <div class="stock-visualizer">
                    <div class="stock-bar" style="width: ${percent}%;"></div>
                </div>
                <div class="card-stats">
                    <div class="card-stat-item">
                        <span class="card-stat-val" style="color: var(--text-primary);">${item.availableQty}</span>
                        <span class="card-stat-lbl">Available</span>
                    </div>
                    <div class="card-stat-item" style="align-items: center;">
                        <span class="card-stat-val" style="color: var(--text-muted);">${item.totalQty - item.availableQty}</span>
                        <span class="card-stat-lbl">Issued</span>
                    </div>
                    <div class="card-stat-item" style="align-items: flex-end;">
                        <span class="card-stat-val" style="color: var(--text-muted);">${item.totalQty}</span>
                        <span class="card-stat-lbl">Total Stock</span>
                    </div>
                </div>
            </div>
            <div style="display: flex; gap: 0.5rem; border-top: 1px solid var(--border-color); padding-top: 1rem;">
                <button class="btn btn-secondary btn-sm" onclick="openComponentModal('${item.id}')" style="flex: 1;">
                    <i class="fa-solid fa-pen-to-square"></i> Modify
                </button>
                <button class="btn btn-primary btn-sm" onclick="quickIssueComponent('${item.name}')" style="flex: 1;" ${item.availableQty === 0 ? "disabled" : ""}>
                    <i class="fa-solid fa-paper-plane"></i> Issue
                </button>
            </div>
        `;
        gridContainer.appendChild(card);
    });
}

function filterInventory() {
    renderInventory();
}

// --------------------------------------------------------------------------
// 8. ADD/EDIT COMPONENT FORM LOGIC
// --------------------------------------------------------------------------

function openComponentModal(id = null) {
    const modal = document.getElementById("component-modal");
    const titleEl = document.getElementById("component-modal-title");
    const form = document.getElementById("component-form");

    form.reset();

    if (id) {
        // Edit mode
        const item = state.inventory.find(i => i.id === id);
        if (!item) return;

        titleEl.innerText = "Modify Component details";
        document.getElementById("comp-id").value = item.id;
        document.getElementById("comp-name").value = item.name;
        document.getElementById("comp-category").value = item.category;
        document.getElementById("comp-location").value = item.location;
        document.getElementById("comp-total").value = item.totalQty;
        
        // Make available stock editable, but handle validation in save
        const availEl = document.getElementById("comp-available");
        availEl.value = item.availableQty;
        availEl.removeAttribute("disabled");
    } else {
        // Add mode
        titleEl.innerText = "Register New Lab Component";
        document.getElementById("comp-id").value = "";
        
        // Auto-assign random ID for new components
        const randomId = "COMP-" + Math.floor(100 + Math.random() * 900);
        document.getElementById("comp-id").value = randomId;
        
        // Available stock matches total on fresh entry
        document.getElementById("comp-available").value = "";
        document.getElementById("comp-available").setAttribute("disabled", "true");
    }

    modal.classList.add("active");
}

// Sync available quantity
function syncAvailableQty() {
    const compId = document.getElementById("comp-id").value;
    const isEditMode = state.inventory.some(i => i.id === compId);
    
    // Only auto sync if registering new component
    if (!isEditMode) {
        const total = document.getElementById("comp-total").value;
        document.getElementById("comp-available").value = total;
    }
}

function closeComponentModal() {
    document.getElementById("component-modal").classList.remove("active");
}

function handleComponentFormSubmit(event) {
    event.preventDefault();
    
    const id = document.getElementById("comp-id").value;
    const name = document.getElementById("comp-name").value.trim();
    const category = document.getElementById("comp-category").value;
    const location = document.getElementById("comp-location").value.trim();
    const totalQty = parseInt(document.getElementById("comp-total").value, 10);
    
    // Check mode
    const existingIndex = state.inventory.findIndex(i => i.id === id);

    if (existingIndex !== -1) {
        // Edit mode validation
        const existing = state.inventory[existingIndex];
        const issuedQty = existing.totalQty - existing.availableQty;
        const inputAvailableQty = parseInt(document.getElementById("comp-available").value, 10);

        if (totalQty < issuedQty) {
            showToast("Invalid Stock Limits", `Cannot set total quantity to ${totalQty}. There are currently ${issuedQty} items issued out on loan.`, "error");
            return;
        }

        if (inputAvailableQty > totalQty) {
            showToast("Invalid Quantity", "Available stock cannot exceed total stock capacity.", "error");
            return;
        }

        if (inputAvailableQty < 0) {
            showToast("Invalid Quantity", "Available stock cannot be negative.", "error");
            return;
        }

        // Update item details
        state.inventory[existingIndex] = {
            id,
            name,
            category,
            location,
            totalQty,
            availableQty: inputAvailableQty
        };
        showToast("Component Updated", `${name} information updated successfully.`, "success");
    } else {
        // Add Mode
        const availableQty = totalQty; // matches total stock initially
        
        state.inventory.push({
            id,
            name,
            category,
            location,
            totalQty,
            availableQty
        });
        showToast("Component Registered", `${name} added to CARR Lab inventory.`, "success");
    }

    saveStateToStorage();
    closeComponentModal();
    renderInventory();
    renderDashboard();
    populateComponentSuggestions();
}

function quickIssueComponent(name) {
    navigateToView("issue");
    setTimeout(() => {
        const input = document.getElementById("issue-component-input");
        input.value = name;
    }, 50);
}

// --------------------------------------------------------------------------
// 9. ISSUANCE FLOW & DYNAMIC FORMS (OPEN TEXT INPUT)
// --------------------------------------------------------------------------

// Populate component datalist for suggestions (instructors can still type anything!)
function populateComponentSuggestions() {
    const datalist = document.getElementById("component-datalist");
    if (!datalist) return;
    
    datalist.innerHTML = "";

    // Insert all components as autocomplete options
    state.inventory.forEach(item => {
        const option = document.createElement("option");
        option.value = item.name;
        if (item.availableQty === 0) {
            option.disabled = true;
            option.value += " [OUT OF STOCK]";
        }
        datalist.appendChild(option);
    });
}

function toggleRecipientType(type) {
    state.currentRecipientType = type;

    const btnStudent = document.getElementById("btn-role-student");
    const btnFaculty = document.getElementById("btn-role-faculty");
    
    const studFields = document.getElementById("student-fields");
    const facFields = document.getElementById("faculty-fields");

    const reqStuds = document.querySelectorAll(".req-stud");
    const reqFacs = document.querySelectorAll(".req-fac");

    if (type === "Student") {
        btnStudent.classList.add("active");
        btnFaculty.classList.remove("active");
        
        studFields.classList.add("active");
        facFields.classList.remove("active");

        // Toggle required tags
        reqStuds.forEach(el => el.setAttribute("required", "true"));
        reqFacs.forEach(el => el.removeAttribute("required"));
    } else {
        btnFaculty.classList.add("active");
        btnStudent.classList.remove("active");
        
        facFields.classList.add("active");
        studFields.classList.remove("active");

        // Toggle required tags
        reqFacs.forEach(el => el.setAttribute("required", "true"));
        reqStuds.forEach(el => el.removeAttribute("required"));
    }
}

function resetIssuanceForm() {
    document.getElementById("issuance-form").reset();
    toggleRecipientType("Student");
}

function handleIssuanceFormSubmit(event) {
    event.preventDefault();

    let typedComponentName = document.getElementById("issue-component-input").value.trim();
    const instructor = document.getElementById("issue-instructor").value.trim();
    const notes = document.getElementById("issue-notes").value.trim();

    if (!typedComponentName) {
        showToast("Selection Error", "Please provide a valid hardware component name.", "error");
        return;
    }

    // Clean up autocomplete stock suffix helper text if typed exactly by copy/pasting
    if (typedComponentName.endsWith(" [OUT OF STOCK]")) {
        typedComponentName = typedComponentName.replace(" [OUT OF STOCK]", "");
    }

    // Search inventory for case-insensitive match
    let component = state.inventory.find(c => c.name.toLowerCase() === typedComponentName.toLowerCase());
    
    if (component) {
        // Component exists - check stock level
        if (component.availableQty <= 0) {
            showToast("Out of Stock", `Checkout failed. "${component.name}" currently has no available stock.`, "error");
            return;
        }
        // Decrement stock
        component.availableQty -= 1;
    } else {
        // Component does not exist - AUTO REGISTER!
        const newId = "COMP-" + Math.floor(100 + Math.random() * 900);
        component = {
            id: newId,
            name: typedComponentName,
            category: "Miscellaneous",
            location: "Main Cabinet",
            totalQty: 1,
            availableQty: 0 // set directly to 0 since we checkout its only item immediately!
        };
        state.inventory.push(component);
        showToast("Auto-Registered", `"${typedComponentName}" registered in inventory with 1 starting unit.`, "info");
    }

    // Build log record based on recipient type (using open text values for departments)
    let logRecord = {
        id: "TXN-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 9000),
        componentId: component.id,
        componentName: component.name,
        recipientType: state.currentRecipientType,
        issuedBy: instructor,
        issueTime: new Date().toISOString(),
        returnTime: null,
        status: "Issued",
        notes: notes || "N/A"
    };

    if (state.currentRecipientType === "Student") {
        logRecord.recipientName = document.getElementById("stud-name").value.trim();
        logRecord.recipientId = document.getElementById("stud-roll").value.trim();
        logRecord.department = document.getElementById("stud-dept").value.trim(); // Open text department
        logRecord.email = document.getElementById("stud-email").value.trim();
        logRecord.phone = document.getElementById("stud-phone").value.trim();
        logRecord.extraValue = document.getElementById("stud-sem").value; // Semester
    } else {
        logRecord.recipientName = document.getElementById("fac-name").value.trim();
        logRecord.recipientId = document.getElementById("fac-id").value.trim();
        logRecord.department = document.getElementById("fac-dept").value.trim(); // Open text department
        logRecord.email = document.getElementById("fac-email").value.trim();
        logRecord.phone = document.getElementById("fac-phone").value.trim();
        logRecord.extraValue = document.getElementById("fac-desig").value; // Designation
    }

    // Process Transaction
    state.logs.push(logRecord);

    saveStateToStorage();
    showToast("Component Issued", `1 unit of ${component.name} issued to ${logRecord.recipientName}.`, "success");

    // Display Issuance Receipt
    openReceiptModal(logRecord);

    // Reset forms and navigate
    resetIssuanceForm();
    navigateToView("dashboard");
    populateComponentSuggestions();
}

// --------------------------------------------------------------------------
// 10. RECEIPT GENERATION MODAL
// --------------------------------------------------------------------------

function openReceiptModal(log) {
    const modal = document.getElementById("receipt-modal");
    const body = document.getElementById("receipt-modal-body");

    const extraLabel = log.recipientType === "Student" ? "Semester" : "Designation";

    body.innerHTML = `
        <div style="text-align: center; margin-bottom: 1.5rem; border-bottom: 2px dashed var(--border-color); padding-bottom: 1rem;">
            <div style="font-family: var(--font-header); font-size: 1.4rem; font-weight: 800; color: var(--text-primary);">CARR LAB LOGISTICS</div>
            <div style="font-size: 0.75rem; color: var(--accent-teal); font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; margin-top: 0.2rem;">Receipt Voucher</div>
        </div>
        <div class="receipt-card">
            <div class="receipt-row">
                <span class="receipt-lbl">Receipt ID</span>
                <span class="receipt-val" style="color: var(--accent-purple); font-family: monospace;">${log.id}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-lbl">Status</span>
                <span class="receipt-val" style="color: #f59e0b;">Pending Return</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-lbl">Item Name</span>
                <span class="receipt-val" style="color: var(--text-primary);">${log.componentName}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-lbl">Item Code</span>
                <span class="receipt-val" style="font-family: monospace;">${log.componentId}</span>
            </div>
            <div style="margin: 1.25rem 0 0.75rem 0; font-size: 0.75rem; font-weight: bold; color: var(--accent-teal); text-transform: uppercase; letter-spacing: 0.5px;">Borrower Details</div>
            <div class="receipt-row">
                <span class="receipt-lbl">Full Name</span>
                <span class="receipt-val">${log.recipientName}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-lbl">ID details</span>
                <span class="receipt-val" style="font-family: monospace;">${log.recipientId} (${log.recipientType})</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-lbl">Department</span>
                <span class="receipt-val">${log.department}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-lbl">${extraLabel}</span>
                <span class="receipt-val">${log.extraValue}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-lbl">Contact info</span>
                <span class="receipt-val" style="font-size: 0.8rem;">${log.email}<br>${log.phone}</span>
            </div>
            <div style="margin: 1.25rem 0 0.75rem 0; font-size: 0.75rem; font-weight: bold; color: var(--accent-teal); text-transform: uppercase; letter-spacing: 0.5px;">Verification</div>
            <div class="receipt-row">
                <span class="receipt-lbl">Authorized By</span>
                <span class="receipt-val">${log.issuedBy}</span>
            </div>
            <div class="receipt-row">
                <span class="receipt-lbl">Issue Stamp</span>
                <span class="receipt-val" style="font-size: 0.8rem; font-family: monospace;">${formatDate(log.issueTime)}</span>
            </div>
            <div class="receipt-row" style="border-bottom: none; margin-top: 0.75rem;">
                <span class="receipt-lbl">Remarks</span>
                <span class="receipt-val" style="font-style: italic; font-weight: normal; max-width: 250px; overflow-wrap: break-word;">"${log.notes}"</span>
            </div>
        </div>
        <p style="font-size: 0.7rem; color: var(--text-muted); text-align: center; line-height: 1.4;">
            * This document confirms hardware checkout authorization. The component remains property of CARR Lab and must be returned in perfect working condition.
        </p>
    `;

    modal.classList.add("active");
}

function closeReceiptModal() {
    document.getElementById("receipt-modal").classList.remove("active");
}

// --------------------------------------------------------------------------
// 11. ACTIVE LOANS & RETURN HANDLERS
// --------------------------------------------------------------------------

function renderActiveLoans() {
    const tbody = document.getElementById("active-loans-tbody");
    tbody.innerHTML = "";

    const searchVal = document.getElementById("active-search").value.toLowerCase();

    // Filter active (non-returned) loans
    const activeList = state.logs.filter(log => {
        const isOutstanding = log.status === "Issued";
        const matchesSearch = log.recipientName.toLowerCase().includes(searchVal) ||
                              log.recipientId.toLowerCase().includes(searchVal) ||
                              log.componentName.toLowerCase().includes(searchVal) ||
                              log.issuedBy.toLowerCase().includes(searchVal);
        return isOutstanding && matchesSearch;
    });

    if (activeList.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 4rem 0;">
                    <i class="fa-solid fa-square-check" style="font-size: 2.5rem; color: #10b981; margin-bottom: 1rem; display: block;"></i>
                    <h4>No Outstanding Component Loans</h4>
                    <p style="font-size: 0.85rem; margin-top: 0.25rem;">All component items are safely organized and accounted for.</p>
                </td>
            </tr>
        `;
        return;
    }

    activeList.forEach(log => {
        const tr = document.createElement("tr");
        
        tr.innerHTML = `
            <td>
                <div style="font-weight: 600; color: var(--text-primary);">${log.recipientName}</div>
                <div style="font-size: 0.75rem; color: var(--text-muted);">${log.email} | ${log.phone}</div>
            </td>
            <td><span class="badge ${log.recipientType === 'Student' ? 'badge-info' : 'badge-success'}">${log.recipientType}</span></td>
            <td>
                <strong>${log.recipientId}</strong>
                <div style="font-size: 0.75rem; color: var(--text-muted);">${log.department} (${log.extraValue})</div>
            </td>
            <td>
                <strong>${log.componentName}</strong>
                <div style="font-size: 0.75rem; color: var(--text-muted);">${log.componentId}</div>
            </td>
            <td style="font-size: 0.8rem; font-family: monospace;">${formatDate(log.issueTime)}</td>
            <td>${log.issuedBy}</td>
            <td style="text-align: center;">
                <button class="btn btn-success btn-sm" onclick="processReturnComponent('${log.id}')">
                    <i class="fa-solid fa-rotate-left"></i> Return Item
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function filterActiveLoans() {
    renderActiveLoans();
}

function processReturnComponent(txnId) {
    const transaction = state.logs.find(l => l.id === txnId);
    if (!transaction) return;

    if (confirm(`Confirm receipt of safe return for component "${transaction.componentName}" from borrower "${transaction.recipientName}"?`)) {
        // 1. Update Transaction details
        transaction.status = "Returned";
        transaction.returnTime = new Date().toISOString();

        // 2. Adjust Stock levels
        const component = state.inventory.find(c => c.id === transaction.componentId);
        if (component) {
            component.availableQty = Math.min(component.totalQty, component.availableQty + 1);
        }

        saveStateToStorage();
        showToast("Return Registered", `${transaction.componentName} has been checked back into the stock registers.`, "success");
        
        // 3. Re-render affected grids
        renderActiveLoans();
        renderDashboard();
        populateComponentSuggestions();
    }
}

// --------------------------------------------------------------------------
// 12. HISTORICAL LEDGER & FILTERING (WITH PAGINATION)
// --------------------------------------------------------------------------

function renderLogs() {
    const tbody = document.getElementById("logs-tbody");
    tbody.innerHTML = "";

    const searchVal = document.getElementById("logs-search").value.toLowerCase();
    const statusVal = document.getElementById("logs-status-filter").value;
    const roleVal = document.getElementById("logs-role-filter").value;
    
    // Open text search for department
    const deptSearchVal = document.getElementById("logs-dept-filter-input").value.toLowerCase();

    // Filter transaction list
    const filtered = state.logs.filter(log => {
        const matchesSearch = log.recipientName.toLowerCase().includes(searchVal) ||
                              log.recipientId.toLowerCase().includes(searchVal) ||
                              log.componentName.toLowerCase().includes(searchVal) ||
                              log.id.toLowerCase().includes(searchVal) ||
                              log.notes.toLowerCase().includes(searchVal);
        const matchesStatus = statusVal === "all" || log.status === statusVal;
        const matchesRole = roleVal === "all" || log.recipientType === roleVal;
        const matchesDept = !deptSearchVal || log.department.toLowerCase().includes(deptSearchVal);

        return matchesSearch && matchesStatus && matchesRole && matchesDept;
    });

    // Pagination configurations
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / state.pagination.pageSize);
    
    // Safeguard current page bounds
    if (state.pagination.currentPage > totalPages) {
        state.pagination.currentPage = Math.max(1, totalPages);
    }

    const startIndex = (state.pagination.currentPage - 1) * state.pagination.pageSize;
    const endIndex = Math.min(startIndex + state.pagination.pageSize, totalItems);

    // Display counts
    const pageIndicator = document.getElementById("logs-page-indicator");
    if (totalItems === 0) {
        pageIndicator.innerText = "Showing 0 to 0 of 0 logs";
    } else {
        pageIndicator.innerText = `Showing ${startIndex + 1} to ${endIndex} of ${totalItems} logs`;
    }

    const paginatedItems = filtered
        .sort((a, b) => new Date(b.issueTime) - new Date(a.issueTime)) // latest transactions on top
        .slice(startIndex, endIndex);

    if (paginatedItems.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 4rem 0;">
                    <i class="fa-solid fa-receipt" style="font-size: 2.5rem; margin-bottom: 1rem; display: block;"></i>
                    <h4>No Records Located</h4>
                    <p style="font-size: 0.85rem; margin-top: 0.25rem;">Adjust search filters or checkouts to compile lists.</p>
                </td>
            </tr>
        `;
        document.getElementById("logs-pagination").innerHTML = "";
        return;
    }

    paginatedItems.forEach(log => {
        const tr = document.createElement("tr");
        const statusClass = log.status === "Issued" ? "badge-warning" : "badge-success";
        
        tr.innerHTML = `
            <td>
                <div style="font-weight: 600; color: var(--text-primary);">${log.recipientName}</div>
                <div style="font-size: 0.75rem; color: var(--text-muted);">${log.recipientId} | ${log.department}</div>
            </td>
            <td><span class="badge ${log.recipientType === 'Student' ? 'badge-info' : 'badge-success'}">${log.recipientType}</span></td>
            <td>
                <strong>${log.componentName}</strong>
                <div style="font-size: 0.75rem; color: var(--text-muted);">${log.notes}</div>
            </td>
            <td style="font-size: 0.8rem; font-family: monospace;">${formatDate(log.issueTime)}</td>
            <td style="font-size: 0.8rem; font-family: monospace;">${formatDate(log.returnTime)}</td>
            <td>${log.issuedBy}</td>
            <td><span class="badge ${statusClass}">${log.status}</span></td>
        `;
        tbody.appendChild(tr);
    });

    renderLogsPagination(totalPages);
}

function renderLogsPagination(totalPages) {
    const container = document.getElementById("logs-pagination");
    container.innerHTML = "";

    if (totalPages <= 1) return;

    // Previous Page Button
    const prevBtn = document.createElement("button");
    prevBtn.className = "page-btn";
    prevBtn.innerHTML = `<i class="fa-solid fa-angle-left"></i>`;
    prevBtn.disabled = state.pagination.currentPage === 1;
    prevBtn.onclick = () => {
        if (state.pagination.currentPage > 1) {
            state.pagination.currentPage -= 1;
            renderLogs();
        }
    };
    container.appendChild(prevBtn);

    // Numbered buttons
    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement("button");
        btn.className = `page-btn ${state.pagination.currentPage === i ? 'active' : ''}`;
        btn.innerText = i;
        btn.onclick = () => {
            state.pagination.currentPage = i;
            renderLogs();
        };
        container.appendChild(btn);
    }

    // Next Page Button
    const nextBtn = document.createElement("button");
    nextBtn.className = "page-btn";
    nextBtn.innerHTML = `<i class="fa-solid fa-angle-right"></i>`;
    nextBtn.disabled = state.pagination.currentPage === totalPages;
    nextBtn.onclick = () => {
        if (state.pagination.currentPage < totalPages) {
            state.pagination.currentPage += 1;
            renderLogs();
        }
    };
    container.appendChild(nextBtn);
}

function filterLogs() {
    state.pagination.currentPage = 1; // reset page bounds on filters
    renderLogs();
}

function clearAllLogsPrompt() {
    if (confirm("WARNING: This will erase all transaction logs on this machine. Are you sure you want to proceed?")) {
        state.logs = [];
        state.inventory.forEach(c => {
            c.availableQty = c.totalQty;
        });

        saveStateToStorage();
        showToast("Ledger Cleared", "All transaction history deleted.", "warning");
        renderLogs();
        renderDashboard();
        populateComponentSuggestions();
    }
}

// --------------------------------------------------------------------------
// 13. EXCEL HUB: EXPORTING PIPELINES (SheetJS)
// --------------------------------------------------------------------------

function exportDataToExcel() {
    try {
        if (typeof XLSX === "undefined") {
            showToast("Library Error", "SheetJS Excel library failed to load. Please verify your internet connection.", "error");
            return;
        }

        // 1. Structure Transaction Logs Data
        const formattedLogs = state.logs.map(log => {
            return {
                "Transaction Reference ID": log.id,
                "Status": log.status,
                "Hardware Component ID": log.componentId,
                "Component Name": log.componentName,
                "Borrower Category": log.recipientType,
                "Borrower Name": log.recipientName,
                "Borrower ID (Roll/Emp)": log.recipientId,
                "Academic Department": log.department,
                "Semester / Designation": log.extraValue,
                "Email Address": log.email,
                "Phone Connection": log.phone,
                "Issuing Instructor": log.issuedBy,
                "Issue Date Stamp": formatDate(log.issueTime),
                "Return Date Stamp": formatDate(log.returnTime),
                "Special Remarks": log.notes
            };
        });

        // 2. Structure Inventory Levels
        const formattedInventory = state.inventory.map(item => {
            return {
                "Component ID": item.id,
                "Component Name": item.name,
                "Category Class": item.category,
                "Lab Storage Location": item.location,
                "Total Stock Owned": item.totalQty,
                "Active Stock Available": item.availableQty,
                "Checked Out Stock": item.totalQty - item.availableQty
            };
        });

        // Create Excel sheets
        const wb = XLSX.utils.book_new();
        const wsLogs = XLSX.utils.json_to_sheet(formattedLogs);
        const wsInventory = XLSX.utils.json_to_sheet(formattedInventory);

        // Adjust column widths
        const logsColWidths = [
            { wch: 18 }, // Txn ID
            { wch: 12 }, // Status
            { wch: 18 }, // Component ID
            { wch: 28 }, // Name
            { wch: 15 }, // Recipient Type
            { wch: 20 }, // Recipient Name
            { wch: 18 }, // Recipient ID
            { wch: 25 }, // Department
            { wch: 20 }, // Extra Info
            { wch: 28 }, // Email
            { wch: 18 }, // Phone
            { wch: 20 }, // Instructor
            { wch: 22 }, // Issue Time
            { wch: 22 }, // Return Time
            { wch: 30 }  // Remarks
        ];
        wsLogs["!cols"] = logsColWidths;

        const invColWidths = [
            { wch: 15 }, // ID
            { wch: 28 }, // Name
            { wch: 18 }, // Category
            { wch: 22 }, // Location
            { wch: 15 }, // Total
            { wch: 15 }, // Available
            { wch: 15 }  // Borrowed
        ];
        wsInventory["!cols"] = invColWidths;

        XLSX.utils.book_append_sheet(wb, wsLogs, "CARR Transaction Logs");
        XLSX.utils.book_append_sheet(wb, wsInventory, "CARR Inventory status");

        const timestamp = new Date().toISOString().slice(0, 10);
        const fileName = `carr_lab_logbook_${timestamp}.xlsx`;
        XLSX.writeFile(wb, fileName);

        showToast("Export Completed", `Logbooks downloaded: ${fileName}`, "success");
    } catch (e) {
        console.error("Export failure:", e);
        showToast("Export Failed", "Could not compile logs into Excel.", "error");
    }
}

// --------------------------------------------------------------------------
// 14. EXCEL HUB: IMPORTING & DB RESTORATION
// --------------------------------------------------------------------------

function handleExcelImport(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: "array" });

            // 1. Restore Inventory Status
            const sheetInvName = workbook.SheetNames.find(n => n.toLowerCase().includes("inventory"));
            let importedInventory = [];

            if (sheetInvName) {
                const sheetInv = workbook.Sheets[sheetInvName];
                const rawInv = XLSX.utils.sheet_to_json(sheetInv);
                
                importedInventory = rawInv.map(row => {
                    return {
                        id: row["Component ID"] || row["Hardware Component ID"] || "COMP-" + Math.floor(100 + Math.random() * 900),
                        name: row["Component Name"] || "Unnamed Component",
                        category: row["Category Class"] || row["Category"] || "Miscellaneous",
                        location: row["Lab Storage Location"] || row["Location"] || "Main Cabinet",
                        totalQty: parseInt(row["Total Stock Owned"] || row["Total Stock"] || row["Total Quantity"] || 0, 10),
                        availableQty: parseInt(row["Active Stock Available"] || row["Available Stock"] || row["Available Quantity"] || 0, 10)
                    };
                });
            }

            // 2. Restore Transaction Logs
            const sheetLogsName = workbook.SheetNames.find(n => n.toLowerCase().includes("log") || n.toLowerCase().includes("transaction"));
            let importedLogs = [];

            if (sheetLogsName) {
                const sheetLogs = workbook.Sheets[sheetLogsName];
                const rawLogs = XLSX.utils.sheet_to_json(sheetLogs);

                importedLogs = rawLogs.map(row => {
                    let rawIssueTime = row["Issue Date Stamp"] || row["Issue Time"] || new Date().toISOString();
                    let rawReturnTime = row["Return Date Stamp"] || row["Return Time"] || null;

                    if (rawIssueTime && !rawIssueTime.includes("T")) {
                        rawIssueTime = new Date(rawIssueTime).toISOString();
                    }
                    if (rawReturnTime && !rawReturnTime.includes("T") && rawReturnTime !== "-") {
                        rawReturnTime = new Date(rawReturnTime).toISOString();
                    } else if (rawReturnTime === "-") {
                        rawReturnTime = null;
                    }

                    return {
                        id: row["Transaction Reference ID"] || row["Log ID"] || "TXN-" + Math.floor(1000 + Math.random() * 9000),
                        componentId: row["Hardware Component ID"] || row["Component ID"] || "COMP-UNKNOWN",
                        componentName: row["Component Name"] || "Unknown Component",
                        recipientType: row["Borrower Category"] || row["Recipient Type"] || "Student",
                        recipientName: row["Borrower Name"] || row["Recipient Name"] || "Anonymous",
                        recipientId: row["Borrower ID (Roll/Emp)"] || row["Recipient ID"] || "N/A",
                        department: row["Academic Department"] || row["Department"] || "N/A",
                        extraValue: row["Semester / Designation"] || row["Designation"] || row["Semester"] || "N/A",
                        email: row["Email Address"] || row["Email"] || "",
                        phone: row["Phone Connection"] || row["Phone Number"] || "",
                        issuedBy: row["Issuing Instructor"] || row["Instructor"] || "System Admin",
                        issueTime: rawIssueTime,
                        returnTime: rawReturnTime,
                        status: row["Status"] || (rawReturnTime ? "Returned" : "Issued"),
                        notes: row["Special Remarks"] || row["Notes"] || ""
                    };
                });
            }

            if (importedInventory.length === 0 && importedLogs.length === 0) {
                showToast("Import Refused", "Uploaded Excel does not contain compatible worksheets.", "error");
                return;
            }

            if (importedInventory.length > 0) {
                state.inventory = importedInventory;
            }
            if (importedLogs.length > 0) {
                state.logs = importedLogs;
            }

            saveStateToStorage();
            showToast("Database Restored", `Recovered ${state.inventory.length} components and ${state.logs.length} logs from Excel.`, "success");
            
            // Re-render
            navigateToView("dashboard");
            document.getElementById("excel-import-file").value = "";
            populateComponentSuggestions();
        } catch (err) {
            console.error("Parsing failed:", err);
            showToast("Import Failed", "Failed to parse Excel spreadsheet.", "error");
        }
    };
    reader.readAsArrayBuffer(file);
}
