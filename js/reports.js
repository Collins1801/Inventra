(function () {

    function initializeReports() {

        const reportType = document.getElementById("reportType");
        const reportStartDate = document.getElementById("reportStartDate");
        const reportEndDate = document.getElementById("reportEndDate");

        const generateReportBtn = document.getElementById("generateReportBtn");
        const exportReportBtn = document.getElementById("exportReportBtn");

        const reportRevenue = document.getElementById("reportRevenue");
        const reportExpenses = document.getElementById("reportExpenses");
        const reportGrossProfit = document.getElementById("reportGrossProfit");
        const reportTransactions = document.getElementById("reportTransactions");

        const reportResultsTitle = document.getElementById("reportResultsTitle");
        const reportResultsDescription = document.getElementById("reportResultsDescription");

        const reportTableHead = document.getElementById("reportTableHead");
        const reportTableBody = document.getElementById("reportTableBody");


        let currentReportPage = 1;
        const reportsPerPage = 10;
        let currentReportData = [];

        // CHECK REQUIRED ELEMENTS

        const requiredElements = [
            reportType,
            reportStartDate,
            reportEndDate,
            generateReportBtn,
            exportReportBtn,
            reportRevenue,
            reportExpenses,
            reportGrossProfit,
            reportTransactions,
            reportResultsTitle,
            reportResultsDescription,
            reportTableHead,
            reportTableBody
        ];

        if (requiredElements.some(element => !element)) {
            alert("Reports page could not initialize. Please check the Reports HTML element IDs.");
            console.error("Inventra Reports: One or more required HTML elements are missing.");
            return;
        }

        // STATE

        let currentReport = [];
        let currentReportType = "sales";

        // STORAGE

        function getData(storageKey) {

            const data = Storage.get(storageKey);

            return Array.isArray(data) ? data : [];
        }

        function getProducts() {
            return getData(STORAGE_KEYS.products);
        }

        function getSales() {
            return getData(STORAGE_KEYS.sales);
        }

        function getExpenses() {
            return getData(STORAGE_KEYS.expenses);
        }

        // HELPERS

        function escapeHTML(value) {

            return String(value ?? "").replace(/[&<>"']/g, character => {

                const replacements = {
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#39;"
                };

                return replacements[character];
            });
        }


        function formatMoney(amount) {

            const settings = Storage.get(STORAGE_KEYS.settings);

            const currency =
                settings && typeof settings === "object" && settings.currency
                    ? settings.currency
                    : "NGN";

            const value = Number(amount) || 0;

            try {

                return new Intl.NumberFormat("en-NG", {
                    style: "currency",
                    currency: currency
                }).format(value);

            } catch (error) {

                return "₦" + value.toLocaleString("en-NG", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                });
            }
        }


        function formatDate(dateValue) {

            if (!dateValue) {
                return "N/A";
            }

            const date = new Date(dateValue);

            if (isNaN(date.getTime())) {
                return "N/A";
            }

            return date.toLocaleDateString("en-NG", {
                day: "2-digit",
                month: "short",
                year: "numeric"
            });
        }


        function getRecordDate(record) {

            return record.date ||
                   record.dateAdded ||
                   record.createdAt ||
                   "";
        }


        function getDateOnly(dateValue) {

            if (!dateValue) {
                return "";
            }

            if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
                return dateValue;
            }

            const date = new Date(dateValue);

            if (isNaN(date.getTime())) {
                return "";
            }

            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        }


        function filterByDate(records) {

            const startDate = reportStartDate.value;
            const endDate = reportEndDate.value;

            return records.filter(record => {

                const recordDate = getDateOnly(getRecordDate(record));

                if (!recordDate) {
                    return false;
                }

                if (startDate && recordDate < startDate) {
                    return false;
                }

                if (endDate && recordDate > endDate) {
                    return false;
                }

                return true;
            });
        }


        function getProductName(product) {

            return product.productName ||
                   product.name ||
                   "Unnamed Product";
        }


        function getProductSKU(product) {

            return product.productSKU ||
                   product.sku ||
                   "N/A";
        }


        function getProductQuantity(product) {

            return Number(product.productQuantity ?? product.quantity ?? 0);
        }


        function getProductCost(product) {

            return Number(
                product.productCost ??
                product.costPrice ??
                product.cost ??
                0
            );
        }


        function getProductPrice(product) {

            return Number(
                product.productPrice ??
                product.sellingPrice ??
                product.price ??
                0
            );
        }

    
        function displayReportPage(data) {
    currentReportData = data;

    const totalPages = Math.max(
        1,
        Math.ceil(currentReportData.length / reportsPerPage)
    );

    if (currentReportPage > totalPages) {
        currentReportPage = totalPages;
    }

    const startIndex = (currentReportPage - 1) * reportsPerPage;
    const endIndex = startIndex + reportsPerPage;

    const pageData = currentReportData.slice(startIndex, endIndex);

    document.getElementById("reportPageInfo").textContent =
        `Page ${currentReportPage} of ${totalPages}`;

    document.getElementById("reportPrevPage").disabled =
        currentReportPage === 1;

    document.getElementById("reportNextPage").disabled =
        currentReportPage === totalPages;

    return pageData;
}



        // TABLE DISPLAY

        function displayTable(headers, rows) {

    const pageData = displayReportPage(rows);

    reportTableHead.innerHTML = `
        <tr>
            ${headers.map(header => `
                <th>${escapeHTML(header)}</th>
            `).join("")}
        </tr>
    `;

    if (rows.length === 0) {

        reportTableBody.innerHTML = `
            <tr>
                <td colspan="${headers.length}" style="text-align:center; padding:30px;">
                    No records found for the selected period.
                </td>
            </tr>
        `;

        return;
    }

    reportTableBody.innerHTML = pageData.map(row => `
        <tr>
            ${row.map(value => `<td>${value}</td>`).join("")}
        </tr>
    `).join("");
}

        // STATISTICS

        function updateStatistics(revenue, expenses, profit, transactions) {

            reportRevenue.textContent = formatMoney(revenue);

            reportExpenses.textContent = formatMoney(expenses);

            reportGrossProfit.textContent = formatMoney(profit);

            reportTransactions.textContent = transactions;
        }

        // SALES REPORT

        function generateSalesReport() {

            const sales = filterByDate(getSales());

            const expenses = filterByDate(getExpenses());

            const revenue = sales.reduce((total, sale) => {

                return total + Number(sale.totalAmount || 0);

            }, 0);


            const grossProfit = sales.reduce((total, sale) => {

                return total + Number(sale.grossProfit || 0);

            }, 0);


            const totalExpenses = expenses.reduce((total, expense) => {

                return total + Number(expense.amount || 0);

            }, 0);


            updateStatistics(
                revenue,
                totalExpenses,
                grossProfit - totalExpenses,
                sales.length
            );


            reportResultsTitle.textContent = "Sales Report";

            reportResultsDescription.textContent =
                "Sales transactions within the selected date range.";


            currentReport = sales.map(sale => ({

                Date: getRecordDate(sale),

                Transaction: sale.id || "N/A",

                Customer: sale.customer || "Walk-in Customer",

                Payment: sale.paymentMethod || "N/A",

                Amount: Number(sale.totalAmount || 0),

                GrossProfit: Number(sale.grossProfit || 0)

            }));


            displayTable(

                ["Date", "Transaction", "Customer", "Payment", "Amount", "Gross Profit"],

                currentReport.map(sale => [

                    escapeHTML(formatDate(sale.Date)),

                    escapeHTML(sale.Transaction),

                    escapeHTML(sale.Customer),

                    escapeHTML(sale.Payment),

                    formatMoney(sale.Amount),

                    formatMoney(sale.GrossProfit)

                ])

            );
        }

        // INVENTORY REPORT

        function generateInventoryReport() {

            const products = getProducts();


            const totalStockCost = products.reduce((total, product) => {

                return total + getProductCost(product) * getProductQuantity(product);

            }, 0);


            const totalStockValue = products.reduce((total, product) => {

                return total + getProductPrice(product) * getProductQuantity(product);

            }, 0);


            const totalStock = products.reduce((total, product) => {

                return total + getProductQuantity(product);

            }, 0);


            const lowStock = products.filter(product => {

                const quantity = getProductQuantity(product);

                const threshold = Number(product.lowStockThreshold || 0);

                return quantity > 0 && quantity <= threshold;

            }).length;


            const outOfStock = products.filter(product => {

                return getProductQuantity(product) <= 0;

            }).length;


            updateStatistics(
                totalStockValue,
                totalStockCost,
                totalStockValue - totalStockCost,
                products.length
            );


            reportResultsTitle.textContent = "Inventory Report";

            reportResultsDescription.textContent =
                `Products: ${products.length} | Units: ${totalStock} | Low Stock: ${lowStock} | Out of Stock: ${outOfStock}`;


            currentReport = products.map(product => ({

                Product: getProductName(product),

                SKU: getProductSKU(product),

                Quantity: getProductQuantity(product),

                CostPrice: getProductCost(product),

                SellingPrice: getProductPrice(product),

                StockValue: getProductCost(product) * getProductQuantity(product)

            }));


            displayTable(

                ["Product", "SKU", "Quantity", "Cost Price", "Selling Price", "Stock Value"],

                currentReport.map(product => [

                    escapeHTML(product.Product),

                    escapeHTML(product.SKU),

                    product.Quantity,

                    formatMoney(product.CostPrice),

                    formatMoney(product.SellingPrice),

                    formatMoney(product.StockValue)

                ])

            );
        }

        // EXPENSES REPORT

        function generateExpensesReport() {

            const expenses = filterByDate(getExpenses());


            const totalExpenses = expenses.reduce((total, expense) => {

                return total + Number(expense.amount || 0);

            }, 0);


            updateStatistics(
                0,
                totalExpenses,
                -totalExpenses,
                expenses.length
            );


            reportResultsTitle.textContent = "Expenses Report";

            reportResultsDescription.textContent =
                "Business expenses within the selected date range.";


            currentReport = expenses.map(expense => ({

                Date: expense.date || "",

                Title: expense.title || "N/A",

                Category: expense.category || "N/A",

                Payment: expense.paymentMethod || "N/A",

                Amount: Number(expense.amount || 0),

                Notes: expense.notes || ""

            }));


            displayTable(

                ["Date", "Title", "Category", "Payment", "Amount", "Notes"],

                currentReport.map(expense => [

                    escapeHTML(formatDate(expense.Date)),

                    escapeHTML(expense.Title),

                    escapeHTML(expense.Category),

                    escapeHTML(expense.Payment),

                    formatMoney(expense.Amount),

                    escapeHTML(expense.Notes)

                ])

            );
        }

        // PROFIT REPORT

        function generateProfitReport() {

            const sales = filterByDate(getSales());

            const expenses = filterByDate(getExpenses());


            const revenue = sales.reduce((total, sale) => {

                return total + Number(sale.totalAmount || 0);

            }, 0);


            const grossProfit = sales.reduce((total, sale) => {

                return total + Number(sale.grossProfit || 0);

            }, 0);


            const totalExpenses = expenses.reduce((total, expense) => {

                return total + Number(expense.amount || 0);

            }, 0);


            const netProfit = grossProfit - totalExpenses;


            updateStatistics(
                revenue,
                totalExpenses,
                netProfit,
                sales.length
            );


            reportResultsTitle.textContent = "Profit Report";

            reportResultsDescription.textContent =
                "Revenue, gross profit, expenses, and net profit for the selected period.";


            currentReport = [{

                Revenue: revenue,

                GrossProfit: grossProfit,

                Expenses: totalExpenses,

                NetProfit: netProfit

            }];


            displayTable(

                ["Revenue", "Gross Profit", "Expenses", "Net Profit"],

                currentReport.map(report => [

                    formatMoney(report.Revenue),

                    formatMoney(report.GrossProfit),

                    formatMoney(report.Expenses),

                    formatMoney(report.NetProfit)

                ])

            );
        }

        // GENERATE REPORT

        function generateReport() {

            const startDate = reportStartDate.value;

            const endDate = reportEndDate.value;


            if (startDate && endDate && startDate > endDate) {

                alert("Start date cannot be later than end date.");

                return;
            }


            currentReportType = reportType.value;


            switch (currentReportType) {

                case "sales":

                    generateSalesReport();

                    break;


                case "inventory":

                    generateInventoryReport();

                    break;


                case "expenses":

                    generateExpensesReport();

                    break;


                case "profit":

                    generateProfitReport();

                    break;


                default:

                    alert("Please select a valid report type.");

            }
        }

        // CSV EXPORT

        function exportReport() {

            if (currentReport.length === 0) {

                alert("Please generate a report before exporting.");

                return;
            }


            const headers = Object.keys(currentReport[0]);


            function escapeCSV(value) {

                return `"${String(value ?? "").replace(/"/g, '""')}"`;

            }


            const csvContent = [

                headers.map(escapeCSV).join(","),

                ...currentReport.map(record => {

                    return headers.map(header => escapeCSV(record[header])).join(",");

                })

            ].join("\n");


            const blob = new Blob(

                ["\uFEFF" + csvContent],

                { type: "text/csv;charset=utf-8;" }

            );


            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");


            link.href = url;

            link.download =
                `Inventra-${currentReportType}-Report-${new Date().toISOString().split("T")[0]}.csv`;


            document.body.appendChild(link);

            link.click();

            link.remove();

            URL.revokeObjectURL(url);
        }

        // BUTTON EVENTS

        generateReportBtn.addEventListener("click", generateReport);

        exportReportBtn.addEventListener("click", exportReport);

        document.getElementById("reportPrevPage").addEventListener("click", () => {
    if (currentReportPage > 1) {
        currentReportPage--;
        generateReport();
    }
});

document.getElementById("reportNextPage").addEventListener("click", () => {
    const totalPages = Math.max(
        1,
        Math.ceil(currentReportData.length / reportsPerPage)
    );

    if (currentReportPage < totalPages) {
        currentReportPage++;
        generateReport();
    }
});

        // INITIALIZE

        reportEndDate.value = new Date().toISOString().split("T")[0];

        generateReport();

    }


    // Ensure the HTML is ready before connecting buttons.

    if (document.readyState === "loading") {

        document.addEventListener("DOMContentLoaded", initializeReports);

    } else {

        initializeReports();

    }

})();
