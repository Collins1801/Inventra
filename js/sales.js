document.addEventListener("DOMContentLoaded", () => {

    const posProductGrid = document.getElementById("posProductGrid");
    const posProductSearch = document.getElementById("posProductSearch");
    const posCategoryFilter = document.getElementById("posCategoryFilter");

    const cartItems = document.getElementById("cartItems");
    const cartItemCount = document.getElementById("cartItemCount");
    const cartSubtotal = document.getElementById("cartSubtotal");
    const cartDiscount = document.getElementById("cartDiscount");
    const cartDiscountInput = document.getElementById("cartDiscountInput");
    const cartTotal = document.getElementById("cartTotal");

    const clearCartBtn = document.getElementById("clearCartBtn");
    const completeSaleBtn = document.getElementById("completeSaleBtn");

    const salesSearch = document.getElementById('salesSearch');
    const salesPaymentFilter = document.getElementById("salesPaymentFilter");
    const salesTableBody = document.getElementById("salesTableBody");
    const exportSalesBtn = document.getElementById("exportSalesBtn");
    
    const salesStartDate = document.getElementById("salesStartDate");
    const salesEndDate = document.getElementById("salesEndDate");
    const applySalesDateFilter = document.getElementById("applySalesDateFilter");
    const resetSalesDateFilter = document.getElementById("resetSalesDateFilter");

    const saleDetailsModal = document.getElementById("saleDetailsModal");
    const saleDetailsContent = document.getElementById("saleDetailsContent");
    saleDetailsModal.style.display = "none";
    const closeSaleDetails = document.getElementById("closeSaleDetails");
    const closeSaleDetailsBtn = document.getElementById("closeSaleDetailsBtn");
    const printSaleReceiptBtn = document.getElementById("printSaleReceiptBtn");

    let cart = [];
    let currentSalesPage = 1;
    const salesPerPage = 10;

    // LOAD PRODUCTS

    function getProducts() {
        const products = Storage.get(STORAGE_KEYS.products);
        return Array.isArray(products) ? products : [];
    }

    function loadSalesCustomers() {
        const customers = Storage.get(STORAGE_KEYS.customers);

        saleCustomer.innerHTML = `
        <option value="Walk-in Customer">Walk-in Customer</option>
        `;

        customers
        .filter(customer => customer.status === "active")
        .forEach(customer => {
            const option = document.createElement("option");

            option.value = customer.name;
            option.textContent = customer.name;
            saleCustomer.appendChild(option);
        });
    }

    function getCurrency() {
        const settings = Storage.get(STORAGE_KEYS.settings);

        return settings &&
            typeof settings === "object" &&
            !Array.isArray(settings) &&
            settings.currency
                ? settings.currency
                : "NGN";
    }

    function formatMoney(amount) {
        const currency = getCurrency();

        try {
            return new Intl.NumberFormat("en-NG", {
                style: "currency",
                currency: currency
            }).format(Number(amount) || 0);
        } catch (error) {
            return `${currency} ${(Number(amount) || 0).toFixed(2)}`;
        }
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

    // CATEGORY FILTER

    function updateCategoryFilter(products) {
        const selectedCategory = posCategoryFilter.value;

        const categories = [
            ...new Set(
                products
                    .map(product => product.category)
                    .filter(Boolean)
            )
        ];

        posCategoryFilter.innerHTML = `
            <option value="all">All Categories</option>

            ${categories.map(category => `
                <option value="${escapeHTML(category)}">
                    ${escapeHTML(category)}
                </option>
            `).join("")}
        `;

        if (categories.includes(selectedCategory)) {
            posCategoryFilter.value = selectedCategory;
        }
    }

    // DISPLAY PRODUCTS

    function displayPOSProducts() {
        const products = getProducts();

        const searchTerm = posProductSearch.value
            .trim()
            .toLowerCase();

        const selectedCategory = posCategoryFilter.value;

        const filteredProducts = products.filter(product => {
            const productName = String(product.name || "").toLowerCase();
            const productSKU = String(product.sku || "").toLowerCase();

            const matchesSearch =
                productName.includes(searchTerm) ||
                productSKU.includes(searchTerm);

            const matchesCategory =
                selectedCategory === "all" ||
                product.category === selectedCategory;

            const availableStock = Number(product.stockQuantity) || 0;

            return matchesSearch &&
                matchesCategory &&
                availableStock > 0 &&
                product.isActive !== false;
        });

        if (filteredProducts.length === 0) {
            posProductGrid.innerHTML = `
                <div class="empty-state">
                    <p>No available products found.</p>
                </div>
            `;
            return;
        }

        posProductGrid.innerHTML = filteredProducts.map(product => `
            <div class="pos-product-card">

                <h3>${escapeHTML(product.name)}</h3>

                <p>SKU: ${escapeHTML(product.sku || "N/A")}</p>

                <p>Available Stock: ${Number(product.stockQuantity) || 0}</p>

                <strong>${formatMoney(product.sellingPrice)}</strong>

                <button
                    type="button"
                    class="add-to-cart-btn"
                    data-product-id="${escapeHTML(product.id)}"
                >
                    Add to Cart
                </button>

            </div>
        `).join("");
    }

    // ADD PRODUCT TO CART

    function addToCart(productId) {
        const products = getProducts();

        const product = products.find(item =>
            String(item.id) === String(productId)
        );

        if (!product) {
            alert("Product could not be found.");
            return;
        }

        const availableStock = Number(product.stockQuantity) || 0;

        if (availableStock <= 0) {
            alert("This product is out of stock.");
            return;
        }

        const existingItem = cart.find(item =>
            String(item.productId) === String(productId)
        );

        if (existingItem) {

            if (existingItem.quantity >= availableStock) {
                alert("You cannot add more than the available stock.");
                return;
            }

            existingItem.quantity++;

        } else {

            cart.push({
                productId: product.id,
                name: product.name,
                sku: product.sku,
                price: Number(product.sellingPrice) || 0,
                quantity: 1,
                availableStock: availableStock
            });

        }

        displayCart();
    }

    // DISPLAY CART

    function displayCart() {

        if (cart.length === 0) {
            cartItems.innerHTML = `
                <div class="empty-state">
                    <p>Your cart is empty.</p>
                </div>
            `;
        } else {

            cartItems.innerHTML = cart.map(item => `
                <div class="cart-item">

                    <div class="cart-item-details">

                        <h4>${escapeHTML(item.name)}</h4>

                        <p>${formatMoney(item.price)} each</p>

                        <div class="cart-quantity-controls">

                            <button
                                type="button"
                                class="quantity-btn decrease-quantity"
                                data-product-id="${escapeHTML(item.productId)}"
                            >−</button>

                            <span>${item.quantity}</span>

                            <button
                                type="button"
                                class="quantity-btn increase-quantity"
                                data-product-id="${escapeHTML(item.productId)}"
                            >+</button>

                        </div>

                    </div>

                    <div class="cart-item-actions">

                        <strong>
                            ${formatMoney(item.price * item.quantity)}
                        </strong>

                        <button
                            type="button"
                            class="remove-cart-item"
                            data-product-id="${escapeHTML(item.productId)}"
                        >
                            Remove
                        </button>

                    </div>

                </div>
            `).join("");

        }

        updateCartSummary();
    }

    // UPDATE CART TOTALS

    function updateCartSummary() {

        const totalQuantity = cart.reduce((total, item) => {
            return total + item.quantity;
        }, 0);

        const subtotal = cart.reduce((total, item) => {
            return total + (item.price * item.quantity);
        }, 0);

        let discount = Number(cartDiscountInput.value) || 0;

        // Prevent negative discounts and discounts above the subtotal.
        discount = Math.max(0, Math.min(discount, subtotal));

        const total = subtotal - discount;

        cartItemCount.textContent =
            `${totalQuantity} ${totalQuantity === 1 ? "item" : "items"}`;

        cartSubtotal.textContent = formatMoney(subtotal);
        cartDiscount.textContent = formatMoney(discount);
        cartTotal.textContent = formatMoney(total);
    }

    function updatePaymentSummary() {
        const sales = Storage.get(STORAGE_KEYS.sales);
        const records = Array.isArray(sales) ? sales : [];

        let cashTotal = 0;
        let transferTotal = 0;
        let cardTotal = 0;

        records.forEach(sale => {
            const amount = Number(sale.totalAmount) || 0;
            const method = String(sale.paymentMethod || "").toLowerCase();

            if (method === "cash") {
                cashTotal += amount;
            } else if (method === "bank transfer") {
                transferTotal += amount;
            } else if (method === "card" || method === "pos") {
                cardTotal += amount;
            }
        });

        document.getElementById("cashPaymentTotal").textContent = formatMoney(cashTotal);

        document.getElementById("bankTransferTotal").textContent = formatMoney(transferTotal);

        document.getElementById("cardPaymentTotal").textContent = formatMoney(cardTotal);
    }

    function updateSalesPerformanceChart() {
        const sales = Storage.get(STORAGE_KEYS.sales);
        const records = Array.isArray(sales) ? sales : [];

        const labels = [];
        const dailyRevenue = [];

        // Prepare the last 77 days
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setHours(0, 0, 0, 0);
            date.setDate(date.getDate() - i);

            const dateKey = [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, "0"),
                String(date.getDate()).padStart(2, "0")
            ].join("-");

            labels.push(date.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short"
            }));
            const dailyTotal = records.reduce((total, sale) => {
                const saleDate = new Date(sale.date);

                const saleDateKey = [
                    saleDate.getFullYear(),
                    String(saleDate.getMonth() + 1).padStart(2, "0"),
                    String(saleDate.getDate()).padStart(2, "0")
                ].join("-");
                if (saleDateKey === dateKey) {
                    return total + (Number(sale.totalAmount) || 0);
                }
                return total;
            }, 0);
            dailyRevenue.push(dailyTotal);
        }
        // Draw the chart
        const ctx = document.getElementById("salesPerformanceChart");
        
        if (
            salesPerformanceChart &&
            typeof salesPerformanceChart.destroy === "function"
        ) {
            salesPerformanceChart.destroy();
        }
        salesPerformanceChart = new Chart(ctx, {
            type: "line",
            data: {
                labels: labels,
                datasets: [{
                    label: "Daily Revenue",
                    data: dailyRevenue,
                    borderColor: "#7257F5",
                    backgroundColor: "rgba(114, 87, 245, 0.15)",
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    // CHANGE PRODUCT QUANTITY

    function changeCartQuantity(productId, change) {

        const item = cart.find(cartItem =>
            String(cartItem.productId) === String(productId)
        );

        if (!item) return;

        if (change > 0) {

            const products = getProducts();

            const product = products.find(product =>
                String(product.id) === String(productId)
            );

            const availableStock = product
                ? Number(product.stockQuantity) || 0
                : 0;

            if (item.quantity >= availableStock) {
                alert("You cannot exceed the available stock.");
                return;
            }

            item.quantity++;

        } else {

            item.quantity--;

            if (item.quantity <= 0) {
                cart = cart.filter(cartItem =>
                    String(cartItem.productId) !== String(productId)
                );
            }

        }

        displayCart();
    }

    // REMOVE CART ITEM

    function removeCartItem(productId) {

        cart = cart.filter(item =>
            String(item.productId) !== String(productId)
        );

        displayCart();
    }

    // CLEAR CART

    function clearCart() {

        if (cart.length === 0) {
            return;
        }

        const confirmed = confirm(
            "Are you sure you want to clear the cart?"
        );

        if (!confirmed) return;

        cart = [];
        cartDiscountInput.value = 0;

        displayCart();
    }

    posProductGrid.addEventListener("click", event => {

        const button = event.target.closest(".add-to-cart-btn");

        if (!button) return;

        addToCart(button.dataset.productId);

    });

    cartItems.addEventListener("click", event => {

        const increaseButton = event.target.closest(".increase-quantity");
        const decreaseButton = event.target.closest(".decrease-quantity");
        const removeButton = event.target.closest(".remove-cart-item");

        if (increaseButton) {
            changeCartQuantity(increaseButton.dataset.productId, 1);
        }

        if (decreaseButton) {
            changeCartQuantity(decreaseButton.dataset.productId, -1);
        }

        if (removeButton) {
            removeCartItem(removeButton.dataset.productId);
        }

    });

    clearCartBtn.addEventListener("click", clearCart);


    function processSale() {
    if (cart.length === 0) {
        alert("Your cart is empty. Please add products before completing a sale.");
        return;
    }

    const products = getProducts();
    const sales = Storage.get(STORAGE_KEYS.sales);
    const existingSales = Array.isArray(sales) ? sales : [];

    // Verify that every product still has enough stock.
    for (const item of cart) {
        const product = products.find(
            product => String(product.id) === String(item.productId)
        );

        if (!product || Number(product.stockQuantity) < item.quantity) {
            alert(`Insufficient stock for ${item.name}. Please refresh your cart.`);
            displayPOSProducts();
            return;
        }
    }

    const subtotal = cart.reduce((total, item) => {
        return total + (item.price * item.quantity);
    }, 0);

    let discount = Number(cartDiscountInput.value) || 0;
    discount = Math.max(0, Math.min(discount, subtotal));
    const totalAmount = subtotal - discount;

    const grossProfit = cart.reduce((total, item) => {
        const product = products.find(
            product => String(product.id) === String(item.productId)
        );

        const profit = item.price - (Number(product.costPrice) || 0);

        return total + (profit * item.quantity);
    }, 0);
    
    const actualGrossProfit = grossProfit - discount;
    const saleItems = cart.map(item => {
        const product = products.find(
            product => String(product.id) === String(item.productId)
        );

        return {
            productId: item.productId,
            name: item.name,
            sku: item.sku,
            costPrice: Number(product.costPrice) || 0,
            sellingPrice: item.price,
            quantity: item.quantity,
            lineTotal: item.price * item.quantity,
            lineProfit: (item.price - (Number(product.costPrice) || 0)) * item.quantity
        };
    });

    const sale = {
        id: crypto.randomUUID
            ? crypto.randomUUID()
            : `SALE-${Date.now()}`,
        date: new Date().toISOString(),
        customer: document.getElementById("saleCustomer").value,
        paymentMethod: document.getElementById("salePaymentMethod").value,
        items: saleItems,
        subtotal,
        discount,
        totalAmount,
        grossProfit: actualGrossProfit,
    };

    // Deduct sold quantities from stock.
    cart.forEach(item => {
        const product = products.find(
            product => String(product.id) === String(item.productId)
        );

        product.stockQuantity =
            Number(product.stockQuantity) - item.quantity;
    });

    // Save updated stock.
    if (!Storage.save(STORAGE_KEYS.products, products)) {
        alert("Unable to update product stock. Sale was not completed.");
        return;
    }

    // Save the transaction.
    if (!Storage.save(STORAGE_KEYS.sales, [...existingSales, sale])) {
        // Restore the original stock if saving the sale fails.
        const originalProducts = getProducts();

        cart.forEach(item => {
            const product = originalProducts.find(
                product => String(product.id) === String(item.productId)
            );

            if (product) {
                product.stockQuantity =
                    Number(product.stockQuantity) + item.quantity;
            }
        });

        Storage.save(STORAGE_KEYS.products, originalProducts);

        alert("Unable to save the sale. Please try again.");
        return;
    }

    updateSalesStatistics();
    updatePaymentSummary();
    updateSalesPerformanceChart()
    displaySalesHistory();
    cart = [];
    cartDiscountInput.value = 0;
    displayCart();
    displayPOSProducts();

    alert(
        `Sale completed successfully!\n\nTotal: ${formatMoney(totalAmount)}`
    );
}

function updateSalesStatistics() {
    const sales = Storage.get(STORAGE_KEYS.sales);
    const records = Array.isArray(sales) ? sales : [];

    const totalRevenue = records.reduce((total, sale) => {
        return total + (Number(sale.totalAmount) || 0);
    }, 0);

    const grossProfit = records.reduce((total, sale) => {
        return total + (Number(sale.grossProfit) || 0);
    }, 0);

    const totalTransactions = records.length;

    const itemsSold = records.reduce((total, sale) => {
        const items = Array.isArray(sale.items) ? sale.items : [];

        return total + items.reduce((itemTotal, item) => {
            return itemTotal + (Number(item.quantity) || 0);
        }, 0);
    }, 0);

    document.getElementById("salesTotalRevenue").textContent =
        formatMoney(totalRevenue);

    document.getElementById("salesGrossProfit").textContent =
        formatMoney(grossProfit);

    document.getElementById("salesTotalTransactions").textContent =
        totalTransactions;

    document.getElementById("salesItemsSold").textContent =
        itemsSold;
}

function displaySalesHistory() {
    const sales = Storage.get(STORAGE_KEYS.sales);
    const records = Array.isArray(sales) ? sales : [];

    const searchTerm = salesSearch.value.toLowerCase().trim();
    const paymentMethod = salesPaymentFilter.value;

    const filteredSales = records.filter(sale => {
        const receipt = String(sale.id || "").toLowerCase();
        const customer = String(sale.customer || "").toLowerCase();
        
        const matchesSearch = receipt.includes(searchTerm) || 
        customer.includes(searchTerm);
        
        const matchesPayment = !paymentMethod || paymentMethod === "all" || sale.paymentMethod === paymentMethod;
        
        const saleDate = new Date(sale.date);
        
        const startDate = salesStartDate.value ? new Date(`${salesStartDate.value}T00:00:00`)
        : null;

        const endDate = salesEndDate.value ? new Date(`${salesEndDate.value}T23:59:59.999`)
        : null;

        const matchesDate = (!startDate || saleDate >= startDate) &&
        (!endDate || saleDate <= endDate);
        return matchesSearch && matchesPayment && matchesDate;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filteredSales.length === 0) {
        salesTableBody.innerHTML = `
        <tr>
        <td colspan="8">No sales recorded yet</td>
        </tr>
        `;
        return;
    }

       const totalSalesPages = Math.ceil(filteredSales.length / salesPerPage);
    if (currentSalesPage > totalSalesPages && totalSalesPages > 0) {
        currentSalesPage = totalSalesPages;
    }
    const startIndex = (currentSalesPage - 1) * salesPerPage;
    const paginatedSales = filteredSales.slice(startIndex, startIndex + salesPerPage);

    salesTableBody.innerHTML = paginatedSales.map(sale => {
        const receiptNumber = String(sale.id).slice(0, 8).toUpperCase();

        const date = new Date(sale.date).toLocaleString();
        const items = Array.isArray(sale.items)
        ? sale.items.reduce((total, item) => {
            return total + 
            (Number(item.quantity) || 0);
        }, 0)
        : 0;
        return `
        <tr>
        <td>${escapeHTML(receiptNumber)}</td>
        <td>${escapeHTML(date)}</td>
        <td>${escapeHTML(sale.customer || "Walk-in Customer")}</td>
        <td>${items}</td>
        <td>${escapeHTML(sale.paymentMethod || "N/A")}</td>
        <td>${formatMoney(sale.totalAmount)}</td>
        <td>${formatMoney(sale.grossProfit)}</td>
        <td>
        <button class="view-sale-btn" data-sale-id="${escapeHTML(sale.id)}">View</button>
       </td>
       </tr>
       `;
    }).join("");

    const salesPageInfo = document.getElementById("salesPageInfo");
    const salesPrevBtn = document.getElementById("salesPrevBtn");
    const salesNextBtn = document.getElementById("salesNextBtn");

    salesPageInfo.textContent = `page ${currentSalesPage} of ${Math.max(totalSalesPages, 1)}`;
    salesPrevBtn.disabled = currentSalesPage === 1;
    salesNextBtn.disabled = currentSalesPage >= totalSalesPages;
}

function exportSalesHistory() {
    const sales = Storage.get(STORAGE_KEYS.sales);
    const records = Array.isArray(sales) ? sales : [];
    if (records.length === 0) {
        alert("There are no sales records to export.");
        return;
    }
    const headers = [
        "Receipt Number",
        "Date",
        "Customer",
        "Payment Method",
        "Items Sold",
        "Subtotal",
        "Discount",
        "Total Amount",
        "Gross Profit"
    ];
    const rows = records.map(sale => {
        const items = Array.isArray(sale.items) ? sale.items : [];
        const itemsSold = items.reduce((total, item) => {
            return total + (Number(item.quantity) || 0);
        }, 0);
        return [
            sale.id,
            new Date(sale.date).toLocaleString(),
            sale.customer || "Walk-in Customer",
            sale.paymentMethod || "N/A",
            itemsSold,
            sale.subtotal,
            sale.discount,
            sale.totalAmount,
            sale.grossProfit
        ];
    });

    const csvContent = [headers, ...rows]
    .map(row => {
        return row.map(value => {
            const safeValue = String(value ?? "").split('"').join('""');
            return '"' + safeValue + '"';
        }).join(",");
    })
    .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Inventra-Slaes-${Date.now()}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
    alert("Sales history exported successfully!");
}

let selectedSaleForPrint = null;
function displaySaleDetails(saleId) {
    const sales = Storage.get(STORAGE_KEYS.sales);
    const records = Array.isArray(sales) ? sales : [];

    const sale = records.find(
        item => String(item.id) === String(saleId)
    );
    if (!sale) {
        alert("Sale record not found.");
        return;
    }
    selectedSaleForPrint = sale;
    const receiptNumber = String(sale.id).toLowerCase();
    const date = new Date(sale.date).toLocaleString();
    const items = Array.isArray(sale.items) ? sale.items : [];
    const itemsHTML = items.map(item => `
        <tr>
        <td>${escapeHTML(item.name)}</td>
        <td>${Number(item.quantity) || 0}</td>
        <td>${formatMoney(item.sellingPrice)}</td>
        <td>${formatMoney(item.lineTotal)}</td>
        </tr>
        `).join("");
        saleDetailsContent.innerHTML = `
        <div class="sale-detail-info">
        <div>
        <span>Receipt Number</span>
        <strong>${escapeHTML(receiptNumber)}</strong>
        </div>
        <div>
        <span>Date</span>
        <strong>${escapeHTML(date)}</strong>
        </div>
        <div>
        <span>Customer</span>
        <strong>${escapeHTML(sale.customer || "Walk-in Customer")}</strong>
        </div>
        <div>
        <span>Payment Method</span>
        <strong>${escapeHTML(sale.paymentMethod || "N/A")}</strong>
        </div>
        </div>
        
        <h3>Products Sold</h3>
        <table class="sale-detail-items">
        <thead>
        <tr>
        <th>Product</th>
        <th>Qty</th>
        <th>Unit Price</th>
        <th>Total</th>
        </tr>
        </thead>
        
        <tbody>
        ${itemsHTML}
        </tbody>
        </table>
        
        <div class="sale-detail-totals">
        <div>
        <span>Subtotal</span>
        <strong>${formatMoney(sale.subtotal)}</strong>
        </div>
        
        <div>
        <span>Discount</span>
        <strong>${formatMoney(sale.discount)}</strong>
        </div>
        
        <div class="sale-grand-total">
        <span>Total Amount</span>
        <strong>${formatMoney(sale.totalAmount)}</strong>
        </div>
        
        <div>
        <span>Gross Profit</span>
        <strong>${formatMoney(sale.grossProfit)}</strong>
        </div>
        `;
        saleDetailsModal.style.display = "flex";
}
function printSaleReceipt() {
    if (!selectedSaleForPrint) {
        alert("No sale selected for printing.");
        return;
    }

    const sale = selectedSaleForPrint;
    const items = Array.isArray(sale.items) ? sale.items : [];

    const receiptWindow = window.open("", "_blank");

    if (!receiptWindow) {
        alert("Please allow pop-ups to print the receipt.");
        return;
    }

    const rows = items.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${Number(item.quantity) || 0}</td>
            <td>${formatMoney(item.sellingPrice)}</td>
            <td>${formatMoney(item.lineTotal)}</td>
        </tr>
    `).join("");

    receiptWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Inventra Receipt</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    max-width: 650px;
                    margin: 30px auto;
                    padding: 20px;
                    color: #222;
                }
                h1, h2 { text-align: center; }
                .meta { margin: 25px 0; line-height: 1.8; }
                table { width: 100%; border-collapse: collapse; }
                th, td {
                    padding: 10px 5px;
                    border-bottom: 1px solid #ddd;
                    text-align: left;
                }
                .totals {
                    margin: 25px 0 0 auto;
                    max-width: 280px;
                    line-height: 2;
                }
                .grand-total {
                    font-size: 18px;
                    font-weight: bold;
                    border-top: 2px solid #222;
                }
                .thanks { text-align: center; margin-top: 35px; }
                @media print {
                    body { margin: 0; }
                }
            </style>
        </head>
        <body>
            <h1>INVENTRA</h1>
            <h2>Sales Receipt</h2>

            <div class="meta">
                <strong>Receipt:</strong> ${escapeHTML(sale.id)}<br>
                <strong>Date:</strong> ${escapeHTML(new Date(sale.date).toLocaleString())}<br>
                <strong>Customer:</strong> ${escapeHTML(sale.customer || "Walk-in Customer")}<br>
                <strong>Payment:</strong> ${escapeHTML(sale.paymentMethod || "N/A")}
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>

            <div class="totals">
                <div>Subtotal: ${formatMoney(sale.subtotal)}</div>
                <div>Discount: ${formatMoney(sale.discount)}</div>
                <div class="grand-total">
                    Total: ${formatMoney(sale.totalAmount)}
                </div>
            </div>

            <p class="thanks">Thank you for your patronage!</p>

            <script>
                window.onload = function() {
                    window.print();
                };
            <\/script>
        </body>
        </html>
    `);

    receiptWindow.document.close();
}

   printSaleReceiptBtn.addEventListener("click", printSaleReceipt);


   completeSaleBtn.addEventListener("click", processSale);
   exportSalesBtn.addEventListener("click", exportSalesHistory);

    posProductSearch.addEventListener("input", displayPOSProducts);
    cartDiscountInput.addEventListener("input", updateCartSummary);

    posCategoryFilter.addEventListener("change", displayPOSProducts);

    salesSearch.addEventListener("input", () => {
        currentSalesPage = 1;
        displaySalesHistory();
    });
    salesPaymentFilter.addEventListener("change", () => {
        currentSalesPage = 1;
        displaySalesHistory();
    });
    applySalesDateFilter.addEventListener("click", () => {
        if (
            salesStartDate.value && 
            salesEndDate.value &&
            salesStartDate.value > salesEndDate.value
        ) {
            alert("Start date cannot be after end date.");
            return;
        }
        currentSalesPage = 1;
        displaySalesHistory();
    });
    resetSalesDateFilter.addEventListener("click", () => {
        salesStartDate.value = "";
        salesEndDate.value = "";

        currentSalesPage = 1;
        displaySalesHistory();
    });

    document.getElementById("salesPrevBtn").addEventListener("click", () => {
        if (currentSalesPage > 1) {
            currentSalesPage--;
            displaySalesHistory();
        }
    });
    document.getElementById("salesNextBtn").addEventListener("click", () => {
        currentSalesPage++;
        displaySalesHistory();
    });


    // Open the selected sale details
    salesTableBody.addEventListener("click", event => {
        const viewButton = event.target.closest(".view-sale-btn");

        if (!viewButton) return;

        displaySaleDetails(viewButton.dataset.saleId);
    });
    // Close the sale details modal.
    function closeSaleDetailsModal() {
        saleDetailsModal.style.display = "none";
        selectedSaleForPrint = null;
    }
    closeSaleDetails.addEventListener("click", closeSaleDetailsModal);
    closeSaleDetailsBtn.addEventListener("click", closeSaleDetailsModal);

    // INITIALIZE SALES PAGE

    const products = 
    getProducts();
    updateCategoryFilter(getProducts());
    loadSalesCustomers();
    displayPOSProducts();
    displayCart();
    updateSalesStatistics();
    updatePaymentSummary();
    updateSalesPerformanceChart();
    displaySalesHistory();

    console.log("Inventra Sales module initialized.");

});
