document.addEventListener("DOMContentLoaded", () => {

    const addCustomerBtn = document.getElementById("addCustomerBtn");
    const customerModal = document.getElementById("customerModal");
    const customerForm = document.getElementById("customerForm");
    const closeCustomerModal = document.getElementById("closeCustomerModal");
    const cancelCustomerForm = document.getElementById("cancelCustomerForm");

    const customerName = document.getElementById("customerName");
    const customerPhone = document.getElementById("customerPhone");
    const customerEmail = document.getElementById("customerEmail");
    const customerType = document.getElementById("customerType");
    const customerAddress = document.getElementById("customerAddress");
    const customerNotes = document.getElementById("customerNotes");
    const customerStatus = document.getElementById("customerStatus");

    const customerSearch = document.getElementById("customerSearch");
    const customerStatusFilter = document.getElementById("customerStatusFilter");
    const customersTableBody = document.getElementById("customersTableBody");
    const customerHistoryContent = document.getElementById("customerHistoryContent");

    const totalCustomers = document.getElementById("totalCustomers");
    const activeCustomers = document.getElementById("activeCustomers");
    const newCustomers = document.getElementById("newCustomers");

    let editingCustomerId = null;

    function getCustomers() {
        const customers = Storage.get(STORAGE_KEYS.customers);
        return Array.isArray(customers) ? customers : [];
    }

    function saveCustomers(customers) {
        return Storage.save(STORAGE_KEYS.customers, customers);
    }

    function getCustomerPurchaseStats(customer) {

    const sales = Storage.get(STORAGE_KEYS.sales);

    const customerSales = sales.filter(sale =>
        sale.customer === customer.name
    );

    const totalSpent = customerSales.reduce((total, sale) => {
        return total + (Number(sale.totalAmount) || 0);
    }, 0);

    const lastPurchase = customerSales.length > 0
        ? customerSales.reduce((latest, sale) =>
            new Date(sale.date) > new Date(latest.date)
                ? sale
                : latest
        )
        : null;

    return {
        totalSpent,
        purchaseCount: customerSales.length,
        lastPurchaseDate: lastPurchase
            ? new Date(lastPurchase.date).toLocaleDateString()
            : "No purchases"
    };
}

    function formatMoney(amount) {
        const settings = Storage.get(STORAGE_KEYS.settings);
        const currency = settings.currency || "NGN";
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: currency
        }).format(Number(amount) || 0);
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    }

    function updateCustomerStatistics() {
        const customers = getCustomers();

        const activeCount = customers.filter(customer =>
            customer.status === "active"
        ).length;

        const now = new Date();

        const newCount = customers.filter(customer => {
            const dateAdded = new Date(customer.dateAdded);

            return (
                dateAdded.getMonth() === now.getMonth() &&
                dateAdded.getFullYear() === now.getFullYear()
            );
        }).length;

        totalCustomers.textContent = customers.length;
        activeCustomers.textContent = activeCount;
        newCustomers.textContent = newCount;
    }

    function displayCustomerHistory(customer) {

    const sales = Storage.get(STORAGE_KEYS.sales);

    const customerSales = sales
        .filter(sale => sale.customer === customer.name)
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    const customerHistoryModal = document.getElementById("customerHistoryModal");
    const customerHistoryTitle = document.getElementById("customerHistoryTitle");
    const customerHistoryContent = document.getElementById("customerHistoryContent");

    customerHistoryTitle.textContent = `${customer.name} - Purchase History`;

    if (customerSales.length === 0) {

        customerHistoryContent.innerHTML = `
            <p>This customer has no purchase history yet.</p>
        `;

    } else {

        customerHistoryContent.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Receipt</th>
                        <th>Date</th>
                        <th>Payment Method</th>
                        <th>Items</th>
                        <th>Total Paid</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>
                    ${customerSales.map(sale => `
                        <tr>
                            <td>${escapeHTML(sale.id)}</td>
                            <td>${new Date(sale.date).toLocaleDateString()}</td>
                            <td>${escapeHTML(sale.paymentMethod)}</td>
                            <td>${sale.items.reduce((total, item) => total + Number(item.quantity || 0), 0)}</td>
                            <td>${formatMoney(sale.totalAmount)}</td>
                            <td>
                            <button class="view-customer-receipt-btn" data-sale-id="${escapeHTML(sale.id)}">
                            View Receipt 
                            </button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        `;
    }

    customerHistoryModal.style.display = "flex";
}

function displayCustomerProfile(customer) {

    const stats = getCustomerPurchaseStats(customer);

    const customerProfileModal = document.getElementById("customerProfileModal");
    const customerProfileTitle = document.getElementById("customerProfileTitle");
    const customerProfileContent = document.getElementById("customerProfileContent");

    customerProfileTitle.textContent = `${customer.name} - Customer Profile`;

    customerProfileContent.innerHTML = `
        <div class="customer-profile-section">

            <h3>Contact Information</h3>

            <div class="customer-profile-grid">

                <div class="customer-profile-item">
                    <span>Customer Name</span>
                    <strong>${escapeHTML(customer.name)}</strong>
                </div>

                <div class="customer-profile-item">
                    <span>Phone Number</span>
                    <strong>${escapeHTML(customer.phone)}</strong>
                </div>

                <div class="customer-profile-item">
                    <span>Email Address</span>
                    <strong>${escapeHTML(customer.email || "Not provided")}</strong>
                </div>

                <div class="customer-profile-item">
                    <span>Address</span>
                    <strong>${escapeHTML(customer.address || "Not provided")}</strong>
                </div>

            </div>

        </div>

        <div class="customer-profile-section">

            <h3>Customer Information</h3>

            <div class="customer-profile-grid">

                <div class="customer-profile-item">
                    <span>Customer Type</span>
                    <strong>${escapeHTML(customer.type)}</strong>
                </div>

                <div class="customer-profile-item">
                    <span>Account Status</span>
                    <strong>${escapeHTML(customer.status)}</strong>
                </div>

                <div class="customer-profile-item">
                    <span>Date Registered</span>
                    <strong>${new Date(customer.dateAdded).toLocaleDateString()}</strong>
                </div>

                <div class="customer-profile-item">
                    <span>Customer Notes</span>
                    <strong>${escapeHTML(customer.notes || "No notes")}</strong>
                </div>

            </div>

        </div>

        <div class="customer-profile-section">

            <h3>Purchase Overview</h3>

            <div class="customer-profile-grid">

                <div class="customer-profile-item">
                    <span>Total Amount Spent</span>
                    <strong>${formatMoney(stats.totalSpent)}</strong>
                </div>

                <div class="customer-profile-item">
                    <span>Total Purchases</span>
                    <strong>${stats.purchaseCount}</strong>
                </div>

                <div class="customer-profile-item">
                    <span>Last Purchase</span>
                    <strong>${escapeHTML(stats.lastPurchaseDate)}</strong>
                </div>

            </div>

        </div>
    `;

    customerProfileModal.style.display = "flex";
}

function displayCustomerReceipt(saleId) {
    const sales = Storage.get(STORAGE_KEYS.sales);
    const sale = Array.isArray(sales)
    ? sales.find(item => item.id === saleId)
    : null;

    if (!sale) {
        alert("Receipt not found.");
        return;
    }

    const customerReceiptModal = document.getElementById("customerReceiptModal");
    const customerReceiptTitle = document.getElementById("customerReceiptTitle");
    const customerReceiptContent = document.getElementById("customerReceiptContent");

    customerReceiptTitle.textContent = "Sale Receipt";

    const itemsHTML = sale.items.map(item => {
        const itemName = item.name || item.productName || "Product";
        const quantity = Number(item.quantity) || 0;
        const price = Number(item.sellingPrice) || 0;
        const lineTotal = Number(item.lineTotal) || quantity * price;

        return `
            <tr>
                <td>${escapeHTML(itemName)}</td>
                <td>${quantity}</td>
                <td>${formatMoney(price)}</td>
                <td>${formatMoney(lineTotal)}</td>
            </tr>
        `;
    }).join("");

    customerReceiptContent.innerHTML = `
        <div class="customer-receipt-section">
            <h3>Inventra Receipt</h3>

            <p><strong>Receipt ID:</strong> ${escapeHTML(sale.id)}</p>
            <p><strong>Customer:</strong> ${escapeHTML(sale.customer || "Walk-in Customer")}</p>
            <p><strong>Date:</strong> ${new Date(sale.date).toLocaleString()}</p>
            <p><strong>Payment Method:</strong> ${escapeHTML(sale.paymentMethod || "N/A")}</p>

            <table class="customer-receipt-table">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Total</th>
                    </tr>
                </thead>

                <tbody>
                    ${itemsHTML}
                </tbody>
            </table>

            <div class="customer-receipt-total">
                Subtotal: ${formatMoney(sale.subtotal)}<br>
                Discount: ${formatMoney(sale.discount || 0)}<br>
                Total Paid: ${formatMoney(sale.totalAmount)}
            </div>
        </div>
    `;
    
    const customerHistoryModal = document.getElementById("customerHistoryModal");
    customerHistoryModal.style.display = "none";
    customerReceiptModal.style.display = "flex";
}


    function displayCustomers() {
        const customers = getCustomers();

        

        const searchTerm = customerSearch.value.trim().toLowerCase();
        const statusFilter = customerStatusFilter.value;

        const filteredCustomers = customers.filter(customer => {

            const matchesSearch =
                String(customer.name || "").toLowerCase().includes(searchTerm) ||
                String(customer.phone || "").toLowerCase().includes(searchTerm) ||
                String(customer.email || "").toLowerCase().includes(searchTerm);

            const matchesStatus =
                statusFilter === "all" ||
                customer.status === statusFilter;

            return matchesSearch && matchesStatus;
        });

        if (filteredCustomers.length === 0) {
            customersTableBody.innerHTML = `
                <tr>
                    <td colspan="10">No customers found.</td>
                </tr>
            `;
            return;
        }
        customersTableBody.innerHTML = filteredCustomers.map(customer => {

    const stats = getCustomerPurchaseStats(customer);

    return `
        <tr>
            <td>${escapeHTML(customer.name)}</td>
            <td>${escapeHTML(customer.phone)}</td>
            <td>${escapeHTML(customer.email || "—")}</td>
            <td>${escapeHTML(customer.type)}</td>
            <td>${new Date(customer.dateAdded).toLocaleDateString()}</td>
            <td>${formatMoney(stats.totalSpent)}</td>
            <td>${stats.purchaseCount}</td>
            <td>${escapeHTML(stats.lastPurchaseDate)}</td>
            <td>
                <span class="status-badge ${customer.status}">
                    ${escapeHTML(customer.status)}
                </span>
            </td>
            <td>
                <button class="edit-customer-btn" data-id="${escapeHTML(customer.id)}">
                    Edit
                </button>

                <button class="delete-customer-btn" data-id="${escapeHTML(customer.id)}">
                    Delete
                </button>
                <button class="view-customer-history-btn" data-id="${escapeHTML(customer.id)}">
                View History
                </button>
                <button class="view-customer-profile-btn" data-id="${escapeHTML(customer.id)}">
                View Profile 
                </button>
            </td>
        </tr>
    `;
}).join("");
       
    }

    function openCustomerModal(customer = null) {
        customerForm.reset();

        editingCustomerId = customer ? customer.id : null;

        document.getElementById("customerModalTitle").textContent =
            customer ? "Edit Customer" : "Add Customer";

        if (customer) {
            customerName.value = customer.name || "";
            customerPhone.value = customer.phone || "";
            customerEmail.value = customer.email || "";
            customerType.value = customer.type || "Retail";
            customerAddress.value = customer.address || "";
            customerNotes.value = customer.notes || "";
            customerStatus.value = customer.status || "active";
        }

        customerModal.style.display = "flex";
    }

    function closeModal() {
        customerModal.style.display = "none";
        customerForm.reset();
        editingCustomerId = null;
    }

    addCustomerBtn.addEventListener("click", () => {
        openCustomerModal();
    });

    closeCustomerModal.addEventListener("click", closeModal);
    cancelCustomerForm.addEventListener("click", closeModal);

    customerForm.addEventListener("submit", event => {
        event.preventDefault();

        const customers = getCustomers();

        const phone = customerPhone.value.trim();

        const duplicatePhone = customers.some(customer =>
            customer.phone === phone &&
            customer.id !== editingCustomerId
        );

        if (duplicatePhone) {
            alert("This phone number already belongs to another customer.");
            return;
        }

        const customerData = {
            id: editingCustomerId || crypto.randomUUID(),
            name: customerName.value.trim(),
            phone,
            email: customerEmail.value.trim(),
            type: customerType.value,
            address: customerAddress.value.trim(),
            notes: customerNotes.value.trim(),
            status: customerStatus.value,
            dateAdded: editingCustomerId
                ? customers.find(customer => customer.id === editingCustomerId).dateAdded
                : new Date().toISOString()
        };

        const updatedCustomers = editingCustomerId
            ? customers.map(customer =>
                customer.id === editingCustomerId ? customerData : customer
            )
            : [...customers, customerData];

        if (!saveCustomers(updatedCustomers)) {
            alert("Unable to save customer. Please try again.");
            return;
        }

        closeModal();
        displayCustomers();
        updateCustomerStatistics();

        alert(editingCustomerId ? "Customer updated successfully!" : "Customer added successfully!");
    });

    customersTableBody.addEventListener("click", event => {

        const editButton = event.target.closest(".edit-customer-btn");
        const deleteButton = event.target.closest(".delete-customer-btn");

        if (editButton) {
            const customer = getCustomers().find(customer =>
                customer.id === editButton.dataset.id
            );

            if (customer) {
                openCustomerModal(customer);
            }
        }

        if (deleteButton) {
            const customerId = deleteButton.dataset.id;

            if (confirm("Are you sure you want to delete this customer?")) {
                const updatedCustomers = getCustomers().filter(customer =>
                    customer.id !== customerId
                );

                if (saveCustomers(updatedCustomers)) {
                    displayCustomers();
                    updateCustomerStatistics();
                }
            }
        }
        const historyButton = event.target.closest(".view-customer-history-btn");
        if (historyButton) {
            const customer = getCustomers().find(customer => 
                customer.id === historyButton.dataset.id
            );
            if (customer) {
                displayCustomerHistory(customer);
            }
        }
        const profileButton = event.target.closest(".view-customer-profile-btn");
        if (profileButton) {
            const customer = getCustomers().find(customer =>
                customer.id === profileButton.dataset.id
            );
            if (customer) {
                displayCustomerProfile(customer);
            }
        }
    });

    customerSearch.addEventListener("input", displayCustomers);
    customerStatusFilter.addEventListener("change", displayCustomers);

    const customerHistoryModal = document.getElementById("customerHistoryModal");
    const closeCustomerHistory= document.getElementById("closeCustomerHistory");
    const closeCustomerHistoryBtn = document.getElementById("closeCustomerHistoryBtn");
    const customerProfileModal = document.getElementById("customerProfileModal");
    const closeCustomerProfile = document.getElementById("closeCustomerProfile");
    const closeCustomerProfileBtn = document.getElementById("closeCustomerProfileBtn");

    closeCustomerHistory.addEventListener("click", () => {
        customerHistoryModal.style.display = "none";
    });
    closeCustomerHistoryBtn.addEventListener("click", () => {
        customerHistoryModal.style.display = "none";
    });
    closeCustomerProfile.addEventListener("click", () => {
        customerProfileModal.style.display = "none";
    });
    closeCustomerProfileBtn.addEventListener("click", () => {
        customerProfileModal.style.display = "none";
    });

    customerHistoryContent.addEventListener("click", (event) => {
        const receiptButton = event.target.closest(".view-customer-receipt-btn");
        if (receiptButton) {
            const saleId = receiptButton.dataset.saleId;
            displayCustomerReceipt(saleId);
        }
    });

    const customerReceiptModal = document.getElementById("customerReceiptModal");
const closeCustomerReceipt = document.getElementById("closeCustomerReceipt");
const closeCustomerReceiptBtn = document.getElementById("closeCustomerReceiptBtn");

closeCustomerReceipt.addEventListener("click", () => {
    customerReceiptModal.style.display = "none";
});

closeCustomerReceiptBtn.addEventListener("click", () => {
    customerReceiptModal.style.display = "none";
});

document.getElementById("printCustomerReceiptBtn").addEventListener("click", () => {

    const receiptContent = document.getElementById("customerReceiptContent").innerHTML;

    const printWindow = window.open("", "_blank", "width=800,height=600");

    if (!printWindow) {
        alert("Please allow pop-ups to print the receipt.");
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Inventra Sale Receipt</title>

            <style>
                * {
                    box-sizing: border-box;
                }

                body {
                    font-family: Arial, sans-serif;
                    background: white;
                    color: #222;
                    margin: 0;
                    padding: 20px;
                }

                .customer-receipt-section {
                    width: 100%;
                    max-width: 650px;
                    margin: 0 auto;
                    padding: 0;
                    border: none;
                    background: white;
                }

                h3 {
                    text-align: center;
                    font-size: 24px;
                    margin-bottom: 25px;
                }

                p {
                    font-size: 14px;
                    margin: 10px 0;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 20px;
                }

                th, td {
                    border-bottom: 1px solid #ddd;
                    padding: 10px 6px;
                    text-align: left;
                    font-size: 12px;
                }

                th {
                    background: #f3f4f6;
                }

                .customer-receipt-total {
                    text-align: right;
                    margin-top: 20px;
                    line-height: 1.8;
                    font-size: 14px;
                    font-weight: bold;
                    color: #222;
                }

                @page {
                    size: A4 portrait;
                    margin: 15mm;
                }

                @media print {
                    body {
                        padding: 0;
                    }

                    .customer-receipt-section {
                        page-break-inside: avoid;
                    }

                    table, tr {
                        page-break-inside: avoid;
                    }
                }
            </style>
        </head>

        <body>
            ${receiptContent}
        </body>
        </html>
    `);

    printWindow.document.close();

    printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
    };

});


    customerModal.style.display = "none";

    displayCustomers();
    updateCustomerStatistics();

});