document.addEventListener("DOMContentLoaded", () => {

    // INVENTORY ELEMENTS
    const inventoryTableBody =
        document.getElementById("inventoryTableBody");

    const stockMovementTableBody =
        document.getElementById("stockMovementTableBody");
        const movementTypeFilter = document.getElementById("movementTypeFilter");
        const movementSearch = document.getElementById("movementSearch");
        const movementPageInfo = document.getElementById("movementPageInfo");
        const movementPrevBtn = document.getElementById("movementPrevBtn");
        const movementNextBtn = document.getElementById("movementNextBtn");

        let currentMovementPage = 1;
        const movementsPerPage = 10;

    const inventorySearch =
        document.getElementById("inventorySearch");

    const inventoryCategoryFilter =
        document.getElementById("inventoryCategoryFilter");

    const inventoryStockFilter =
        document.getElementById("inventoryStockFilter");

    const adjustStockBtn =
        document.getElementById("adjustStockBtn");

    const stockAdjustmentModal =
        document.getElementById("stockAdjustmentModal");

    const stockAdjustmentForm =
        document.getElementById("stockAdjustmentForm");

    const closeStockModal =
        document.getElementById("closeStockModal");

    const cancelStockAdjustment =
        document.getElementById("cancelStockAdjustment");

    const adjustProduct =
        document.getElementById("adjustProduct");

    const adjustmentType =
        document.getElementById("adjustmentType");

    const adjustmentQuantity =
        document.getElementById("adjustmentQuantity");

    const adjustmentNotes =
        document.getElementById("adjustmentNotes");

        // STORAGE FUNCTIONS
    function getProducts() {
        const products = Storage.get(STORAGE_KEYS.products);

        return Array.isArray(products) ? products : [];
    }

    function saveProducts(products) {
        return Storage.save(STORAGE_KEYS.products, products);
    }

    function getStockMovements() {
        const movements = Storage.get(STORAGE_KEYS.stockMovements);

        return Array.isArray(movements) ? movements : [];
    }

    function saveStockMovements(movements) {
        return Storage.save(STORAGE_KEYS.stockMovements, movements);
    }

    // GENERAL FUNCTIONS
   function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    function getCurrency() {
        const settings = Storage.get(STORAGE_KEYS.settings);

        return settings && !Array.isArray(settings) &&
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

    function getProductStatus(product) {
        const quantity = Number(product.stockQuantity) || 0;
        const threshold = Number(product.lowStockThreshold) || 0;

        if (quantity <= 0) return "Out of Stock";
        if (quantity <= threshold) return "Low Stock";

        return "In Stock";
    }

    // INVENTORY STATISTICS
   function updateInventoryStatistics(products) {

        const totalUnits = products.reduce((total, product) => {
            return total + (Number(product.stockQuantity) || 0);
        }, 0);

        const stockValue = products.reduce((total, product) => {
            const cost = Number(product.costPrice) || 0;
            const quantity = Number(product.stockQuantity) || 0;

            return total + (cost * quantity);
        }, 0);

        const lowStock = products.filter(product => {
            return getProductStatus(product) === "Low Stock";
        }).length;

        const outOfStock = products.filter(product => {
            return getProductStatus(product) === "Out of Stock";
        }).length;

        document.getElementById("inventoryTotalUnits").textContent =
            totalUnits;

        document.getElementById("inventoryStockValue").textContent =
            formatMoney(stockValue);

        document.getElementById("inventoryLowStock").textContent =
            lowStock;

        document.getElementById("inventoryOutOfStock").textContent =
            outOfStock;
    }

    // CATEGORY FILTER
    function updateCategoryFilter(products) {

        const selectedCategory = inventoryCategoryFilter.value;

        const categories = [
            ...new Set(
                products
                    .map(product => product.category)
                    .filter(Boolean)
            )
        ];

        inventoryCategoryFilter.innerHTML =
            '<option value="all">All Categories</option>';

        categories.sort().forEach(category => {

            const option = document.createElement("option");

            option.value = category;
            option.textContent = category;

            inventoryCategoryFilter.appendChild(option);
        });

        if (categories.includes(selectedCategory)) {
            inventoryCategoryFilter.value = selectedCategory;
        }
    }

    // ADJUSTMENT PRODUCT OPTIONS
    function updateAdjustmentProducts(products) {

        const selectedProduct = adjustProduct.value;

        adjustProduct.innerHTML =
            '<option value="">Choose a product</option>';

        products.forEach(product => {

            const option = document.createElement("option");

            option.value = product.id;
            option.textContent =
                `${product.name} (${product.sku})`;

            adjustProduct.appendChild(option);
        });

        if (products.some(product => product.id === selectedProduct)) {
            adjustProduct.value = selectedProduct;
        }
    }

// DISPLAY INVENTORY
    function displayInventory() {

        const products = getProducts();

        const searchTerm =
            inventorySearch.value.trim().toLowerCase();

        const selectedCategory =
            inventoryCategoryFilter.value;

        const selectedStatus =
            inventoryStockFilter.value;

        const filteredProducts = products.filter(product => {

            const matchesSearch = [
                product.name,
                product.sku,
                product.barcode
            ].some(value =>
                String(value || "").toLowerCase().includes(searchTerm)
            );

            const matchesCategory =
                selectedCategory === "all" ||
                product.category === selectedCategory;

            const status = getProductStatus(product);

            const matchesStatus =
                selectedStatus === "all" ||
                (selectedStatus === "in-stock" && status === "In Stock") ||
                (selectedStatus === "low-stock" && status === "Low Stock") ||
                (selectedStatus === "out-of-stock" && status === "Out of Stock");

            return matchesSearch && matchesCategory && matchesStatus;
        });

        if (filteredProducts.length === 0) {

            inventoryTableBody.innerHTML = `
                <tr>
                    <td colspan="7">No matching products found.</td>
                </tr>
            `;

        } else {

            inventoryTableBody.innerHTML = filteredProducts.map(product => {

                const status = getProductStatus(product);

                const statusClass =
                    status === "In Stock" ? "in-stock" :
                    status === "Low Stock" ? "low-stock" :
                    "out-of-stock";

                return `
                    <tr>
                        <td>${escapeHTML(product.name)}</td>
                        <td>${escapeHTML(product.sku)}</td>
                        <td>${escapeHTML(product.category)}</td>
                        <td>${Number(product.stockQuantity) || 0}</td>
                        <td>${Number(product.lowStockThreshold) || 0}</td>
                        <td>
                            <span class="stock-status ${statusClass}">
                                ${status}
                            </span>
                        </td>
                        <td>
                            <button
                                type="button"
                                class="primary-btn inventory-adjust-btn"
                                data-adjust-product="${escapeHTML(product.id)}"
                            >
                                Adjust
                            </button>
                        </td>
                    </tr>
                `;

            }).join("");
        }

        updateInventoryStatistics(products);
        updateCategoryFilter(products);
        updateAdjustmentProducts(products);
    }

    // DISPLAY STOCK MOVEMENT HISTORY
    function displayStockMovements() {
        const movements = getStockMovements();

        const selectedType = movementTypeFilter
        ? movementTypeFilter.value
        : "all"
        const searchTerm = movementSearch 
        ?
        movementSearch.value.trim().toLowerCase()
        : "";

        // Apply movement type and search filters
        const filteredMovements = movements.filter(movement => {
            const matchesType = selectedType === "all" || movement.type === selectedType;

            const productName = String(movement.productName || "").toLowerCase();
            const productSKU = String(movement.productSKU || "").toLowerCase();

            const matchesSearch = productName.includes(searchTerm) || productSKU.includes(searchTerm);
            return matchesType && matchesSearch;
        });

        // Sort newest movements first
        const sortedMovements = [...filteredMovements].sort((a, b) => {
            return new Date(b.date || 0) - new Date(a.date || 0);
        });

       // Calculate pagination
       const totalRecords = sortedMovements.length;
       const totalPages = Math.ceil(totalRecords / movementsPerPage);

       if (currentMovementPage > totalPages) {
          currentMovementPage = Math.max(1, totalPages);
       }
       const startIndex = (currentMovementPage - 1) * movementsPerPage;
       const endIndex = Math.min(startIndex + movementsPerPage, totalRecords);
       const paginatedMovements = sortedMovements.slice(startIndex, endIndex);

       // Update table
       if (paginatedMovements.length === 0) {
        stockMovementTableBody.innerHTML = `
        <tr>
        <td colspan="7">No matching stock movements found.</td>
        </tr>
        `;
       } else {
            stockMovementTableBody.innerHTML = sortedMovements.map(movement => {
            const date = movement.date 
            ? new
            Date(movement.date).toLocaleString()
            : "N/A";
            return `
            <tr>
            <td>${escapeHTML(date)}</td>
            <td>${escapeHTML(movement.productName)}</td>
            <td>${escapeHTML(movement.type)}</td>
            <td>${escapeHTML(movement.quantity) || 0}</td>
            <td>${escapeHTML(movement.previousStock) || 0}</td>
            <td>${escapeHTML(movement.newStock) || 0}</td>
            <td>${escapeHTML(movement.notes || "-")}</td>
            </tr>
            `;
        }).join("");
       }
       // Update pagination information
       if (movementPageInfo) {
        movementPageInfo.textContent = totalRecords === 0
        ? "Showing 0 of 0 records"
        : `Showing ${startIndex + 1}-${endIndex} of ${totalRecords} records`;
       }
       // Enable or disable pagination buttons 
       if (movementPrevBtn) {
        movementPrevBtn.disabled = currentMovementPage <= 1;
       }
       if (movementNextBtn) {
        movementNextBtn.disabled = currentMovementPage >= totalPages;
       }
    }


    // OPEN AND CLOSE ADJUSTMENT MODAL
   function openAdjustmentModal(productId = "") {

        stockAdjustmentForm.reset();

        updateAdjustmentProducts(getProducts());

        adjustProduct.value = productId;

        stockAdjustmentModal.hidden = false;
    }

    function closeAdjustmentModal() {
        stockAdjustmentModal.hidden = true;
        stockAdjustmentForm.reset();
    }

    adjustStockBtn.addEventListener("click", () => {
        openAdjustmentModal();
    });

    closeStockModal.addEventListener("click", closeAdjustmentModal);

    cancelStockAdjustment.addEventListener("click", closeAdjustmentModal);

    inventoryTableBody.addEventListener("click", event => {

        const button = event.target.closest("[data-adjust-product]");

        if (!button) return;

        openAdjustmentModal(button.dataset.adjustProduct);
    });

// SAVE STOCK ADJUSTMENT
    stockAdjustmentForm.addEventListener("submit", event => {

        event.preventDefault();

        const productId = adjustProduct.value;
        const type = adjustmentType.value
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-");

        const quantity = Number(adjustmentQuantity.value);
        const notes = adjustmentNotes.value.trim();

        if (!productId || !type || !Number.isInteger(quantity) || quantity < 1) {
            alert("Please complete all required fields with a valid quantity.");
            return;
        }

        const products = getProducts();

        const productIndex = products.findIndex(product => {
            return product.id === productId;
        });

        if (productIndex === -1) {
            alert("The selected product could not be found.");
            return;
        }

        const product = products[productIndex];

        const previousStock = Number(product.stockQuantity) || 0;

        let newStock = previousStock;
        let movementQuantity = quantity;
        let movementType = "";

       if (["stock-in", "stockin", "in"].includes(type)) {
        newStock = previousStock + quantity;
        movementType = "Stock In";
       } else if (["stock-out", "stockout", "out"].includes(type)) {
        if (quantity > previousStock) {
            alert("Stock Out quantity cannot exceed available stock.");
            return;
        }
        newStock = previousStock - quantity;
        movementType = "Stock Out";
       } else if (["correction", "stock-correction"].includes(type)) {
        newStock = quantity;
        movementQuantity = Math.abs(newStock - previousStock);
        movementType = "Stock Correction";
       } else {
        console.log("Selected adjustment value:", adjustmentType.value);
        alert("Please select a valid adjustment type.");
        return;
       }

        const updatedProduct = {
            ...product,
            stockQuantity: newStock,
            updatedAt: new Date().toISOString()
        };

        products[productIndex] = updatedProduct;

        const movement = {
            id: crypto.randomUUID
                ? crypto.randomUUID()
                : `MOV-${Date.now()}-${Math.random().toString(16).slice(2)}`,
            productId: product.id,
            productName: product.name,
            type: movementType,
            quantity: movementQuantity,
            previousStock: previousStock,
            newStock: newStock,
            notes: notes,
            date: new Date().toISOString()
        };

        const movements = getStockMovements();
        movements.push(movement);

        // Save both records and roll back if either save fails
        const originalProducts = Storage.get(STORAGE_KEYS.products);
        const originalMovements = Storage.get(STORAGE_KEYS.stockMovements);

        const productsSaved = saveProducts(products);

        if (!productsSaved) {
            alert("Unable to save the updated product stock.");
            return;
        }

        const movementsSaved = saveStockMovements(movements);

        if (!movementsSaved) {

            Storage.save(STORAGE_KEYS.products, originalProducts);

            alert(
                "The stock movement could not be saved. " +
                "The product quantity has been restored."
            );

            return;
        }

        closeAdjustmentModal();

        displayInventory();
        displayStockMovements();

        alert("Stock adjustment saved successfully.");
    });

    if (movementTypeFilter) {
            movementTypeFilter.addEventListener("change", () => {
                currentMovementPage = 1;
                displayStockMovements();
            });
        }

        if (movementSearch) {
            movementSearch.addEventListener("input", () => {
                currentMovementPage = 1;
                displayStockMovements();
            });
        }

        if (movementPrevBtn) {
            movementPrevBtn.addEventListener("click", () => {
                if (currentMovementPage > 1) {
                    currentMovementPage--;
                    displayStockMovements();
                }
            });
        }

        if (movementNextBtn) {
            movementNextBtn.addEventListener("click", () => {
                currentMovementPage++;
                displayStockMovements();
            });
        }

// SEARCH AND FILTER EVENTS
   inventorySearch.addEventListener("input", displayInventory);

    inventoryCategoryFilter.addEventListener("change", displayInventory);

    inventoryStockFilter.addEventListener("change", displayInventory);

// INITIALIZE INVENTORY
    displayInventory();
    displayStockMovements();

});
