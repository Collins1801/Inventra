document.addEventListener("DOMContentLoaded", () => {

    const addSupplierBtn = document.getElementById("addSupplierBtn");

    const supplierModal = document.getElementById("supplierModal");
    const supplierForm = document.getElementById("supplierForm");
    const supplierModalTitle = document.getElementById("supplierModalTitle");

    const closeSupplierModal = document.getElementById("closeSupplierModal");
    const cancelSupplierForm = document.getElementById("cancelSupplierForm");

    const supplierName = document.getElementById("supplierName");
    const supplierContactPerson = document.getElementById("supplierContactPerson");
    const supplierPhone = document.getElementById("supplierPhone");
    const supplierEmail = document.getElementById("supplierEmail");
    const supplierAddress = document.getElementById("supplierAddress");
    const supplierNotes = document.getElementById("supplierNotes");
    const supplierStatus = document.getElementById("supplierStatus");

    const suppliersTableBody = document.getElementById("suppliersTableBody");
    const supplierSearch = document.getElementById("supplierSearch");
    const supplierStatusFilter = document.getElementById("supplierStatusFilter");

    const totalSuppliers = document.getElementById("totalSuppliers");
    const activeSuppliers = document.getElementById("activeSuppliers");
    const newSuppliers = document.getElementById("newSuppliers");

    const supplierProfileModal = document.getElementById("supplierProfileModal");
    const supplierProfileTitle = document.getElementById("supplierProfileTitle");
    const supplierProfileContent = document.getElementById("supplierProfileContent");

    const closeSupplierProfile = document.getElementById("closeSupplierProfile");
    const closeSupplierProfileBtn = document.getElementById("closeSupplierProfileBtn");

    const supplierProductsModal = document.getElementById("supplierProductsModal");
    const supplierProductsTitle = document.getElementById("supplierProductsTitle");
    const supplierProductsContent = document.getElementById("supplierProductsContent");

    const closeSupplierProducts = document.getElementById("closeSupplierProducts");
    const closeSupplierProductsBtn = document.getElementById("closeSupplierProductsBtn");



    let editingSupplierId = null;

    // STORAGE

    function getSuppliers() {
        return Storage.get(STORAGE_KEYS.suppliers) || [];
    }

    function saveSuppliers(suppliers) {
        return Storage.save(STORAGE_KEYS.suppliers, suppliers);
    }

    function getProducts() {
        return Storage.get(STORAGE_KEYS.products) || [];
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

    function formatDate(date) {
        if (!date) {
            return "N/A";
        }

        const parsedDate = new Date(date);

        if (isNaN(parsedDate.getTime())) {
            return "N/A";
        }

        return parsedDate.toLocaleDateString("en-NG", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function generateSupplierId() {
        if (crypto.randomUUID) {
            return crypto.randomUUID();
        }

        return "SUP-" + Date.now();
    }

    function openModal(modal) {
        modal.style.display = "flex";
    }

    function closeModal(modal) {
        modal.style.display = "none";
    }

    // STATISTICS

    function updateSupplierStatistics() {
        const suppliers = getSuppliers();

        const activeCount = suppliers.filter(supplier =>
            supplier.status === "Active"
        ).length;

        const currentDate = new Date();

        const newCount = suppliers.filter(supplier => {
            const dateAdded = new Date(supplier.dateAdded);

            return (
                !isNaN(dateAdded.getTime()) &&
                dateAdded.getMonth() === currentDate.getMonth() &&
                dateAdded.getFullYear() === currentDate.getFullYear()
            );
        }).length;

        totalSuppliers.textContent = suppliers.length;
        activeSuppliers.textContent = activeCount;
        newSuppliers.textContent = newCount;
    }


    // DISPLAY SUPPLIERS
   
    function displaySuppliers() {
        const suppliers = getSuppliers();

        const searchValue = supplierSearch.value
            .trim()
            .toLowerCase();

        const statusValue = supplierStatusFilter.value;

        const filteredSuppliers = suppliers.filter(supplier => {

            const matchesSearch =
                (supplier.name || "").toLowerCase().includes(searchValue) ||
                (supplier.contactPerson || "").toLowerCase().includes(searchValue) ||
                (supplier.phone || "").toLowerCase().includes(searchValue) ||
                (supplier.email || "").toLowerCase().includes(searchValue);

            const matchesStatus =
                statusValue === "all" ||
                supplier.status === statusValue;

            return matchesSearch && matchesStatus;
        });

        if (filteredSuppliers.length === 0) {
            suppliersTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="supplier-empty-state">
                        No suppliers found.
                    </td>
                </tr>
            `;

            updateSupplierStatistics();
            return;
        }

        suppliersTableBody.innerHTML = filteredSuppliers.map(supplier => {

            const statusClass =
                supplier.status === "Active" ? "active" : "inactive";

            return `
                <tr>

                    <td>${escapeHTML(supplier.name)}</td>

                    <td>${escapeHTML(supplier.contactPerson || "N/A")}</td>

                    <td>${escapeHTML(supplier.phone || "N/A")}</td>

                    <td>${escapeHTML(supplier.email || "N/A")}</td>

                    <td>${formatDate(supplier.dateAdded)}</td>

                    <td>
                        <span class="supplier-status ${statusClass}">
                            ${escapeHTML(supplier.status)}
                        </span>
                    </td>

                    <td>

                        <button
                            class="supplier-action-btn view-supplier-btn"
                            data-id="${escapeHTML(supplier.id)}">
                            View
                        </button>

                        <button
                            class="supplier-action-btn view-supplier-products-btn"
                            data-id="${escapeHTML(supplier.id)}">
                            Products
                        </button>

                        <button
                            class="supplier-action-btn edit-supplier-btn"
                            data-id="${escapeHTML(supplier.id)}">
                            Edit
                        </button>

                        <button
                            class="supplier-action-btn delete-supplier-btn"
                            data-id="${escapeHTML(supplier.id)}">
                            Delete
                        </button>

                    </td>

                </tr>
            `;
        }).join("");

        updateSupplierStatistics();
    }


    // RESET FORM

    function resetSupplierForm() {
        supplierForm.reset();

        editingSupplierId = null;

        supplierModalTitle.textContent = "Add Supplier";

        document.getElementById("saveSupplierBtn").textContent =
            "Save Supplier";
    }

    // OPEN ADD SUPPLIER MODAL

    addSupplierBtn.addEventListener("click", () => {
        resetSupplierForm();
        openModal(supplierModal);
    });

    // SAVE SUPPLIER

    supplierForm.addEventListener("submit", event => {

        event.preventDefault();

        const suppliers = getSuppliers();

        const name = supplierName.value.trim();
        const contactPerson = supplierContactPerson.value.trim();
        const phone = supplierPhone.value.trim();
        const email = supplierEmail.value.trim();
        const address = supplierAddress.value.trim();
        const notes = supplierNotes.value.trim();
        const status = supplierStatus.value;

        if (!name || !phone) {
            alert("Please enter the supplier name and phone number.");
            return;
        }

        const duplicateSupplier = suppliers.find(supplier => {

            const sameName =
                supplier.name.toLowerCase() === name.toLowerCase();

            return sameName && supplier.id !== editingSupplierId;
        });

        if (duplicateSupplier) {
            alert("A supplier with this name already exists.");
            return;
        }

        const duplicatePhone = suppliers.find(supplier => {

            const samePhone = supplier.phone === phone;

            return samePhone && supplier.id !== editingSupplierId;
        });

        if (duplicatePhone) {
            alert("This phone number already belongs to another supplier.");
            return;
        }

        if (editingSupplierId) {

            const supplierIndex = suppliers.findIndex(supplier =>
                supplier.id === editingSupplierId
            );

            if (supplierIndex !== -1) {

                suppliers[supplierIndex] = {
                    ...suppliers[supplierIndex],
                    name,
                    contactPerson,
                    phone,
                    email,
                    address,
                    notes,
                    status
                };
            }

        } else {

            const newSupplier = {
                id: generateSupplierId(),
                name,
                contactPerson,
                phone,
                email,
                address,
                notes,
                status,
                dateAdded: new Date().toISOString()
            };

            suppliers.unshift(newSupplier);
        }

        if (!saveSuppliers(suppliers)) {
            alert("Unable to save supplier. Please try again.");
            return;
        }

        closeModal(supplierModal);
        resetSupplierForm();

        displaySuppliers();

        alert(
            editingSupplierId
                ? "Supplier updated successfully."
                : "Supplier added successfully."
        );
    });


    // EDIT SUPPLIER

    function editSupplier(supplierId) {

        const supplier = getSuppliers().find(supplier =>
            supplier.id === supplierId
        );

        if (!supplier) {
            return;
        }

        editingSupplierId = supplierId;

        supplierName.value = supplier.name || "";
        supplierContactPerson.value = supplier.contactPerson || "";
        supplierPhone.value = supplier.phone || "";
        supplierEmail.value = supplier.email || "";
        supplierAddress.value = supplier.address || "";
        supplierNotes.value = supplier.notes || "";
        supplierStatus.value = supplier.status || "Active";

        supplierModalTitle.textContent = "Edit Supplier";

        document.getElementById("saveSupplierBtn").textContent =
            "Update Supplier";

        openModal(supplierModal);
    }

    // DELETE SUPPLIER

    function deleteSupplier(supplierId) {

        const suppliers = getSuppliers();

        const supplier = suppliers.find(supplier =>
            supplier.id === supplierId
        );

        if (!supplier) {
            return;
        }

        const confirmDelete = confirm(
            `Are you sure you want to delete ${supplier.name}?`
        );

        if (!confirmDelete) {
            return;
        }

        const updatedSuppliers = suppliers.filter(supplier =>
            supplier.id !== supplierId
        );

        if (!saveSuppliers(updatedSuppliers)) {
            alert("Unable to delete supplier.");
            return;
        }

        displaySuppliers();

        alert("Supplier deleted successfully.");
    }

    // SUPPLIER PROFILE

    function displaySupplierProfile(supplierId) {

        const supplier = getSuppliers().find(supplier =>
            supplier.id === supplierId
        );

        if (!supplier) {
            return;
        }

        supplierProfileTitle.textContent = supplier.name;

        supplierProfileContent.innerHTML = `

            <div class="supplier-profile-section">

                <h3>Contact Information</h3>

                <p><strong>Supplier:</strong> ${escapeHTML(supplier.name)}</p>

                <p><strong>Contact Person:</strong>
                    ${escapeHTML(supplier.contactPerson || "N/A")}
                </p>

                <p><strong>Phone:</strong>
                    ${escapeHTML(supplier.phone || "N/A")}
                </p>

                <p><strong>Email:</strong>
                    ${escapeHTML(supplier.email || "N/A")}
                </p>

                <p><strong>Address:</strong>
                    ${escapeHTML(supplier.address || "N/A")}
                </p>

                <p><strong>Status:</strong>
                    ${escapeHTML(supplier.status)}
                </p>

                <p><strong>Date Added:</strong>
                    ${formatDate(supplier.dateAdded)}
                </p>

            </div>

            <div class="supplier-profile-section">

                <h3>Additional Notes</h3>

                <p>${escapeHTML(supplier.notes || "No additional notes.")}</p>

            </div>

        `;

        openModal(supplierProfileModal);
    }

    // SUPPLIER PRODUCTS

    function displaySupplierProducts(supplierId) {

        const supplier = getSuppliers().find(supplier =>
            supplier.id === supplierId
        );

        if (!supplier) {
            return;
        }

        const products = getProducts();

        const supplierProducts = products.filter(product => {

            return (
                product.supplier === supplier.name ||
                product.supplierName === supplier.name ||
                product.supplierId === supplier.id
            );
        });

        supplierProductsTitle.textContent =
            `${supplier.name} - Products`;

        if (supplierProducts.length === 0) {

            supplierProductsContent.innerHTML = `
                <div class="supplier-empty-state">
                    No products are currently linked to this supplier.
                </div>
            `;

        } else {

            supplierProductsContent.innerHTML = `

                <div class="supplier-products-section">

                    <h3>Products Supplied</h3>

                    <div class="table-container">

                        <table>

                            <thead>
                                <tr>
                                    <th>Product Name</th>
                                    <th>SKU</th>
                                    <th>Stock Quantity</th>
                                    <th>Cost Price</th>
                                </tr>
                            </thead>

                            <tbody>

                                ${supplierProducts.map(product => `
                                    <tr>
                                        <td>${escapeHTML(product.productName || product.name || "N/A")}</td>
                                        <td>${escapeHTML(product.sku || "N/A")}</td>
                                        <td>${escapeHTML(product.quantity ?? "0")}</td>
                                        <td>${escapeHTML(product.costPrice ?? product.cost ?? "N/A")}</td>
                                    </tr>
                                `).join("")}

                            </tbody>

                        </table>

                    </div>

                </div>

            `;
        }

        openModal(supplierProductsModal);
    }

    // TABLE ACTIONS
    
    suppliersTableBody.addEventListener("click", event => {

        const button = event.target.closest("button");

        if (!button) {
            return;
        }

        const supplierId = button.dataset.id;

        if (button.classList.contains("view-supplier-btn")) {
            displaySupplierProfile(supplierId);
        }

        if (button.classList.contains("view-supplier-products-btn")) {
            displaySupplierProducts(supplierId);
        }

        if (button.classList.contains("edit-supplier-btn")) {
            editSupplier(supplierId);
        }

        if (button.classList.contains("delete-supplier-btn")) {
            deleteSupplier(supplierId);
        }
    });


    // SEARCH AND FILTER
    supplierSearch.addEventListener("input", displaySuppliers);

    supplierStatusFilter.addEventListener("change", displaySuppliers);


    // MODAL CLOSE BUTTONS

    closeSupplierModal.addEventListener("click", () => {
        closeModal(supplierModal);
    });

    cancelSupplierForm.addEventListener("click", () => {
        closeModal(supplierModal);
        resetSupplierForm();
    });

    closeSupplierProfile.addEventListener("click", () => {
        closeModal(supplierProfileModal);
    });

    closeSupplierProfileBtn.addEventListener("click", () => {
        closeModal(supplierProfileModal);
    });

    closeSupplierProducts.addEventListener("click", () => {
        closeModal(supplierProductsModal);
    });

    closeSupplierProductsBtn.addEventListener("click", () => {
        closeModal(supplierProductsModal);
    });


    // CLOSE MODALS WHEN CLICKING OUTSIDE

    [supplierModal, supplierProfileModal, supplierProductsModal]
        .forEach(modal => {

            modal.addEventListener("click", event => {

                if (event.target === modal) {
                    closeModal(modal);
                }

            });

        });

    displaySuppliers();

});
