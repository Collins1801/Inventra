document.addEventListener("DOMContentLoaded", () => {
    console.log("Inventra application initialized.");
    initializeApp();
});
function initializeApp() {
    console.log("Inventra is ready.");
    updateDashboard();
}

// Read saved records from Local Storage
function getStoredRecords(key) {
    const records = Storage.get(key);
     return Array.isArray(records) ? records : [];
}

// Get the business currency
function getBusinessCurrency() {
    const settings = Storage.get(STORAGE_KEYS.settings);
    return settings.currency || "NGN";
}

// Format money using the business currency
function formatMoney(amount) {
    const currency = getBusinessCurrency();

    try {
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: currency
        }).format(Number(amount) || 0);
    } catch (error) {
        return `${currency} ${(Number(amount) || 0).toFixed(2)}`;
    }
}

// Update all dashboard statistics
function updateDashboard() {
    const products = getStoredRecords(STORAGE_KEYS.products);
    const sales = getStoredRecords(STORAGE_KEYS.sales);

    // Calculate total products
    const totalProducts = products.length;
    // Calculate low-stock products
    const lowStockProducts = products.filter(product => {
        const quantity = Number(product.stockQuantity) || 0;
        const threshold = Number(product.lowStockThreshold) || 0;
        return quantity <= threshold;
    });
   
    // Calculate total Revenue
    const totalRevenue = sales.reduce((total, sale) => {
        return total + (Number(sale.totalAmount) || 0);
    }, 0);
   
    // Calculate gross profit
    const grossProfit = sales.reduce((total, sale) => {
        return total + (Number(sale.grossProfit) || 0);
    }, 0);
    
    // Display statistics on the dashboard
    const totalProductsElement = document.getElementById("totalProducts");
    const totalRevenueElement = document.getElementById("totalRevenue");
    const grossProfitElement = document.getElementById("grossProfit");
    const lowStockCountElement = document.getElementById("lowStockCount");

    if (totalProductsElement) {
        totalProductsElement.textContent = totalProducts;
    }
    if (totalRevenueElement) {
        totalRevenueElement.textContent = formatMoney(totalRevenue);
    }
    if (grossProfitElement) {
        grossProfitElement.textContent = formatMoney(grossProfit);
    }
    if (lowStockCountElement) {
        lowStockCountElement.textContent = lowStockProducts.length;
    }

}