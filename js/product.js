document.addEventListener("DOMContentLoaded", () => {

     let editingProductId = null;
    const addProductBtn = document.getElementById("addProductBtn");
    const importProductsBtn = document.querySelector('button[id="importProductsBtn"]');
    const importProductsFile = document.getElementById("importProductsFile");
    
//    console.log("Import button:", importProductsBtn);
//    console.log("Import file input:", importProductsFile);

   if (importProductsBtn && importProductsFile) {
    importProductsBtn.addEventListener("click", () => {
        importProductsFile.click();
    });
   } else {
    console.error("Import elements could not be found.");
   }

   // Read and process the uploaded CSV file
function parseCSV(csvText) {
    const rows = [];
    let row = [];
    let value = "";
    let insideQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
        const char = csvText[i];
        const nextChar = csvText[i + 1];

        if (char === '"' && insideQuotes && nextChar === '"') {
            value += '"';
            i++;
        } else if (char === '"') {
            insideQuotes = !insideQuotes;
        } else if (char === "," && !insideQuotes) {
            row.push(value.trim());
            value = "";
        } else if ((char === "\n" || char === "\r") && !insideQuotes) {
            row.push(value.trim());

            if (row.some(cell => cell !== "")) {
                rows.push(row);
            }

            row = [];
            value = "";

            if (char === "\r" && nextChar === "\n") {
                i++;
            }
        } else {
            value += char;
        }
    }

    row.push(value.trim());

    if (row.some(cell => cell !== "")) {
        rows.push(row);
    }

    return rows;
}

// Import products when a CSV file is selected
importProductsFile.addEventListener("change", event => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
        alert("Please select a CSV file.");
        importProductsFile.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        try {
            const csvRows = parseCSV(reader.result.replace(/^\uFEFF/, ""));

            if (csvRows.length < 2) {
                alert("The CSV file contains no product records.");
                return;
            }

            const headers = csvRows[0].map(header =>
                header.trim().toLowerCase()
            );

            const requiredHeaders = [
                "product name",
                "sku",
                "category",
                "cost price",
                "selling price",
                "stock quantity",
                "low stock threshold"
            ];

            const missingHeaders = requiredHeaders.filter(
                header => !headers.includes(header)
            );

            if (missingHeaders.length > 0) {
                alert(
                    "Invalid CSV file. Missing columns: " +
                    missingHeaders.join(", ")
                );
                return;
            }

            const column = name => headers.indexOf(name);

            const existingProducts = getProducts();
            const importedSKUs = new Set(
                existingProducts.map(product =>
                    String(product.sku || "").toLowerCase()
                )
            );

            const importedBarcodes = new Set(
                existingProducts
                    .map(product =>
                        String(product.barcode || "").toLowerCase()
                    )
                    .filter(Boolean)
            );

            const newProducts = [];
            let skipped = 0;

            for (let i = 1; i < csvRows.length; i++) {
                const cells = csvRows[i];

                const name = cells[column("product name")] || "";
                const sku = cells[column("sku")] || "";
                const barcode = cells[column("barcode")] || "";
                const category = cells[column("category")] || "";
                const supplier = cells[headers.indexOf("supplier")] || "";

                const costPrice = Number(cells[column("cost price")]);
                const sellingPrice = Number(cells[column("selling price")]);
                const stockQuantity = Number(cells[column("stock quantity")]);
                const lowStockThreshold = Number(
                    cells[column("low stock threshold")]
                );

                const validProduct =
                    name.trim() &&
                    sku.trim() &&
                    category.trim() &&
                    Number.isFinite(costPrice) &&
                    costPrice >= 0 &&
                    Number.isFinite(sellingPrice) &&
                    sellingPrice >= 0 &&
                    Number.isInteger(stockQuantity) &&
                    stockQuantity >= 0 &&
                    Number.isInteger(lowStockThreshold) &&
                    lowStockThreshold >= 0;

                if (!validProduct) {
                    skipped++;
                    continue;
                }

                const normalizedSKU = sku.trim().toLowerCase();
                const normalizedBarcode = barcode.trim().toLowerCase();

                if (
                    importedSKUs.has(normalizedSKU) ||
                    (normalizedBarcode &&
                        importedBarcodes.has(normalizedBarcode))
                ) {
                    skipped++;
                    continue;
                }

                const currentTime = new Date().toISOString();

                const newProduct = {
                    id: generateProductId(),
                    name: name.trim(),
                    sku: sku.trim(),
                    barcode: barcode.trim(),
                    category: category.trim(),
                    supplier: supplier.trim(),
                    costPrice,
                    sellingPrice,
                    stockQuantity,
                    lowStockThreshold,
                    image: "",
                    createdAt: currentTime,
                    updatedAt: currentTime,
                    isActive: true
                };

                newProducts.push(newProduct);

                importedSKUs.add(normalizedSKU);

                if (normalizedBarcode) {
                    importedBarcodes.add(normalizedBarcode);
                }
            }

            if (newProducts.length === 0) {
                alert(
                    "No valid new products were found. " +
                    skipped + " row(s) were skipped."
                );
                return;
            }

            const updatedProducts = [
                ...existingProducts,
                ...newProducts
            ];

            if (saveProducts(updatedProducts)) {
                displayProducts();

                alert(
                    "Import completed successfully!\n\n" +
                    "Imported: " + newProducts.length +
                    "\nSkipped: " + skipped
                );
            } else {
                alert("Unable to save imported products.");
            }

        } catch (error) {
            console.error("CSV import error:", error);
            alert("Something went wrong while importing the CSV file.");
        } finally {
            importProductsFile.value = "";
        }
    };

    reader.onerror = () => {
        alert("Unable to read the selected CSV file.");
        importProductsFile.value = "";
    };

    reader.readAsText(file);
});

    const addProductForm = document.getElementById("addProductForm");
    const closeProductForm = document.getElementById("closeProductForm");
    const cancelProductForm = document.getElementById("cancelProductForm");
    const productForm = document.getElementById("productForm");

    const productImageInput = document.getElementById("productImage");
    const productImagePreview = document.getElementById("productImagePreview");
    const productPreviewImg = document.getElementById("productPreviewImg");

    const productsTableBody = document.getElementById("productsTableBody");
    const productSearch = document.getElementById("productSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const stockFilter = document.getElementById("stockFilter");

    // Open the Add Product form
    addProductBtn.addEventListener("click", () => {
        addProductForm.hidden = false;

        addProductForm.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    // Close the form
    function closeForm() {
        addProductForm.hidden = true;
        productForm.reset();

        editingProductId = null;
        addProductForm.querySelector(".form-heading h2").textContent = "Add New Product";
        productForm.querySelector('button[type="submit"]').textContent = "Save Product";
    }

    closeProductForm.addEventListener("click", closeForm);
    cancelProductForm.addEventListener("click", closeForm);

    productImageInput.addEventListener("change", () => {
        const file = productImageInput.files[0];
        if (!file) {
            productImagePreview.hidden = true;
            productPreviewImg.src = "";
            return;
        }
        const reader = new FileReader();
        reader.onload = event => {
            productPreviewImg.src = event.target.result;
            productImagePreview.hidden = false;
        };
        reader.readAsDataURL(file);
    });

    // Get saved products
    function getProducts() {
        const products = Storage.get(STORAGE_KEYS.products);

        return Array.isArray(products) ? products : [];
    }

    // Save products
    function saveProducts(products) {
        return Storage.save(STORAGE_KEYS.products, products);
    }

    // Compress Product image before storage
    function compressProductImage(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = event => {
                const image = new Image();
                image.onload = () => {
                    const canvas = document.createElement("canvas");
                    const maxSize = 600;

                    let width = image.width;
                    let height = image.height;

                    if (width > height && width > maxSize) {
                        height = Math.round(height * maxSize / width);
                        width = maxSize;
                    } else if (height > maxSize) {
                        width = Math.round(width * maxSize / height);
                        height = maxSize;
                    }
                    canvas.width = width;
                    canvas.height = height;
                    const context = canvas.getContext("2d");
                    context.drawImage(image, 0, 0, width, height);
                    resolve(canvas.toDataURL("image/jpeg", 0.7));
                };
                image.onerror = () => reject(new Error("Unable to process image."));
                image.src = event.target.result;
            };
            reader.onerror = () => reject(new Error("Unable to read image."));
            reader.readAsDataURL(file);
        });
    }

    // Generate a unique product ID
    function generateProductId() {
        if (crypto.randomUUID) {
            return crypto.randomUUID();
        }

        return "INV-" + Date.now() + "-" +
            Math.floor(Math.random() * 10000);
    }

    // Determine product stock status
    function getProductStatus(product) {
        const quantity = Number(product.stockQuantity) || 0;
        const threshold = Number(product.lowStockThreshold) || 0;

        if (quantity <= 0) {
            return "Out of Stock";
        }

        if (quantity <= threshold) {
            return "Low Stock";
        }

        return "In Stock";
    }

    // Format money
    function formatProductMoney(amount) {
        const settings = Storage.get(STORAGE_KEYS.settings);
        const currency = settings.currency || "NGN";

        try {
            return new Intl.NumberFormat("en-NG", {
                style: "currency",
                currency: currency
            }).format(Number(amount) || 0);
        } catch (error) {
            return currency + " " + (Number(amount) || 0).toFixed(2);
        }
    }

    // Safely display text inside the products table
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[character];
        });
    }

    // Update product statistics
    function updateProductStatistics(products) {
        const totalProducts = products.length;

        const totalStock = products.reduce((total, product) => {
            return total + (Number(product.stockQuantity) || 0);
        }, 0);

        const lowStock = products.filter(product => {
            return getProductStatus(product) === "Low Stock";
        }).length;

        const outOfStock = products.filter(product => {
            return getProductStatus(product) === "Out of Stock";
        }).length;

        document.getElementById("productCount").textContent =
            totalProducts;

        document.getElementById("totalStockUnits").textContent =
            totalStock;

        document.getElementById("productLowStock").textContent =
            lowStock;

        document.getElementById("outOfStock").textContent =
            outOfStock;
    }

    // Display products in the table
    function displayProducts() {
        const products = getProducts();

        const searchTerm = productSearch.value.trim().toLowerCase();
        const selectedCategory = categoryFilter.value;
        const selectedStock = stockFilter.value;

        // Apply search and filters
        const filteredProducts = products.filter(product => {
            const matchesSearch =
                product.name.toLowerCase().includes(searchTerm) ||
                product.sku.toLowerCase().includes(searchTerm);

            const matchesCategory =
                !selectedCategory ||
                product.category === selectedCategory;

            const status = getProductStatus(product);

            const matchesStock =
                !selectedStock ||
                status.toLowerCase().replaceAll(" ", "-") ===
                selectedStock.toLowerCase();

            return matchesSearch && matchesCategory && matchesStock;
        });

        // Show empty state
        if (filteredProducts.length === 0) {
            productsTableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-products">
                        No products found. Add your first product to get started.
                    </td>
                </tr>
            `;
        } else {
            productsTableBody.innerHTML = filteredProducts.map(product => {
                const status = getProductStatus(product);
                const statusClass = status.toLowerCase().replaceAll(" ", "-");

                return `
                    <tr>
                       <td>
                       <div class="product-name-cell">
                       ${
                        product.image
                            ? `<img src="${product.image}" alt="${escapeHTML(product.name)}"
                            class="product-table-image">`
                            : `<div class="product-table-placeholder">📦</div>`
                       }
                       <span>${escapeHTML(product.name)}</span>
                       </div>
                       </td>
                        <td>${escapeHTML(product.sku)}</td>
                        <td>${escapeHTML(product.category)}</td>
                        <td>${formatProductMoney(product.costPrice)}</td>
                        <td>${formatProductMoney(product.sellingPrice)}</td>
                        <td>${Number(product.stockQuantity) || 0}</td>
                        <td>
                            <span class="stock-status ${statusClass}">
                                ${status}
                            </span>
                        </td>
                        
                        <td> 
                        <div class="product-actions">
                           <button
                              type="button"
                              class="secondary-btn view-product-btn"
                              data-product-id="${escapeHTML(product.id)}">
                              View Details
                              </button>

                              <button
                                 type="button"
                                 class="secondary-btn edit-product-btn"
                                 data-product-id="${escapeHTML(product.id)}">
                                 Edit
                                 </button>
                                 
                                 <button
                                 type="button"
                                 class="secondary-btn delete-product-btn"
                                 data-product-id="${escapeHTML(product.id)}">
                                 Delete
                                 </button>
                                 </div>
                        </td>
                    </tr>
                `;
            }).join("");
        }

        // Update statistics
        updateProductStatistics(products);

        // Update category filter options
        updateCategoryFilter(products);
    }

    // Populate category filter
    function updateCategoryFilter(products) {
        const currentCategory = categoryFilter.value;

        const categories = [
            ...new Set(products.map(product => product.category))
        ].sort();

        categoryFilter.innerHTML = `
            <option value="">All Categories</option>
            ${categories.map(category => `
                <option value="${escapeHTML(category)}">
                    ${escapeHTML(category)}
                </option>
            `).join("")}
        `;

        if (categories.includes(currentCategory)) {
            categoryFilter.value = currentCategory;
        }
    }

    // Handle new product submission
    // PRODUCT DETAILS MODAL

const productDetailsModal = document.getElementById("productDetailsModal");

const closeProductModal = document.getElementById("closeProductModal");
const closeProductDetails = document.getElementById("closeProductDetails");
const closeDetailsFooter = document.getElementById("closeDetailsFooter");

// Open the product details modal
function openProductDetails(product) {

    document.getElementById("detailProductName").textContent =
        product.name;

    document.getElementById("detailProductStatus").textContent =
        getProductStatus(product);

    document.getElementById("detailSKU").textContent =
        product.sku || "—";

    document.getElementById("detailBarcode").textContent =
        product.barcode || "Not provided";

    document.getElementById("detailCategory").textContent =
        product.category || "—";

    document.getElementById("detailSupplier").textContent =
        product.supplier || "Not provided";

    document.getElementById("detailCostPrice").textContent =
        formatProductMoney(product.costPrice);

    document.getElementById("detailSellingPrice").textContent =
        formatProductMoney(product.sellingPrice);

    document.getElementById("detailStock").textContent =
        product.stockQuantity;

    document.getElementById("detailThreshold").textContent =
        product.lowStockThreshold;

    const dateAdded = new Date(product.createdAt);

    document.getElementById("detailDateAdded").textContent =
        Number.isNaN(dateAdded.getTime())
            ? "Unavailable"
            : dateAdded.toLocaleDateString("en-GB");

    productDetailsModal.hidden = false;
}

// Close the product details modal
function closeProductDetailsModal() {
    productDetailsModal.hidden = true;
}

// Listen for View Details button clicks
productsTableBody.addEventListener("click", event => {

    const viewButton = event.target.closest(".view-product-btn");

    if (!viewButton) {
        return;
    }

    const productId = viewButton.dataset.productId;

    const product = getProducts().find(item => {
        return item.id === productId;
    });

    if (product) {
        openProductDetails(product);
    }
});

// Close modal using the overlay
closeProductModal.addEventListener("click", closeProductDetailsModal);

// Close modal using the X button
closeProductDetails.addEventListener("click", closeProductDetailsModal);

// Close modal using the footer button
closeDetailsFooter.addEventListener("click", closeProductDetailsModal);


   productForm.addEventListener("submit", async event => {
    event.preventDefault();

    const name = document.getElementById("productName").value.trim();
    const sku = document.getElementById("productSKU").value.trim();
    const barcode = document.getElementById("productBarcode").value.trim();
    const category = document.getElementById("productCategory").value.trim();
    const supplier = document.getElementById("productSupplier").value.trim();

    const costPrice = Number(document.getElementById("productCost").value);
    const sellingPrice = Number(document.getElementById("productPrice").value);
    const stockQuantity = Number(document.getElementById("productQuantity").value);
    const lowStockThreshold = Number(document.getElementById("lowStockThreshold").value);

    const products = getProducts();

    const duplicateSKU = products.some(product => {
        return product.id !== editingProductId &&
            (product.sku || "").toLowerCase() === sku.toLowerCase();
    });

    if (duplicateSKU) {
        alert("This SKU already exists. Please enter a different SKU.");
        return;
    }

    if (barcode) {
        const duplicateBarcode = products.some(product => {
            return product.id !== editingProductId &&
                product.barcode &&
                product.barcode.toLowerCase() === barcode.toLowerCase();
        });

        if (duplicateBarcode) {
            alert("This barcode already exists. Please enter a different barcode.");
            return;
        }
    }

    const currentTime = new Date().toISOString();

    // Find existing product when editing
    const existingProduct = editingProductId
        ? products.find(product => product.id === editingProductId)
        : null;

    if (editingProductId && !existingProduct) {
        alert("Product not found. Please try again.");
        return;
    }

    // Compress selected image, if one exists
    let productImage = existingProduct?.image || "";
    const selectedFile = productImageInput.files[0];

    if (selectedFile) {
        if (!selectedFile.type.startsWith("image/")) {
            alert("Please select a valid image file.");
            return;
        }

        try {
            productImage = await compressProductImage(selectedFile);
        } catch (error) {
            console.error(error);
            alert("Unable to process the product image. Please try another image.");
            return;
        }
    }

    if (editingProductId) {

        const updatedProduct = {
            ...existingProduct,
            name,
            sku,
            barcode,
            category,
            supplier,
            costPrice,
            sellingPrice,
            stockQuantity,
            lowStockThreshold,
            image: productImage,
            updatedAt: currentTime
        };

        const updatedProducts = products.map(product => {
            return product.id === editingProductId
                ? updatedProduct
                : product;
        });

        if (saveProducts(updatedProducts)) {
            alert("Product updated successfully!");

            editingProductId = null;
            productForm.reset();
            addProductForm.hidden = true;
            productImagePreview.hidden = true;
            productPreviewImg.src = "";

            addProductForm.querySelector(".form-heading h2").textContent =
                "Add New Product";

            productForm.querySelector('button[type="submit"]').textContent =
                "Save Product";

            displayProducts();

            if (typeof updateDashboard === "function") {
                updateDashboard();
            }
        } else {
            alert("Unable to update the product. Please try again.");
        }

    } else {

        const newProduct = {
            id: generateProductId(),
            name,
            sku,
            barcode,
            category,
            supplier,
            costPrice,
            sellingPrice,
            stockQuantity,
            lowStockThreshold,
            image: productImage,
            createdAt: currentTime,
            updatedAt: currentTime,
            isActive: true
        };

        products.push(newProduct);

        if (saveProducts(products)) {
            alert("Product added successfully!");

            productForm.reset();
            addProductForm.hidden = true;
            productImagePreview.hidden = true;
            productPreviewImg.src = "";

            displayProducts();

            if (typeof updateDashboard === "function") {
                updateDashboard();
            }
        } else {
            alert("Unable to save the product. Please try again.");
        }
    }
});

document.getElementById("productsTableBody").addEventListener("click", event => {
    const editButton = event.target.closest(".edit-product-btn");
    if (!editButton) return;

    const productId = editButton.dataset.productId;
    const product = getProducts().find(item => item.id === productId);

    if (!product) {
        alert("Product not found. Please try again.");
        return;
    }
    editingProductId = product.id;

    document.getElementById("productName").value = product.name;
    document.getElementById("productSKU").value = product.sku;
    document.getElementById("productBarcode").value = product.barcode || "";
    document.getElementById("productCategory").value = product.category;
    document.getElementById("productSupplier").value = product.supplier || "";
    document.getElementById("productCost").value = product.costPrice;
    document.getElementById("productPrice").value = product.sellingPrice;
    document.getElementById("productQuantity").value = product.stockQuantity;
    document.getElementById("lowStockThreshold").value = product.lowStockThreshold;

    if (product.image) {
        productPreviewImg.src = product.image;
        productImagePreview.hidden = false;
    } else {
        productPreviewImg.src = "";
        productImagePreview.hidden = true;
    }

    addProductForm.hidden = false;

    addProductForm.querySelector(".form-heading h2").textContent = "Edit Product";
    productForm.querySelector('button[type="submit"]').textContent = "Update Product";

    addProductForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

productsTableBody.addEventListener("click", event => {
    const deleteButton = event.target.closest(".delete-product-btn");

    if (!deleteButton) return;
    const productId = deleteButton.dataset.productId;
    const products = getProducts();
    const product = products.find(item => item.id === productId);

    if (!product) {
        alert("Product not found. Please try again.");
        return;
    }
    // Confirm before deleting
    const confirmDelete = confirm(`Are you sure you want to delete "${product.name}"? This action cannot be undone.`);
    if (!confirmDelete) return;

    const updatedProducts = products.filter(item => {
        return item.id !== productId;
    });
    if (saveProducts(updatedProducts)) {
        // Reset the form if the deleted product was being edited
        if (editingProductId === productId) {
            editingProductId = null;
            productForm.reset();
            addProductForm.hidden = true;

            addProductForm.querySelector(".form-heading h2").textContent = "Add New Product";
            productForm.querySelector('button[type="submit"]').textContent = "Save Product";
        }
        alert("Product deleted successfully!");
        // Refresh the produc table and statistics
        displayProducts();
        // Refresh dashboard statistics
        if (typeof updateDashboard === "function") {
            updateDashboard();
        }
    } else {
        alert("unable to delete the product. please try again.");
    }
});

// Reset form when adding a new product
document.getElementById("addProductBtn").addEventListener("click", () => {
    editingProductId = null;
    productForm.reset();
    addProductForm.querySelector(".form-heading h2").textContent = "Add New Product";
    productForm.querySelector('button[type="submit"]').textContent = "Save Product";
});

    // Search products
    productSearch.addEventListener("input", displayProducts);

    // Filter products
    categoryFilter.addEventListener("change", displayProducts);
    stockFilter.addEventListener("change", displayProducts);

    // Display saved products when the page loads
    displayProducts();

    const exportProductsBtn = document.getElementById("exportProductsBtn");
    exportProductsBtn.addEventListener("click", () => {
        const products = getProducts();
        if (products.length === 0) {
            alert("There are no products to export.");
            return;
        }
        const headers = [
            "Product Name",
            "SKU",
            "Barcode",
            "Category",
            "Supplier",
            "Cost Price",
            "Selling Price",
            "Stock Quantity",
            "Low Stock Threshold",
            "Stock Status",
            "Date Added"
        ];
        const rows = products.map(product => [
            product.name,
            product.sku,
            product.barcode ? "'" + product.barcode : "",
            product.category,
            product.supplier || "",
            product.costPrice,
            product.sellingPrice,
            product.stockQuantity,
            product.lowStockThreshold,
            getProductStatus(product),
            product.createdAt
            ? new Date(product.createdAt).toLocaleDateString(): ""
        ]);
        // Prepare CSV values safely
        function escapeCSV(value) {
            let text = String(value ?? "");
            
            if (/^[=+\-@\t\r]/.test(text)) {
                text = "'" + text;
            }
            return `"${text.replace(/"/g,'""')}"`;
        }
        const csvContent = [
            headers.map(escapeCSV).join(","),
            ...rows.map(row => row.map(escapeCSV).join(","))
        ].join("\r\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );
        const downloadURL = URL.createObjectURL(blob);
        const downloadLink = document.createElement("a");

        downloadLink.href = downloadURL;
        downloadLink.download = "inventra-products.csv";

        document.body.appendChild(downloadLink);
        downloadLink.click();
        downloadLink.remove();

        URL.revokeObjectURL(downloadURL);
        alert("Your products have been exported successfully!");
    });
});

const backupDataBtn = document.getElementById("backupDataBtn");
const restoreDataBtn = document.getElementById("restoreDataBtn");
const restoreDataFile = document.getElementById("restoreDataFile");

// All Inventra storage keys
const inventraStorageKeys = [
    "inventra_products",
    "inventra_categories",
    "inventra_suppliers",
    "inventra_customers",
    "inventra_sales",
    "inventra_expenses",
    "inventra_stock_movements",
    "inventra_settings"
];

// Create a complete JSON backup
function createInventraBackup() {
    const backupData = {};
    inventraStorageKeys.forEach(key => {
        const storedValue = localStorage.getItem(key);

        if (storedValue === null) {
            backupData[key] = key === "inventra_settings" ? {} : [];
        } else {
            backupData[key] = JSON.parse(storedValue);
        }
    });
    return {
        app: "Inventra",
        format: "inventra-backup",
        version: 1,
        createdAt: new Date().toISOString(),
        data: backupData
    };
}

// Doenload a JSON backup
if (backupDataBtn) {
    backupDataBtn.addEventListener("click", () => {
        try {
            const backup = createInventraBackup();
            const jsonContent = JSON.stringify(backup, null, 4);
            const blob = new Blob([jsonContent],
                { type: "application/json" }
            );
            const downloadURL = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = downloadURL;
            link.download = `inventra-backup-${new Date().toISOString().slice(0, 10)}.json`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(downloadURL);
            alert("Inventra backup downloaded successfully.");
        } catch (error) {
            console.error("Bcakup error:", error);
            alert("Unable to create backup. Please try again.")
        }
    });
}
// Open the JSON backup file picker
if (restoreDataBtn && restoreDataFile) {
    restoreDataBtn.addEventListener("click", () => {
        restoreDataFile.click();
    });
}

// Validate backup structure 
function validateInventraBackup(backup) {
    if (
        !backup ||
        backup.app !== "Inventra" || 
        backup.format !== "inventra-backup"
        ||
        backup.version !== 1 ||
        !backup.data ||
        typeof backup.data !== "object" || Array.isArray(backup.data)
    ) {
        return false;
    }
    for (const key of inventraStorageKeys) {
        if (!Object.prototype.hasOwnProperty.call(backup.data, key)) {
            return false;
        }
        const value = backup.data[key];
        if (key === "inventra_settings") {
            if (
                value === null ||
                typeof value !== "object" ||
                Array.isArray(value)
            ) {
                return false;
            }
        } else if (!Array.isArray(value)) {
            return false;
        }
    }
    return true;
}

// Restore a selected JSON backup
if (restoreDataFile) {
    restoreDataFile.addEventListener("change", event => {
        const file = event.target.files[0];
        if (!file) return;
        if (!
            file.name.toLowerCase().endsWith(".json")) {
                alert("Please select a valid JSON backup file.");
                restoreDataFile.value = "";
                return;
            }
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const backup = JSON.parse(reader.result);
                    if (! validateInventraBackup(backup)) {
                        alert("This is not a valid Inventra backup file.");
                        restoreDataFile.value = "";
                        return;
                    }
                    const confirmed = confirm("Restoring this backup will replace your current Inventra data.\n\n" 
                        + "A safety backup of your current data will be downloaded first.\n\n" + "Do you want to continue?");
                        if (!confirmed) {
                             restoreDataFile.value = "";
                             return;
                        }
                        
                        // Save the current data for recovery
                        const safetyBackup = createInventraBackup();
                        const safetyBlob = new Blob(
                            [JSON.stringify(safetyBackup, null, 4)],
                            { type: "application/json" }
                        );
                        const safetyURL = URL.createObjectURL(safetyBlob);
                        const safetyLink = document.createElement("a");
                        safetyLink.href = safetyURL;
                        safetyLink.download = `inventra-safety-backup-${Date.now()}.json`;

                        document.body.appendChild(safetyLink);
                        safetyLink.click();
                        safetyLink.remove();

                        URL.revokeObjectURL(safetyURL);
                        // Keep the original data if case restoring fails
                        const originalData = {};
                        inventraStorageKeys.forEach(key => {
                            originalData[key] = localStorage.getItem(key);
                        });
                        try {
                            inventraStorageKeys.forEach(key => {
                                localStorage.setItem(key, 
                                JSON.stringify(backup.data[key])
                            );
                            });
                        } catch (restoreError) {
                            // Roll back if restoring fails
                            inventraStorageKeys.forEach(key => {
                                if (originalData[key] === null) {
                                    localStorage.removeItem(key);
                                } else {
                                    localStorage.setItem(key, originalData[key]);
                                }
                            });
                            throw restoreError;
                        }
                        alert(
                            "Inventra data restored successfully. " + "The application will now reload."
                        );
                        window.location.reload();
                } catch (error) {
                    console.error("Restore error:", error);
                    alert(
                        "Something went wrong while restoring your backup. " +
                        "Your previous data has been protected where possible."
                    );
                }
                restoreDataFile.value = "";
            };
            reader.onerror = () => {
                alert("Unable to reda the selected backup file.");
                restoreDataFile.value = "";
            };
            reader.readAsText(file);
    });
}
