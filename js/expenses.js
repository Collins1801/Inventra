document.addEventListener("DOMContentLoaded", () => {

    const addExpenseBtn = document.getElementById("addExpenseBtn");

    const expenseModal = document.getElementById("expenseModal");
    const expenseForm = document.getElementById("expenseForm");
    const expenseModalTitle = document.getElementById("expenseModalTitle");

    const closeExpenseModal = document.getElementById("closeExpenseModal");
    const cancelExpenseForm = document.getElementById("cancelExpenseForm");

    const expenseTitle = document.getElementById("expenseTitle");
    const expenseCategory = document.getElementById("expenseCategory");
    const expenseAmount = document.getElementById("expenseAmount");
    const expensePaymentMethod = document.getElementById("expensePaymentMethod");
    const expenseDate = document.getElementById("expenseDate");
    const expenseNotes = document.getElementById("expenseNotes");

    const expenseSearch = document.getElementById("expenseSearch");
    const expenseCategoryFilter = document.getElementById("expenseCategoryFilter");
    const expensesTableBody = document.getElementById("expensesTableBody");

    const totalExpensesElement = document.getElementById("totalExpenses");
    const monthlyExpensesElement = document.getElementById("monthlyExpenses");
    const expenseTransactionsElement = document.getElementById("expenseTransactions");


    let editingExpenseId = null;

    // STORAGE

    function getExpenses() {
        return Storage.get(STORAGE_KEYS.expenses) || [];
    }

    function saveExpenses(expenses) {
        return Storage.save(STORAGE_KEYS.expenses, expenses);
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
        const currency = settings.currency || "NGN";

        try {
            return new Intl.NumberFormat("en-NG", {
                style: "currency",
                currency: currency
            }).format(Number(amount) || 0);
        } catch (error) {
            return "₦" + (Number(amount) || 0).toLocaleString("en-NG", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        }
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

    function generateExpenseId() {
        if (crypto.randomUUID) {
            return crypto.randomUUID();
        }

        return "EXP-" + Date.now();
    }

    function openModal() {
        expenseModal.style.display = "flex";
    }

    function closeModal() {
        expenseModal.style.display = "none";
    }

    // STATISTICS

    function updateExpenseStatistics() {

        const expenses = getExpenses();

        const totalAmount = expenses.reduce((total, expense) => {
            return total + Number(expense.amount || 0);
        }, 0);

        const currentDate = new Date();

        const monthlyAmount = expenses.reduce((total, expense) => {

            const expenseDateValue = new Date(expense.date);

            const isCurrentMonth =
                expenseDateValue.getMonth() === currentDate.getMonth() &&
                expenseDateValue.getFullYear() === currentDate.getFullYear();

            if (isCurrentMonth) {
                return total + Number(expense.amount || 0);
            }

            return total;

        }, 0);

        totalExpensesElement.textContent = formatMoney(totalAmount);

        monthlyExpensesElement.textContent = formatMoney(monthlyAmount);

        expenseTransactionsElement.textContent = expenses.length;
    }


    // DISPLAY EXPENSES

    function displayExpenses() {

        const expenses = getExpenses();

        const searchValue = expenseSearch.value.trim().toLowerCase();

        const categoryValue = expenseCategoryFilter.value;

        const filteredExpenses = expenses
            .filter(expense => {

                const matchesSearch =
                    (expense.title || "").toLowerCase().includes(searchValue) ||
                    (expense.category || "").toLowerCase().includes(searchValue) ||
                    (expense.paymentMethod || "").toLowerCase().includes(searchValue) ||
                    (expense.notes || "").toLowerCase().includes(searchValue);

                const matchesCategory =
                    categoryValue === "all" ||
                    expense.category === categoryValue;

                return matchesSearch && matchesCategory;
            })
            .sort((a, b) => new Date(b.date) - new Date(a.date));

        if (filteredExpenses.length === 0) {

            expensesTableBody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align:center; padding:30px;">
                        No expenses found.
                    </td>
                </tr>
            `;

            updateExpenseStatistics();
            return;
        }

        expensesTableBody.innerHTML = filteredExpenses.map(expense => {

            return `
                <tr>

                    <td>${escapeHTML(expense.title)}</td>

                    <td>${escapeHTML(expense.category)}</td>

                    <td>${formatMoney(expense.amount)}</td>

                    <td>${escapeHTML(expense.paymentMethod)}</td>

                    <td>${formatDate(expense.date)}</td>

                    <td>${escapeHTML(expense.notes || "N/A")}</td>

                    <td>

                        <button
                            type="button"
                            class="expense-action-btn edit-expense-btn"
                            data-id="${escapeHTML(expense.id)}">
                            Edit
                        </button>

                        <button
                            type="button"
                            class="expense-action-btn delete-expense-btn"
                            data-id="${escapeHTML(expense.id)}">
                            Delete
                        </button>

                    </td>

                </tr>
            `;
        }).join("");

        updateExpenseStatistics();
    }

    // RESET FORM

    function resetExpenseForm() {

        expenseForm.reset();

        editingExpenseId = null;

        expenseModalTitle.textContent = "Add Expense";

        expenseForm.querySelector('button[type="submit"]').textContent =
            "Save Expense";

        expenseDate.value = new Date().toISOString().split("T")[0];
    }

    // ADD EXPENSE

    addExpenseBtn.addEventListener("click", () => {

        resetExpenseForm();

        openModal();
    });


    // SAVE EXPENSE

    expenseForm.addEventListener("submit", event => {

        event.preventDefault();

        const title = expenseTitle.value.trim();
        const category = expenseCategory.value;
        const amount = Number(expenseAmount.value);
        const paymentMethod = expensePaymentMethod.value;
        const date = expenseDate.value;
        const notes = expenseNotes.value.trim();

        if (!title || !category || !paymentMethod || !date) {
            alert("Please complete all required fields.");
            return;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            alert("Please enter a valid expense amount greater than zero.");
            return;
        }

        const expenses = getExpenses();

        if (editingExpenseId) {

            const expenseIndex = expenses.findIndex(expense =>
                expense.id === editingExpenseId
            );

            if (expenseIndex !== -1) {

                expenses[expenseIndex] = {
                    ...expenses[expenseIndex],
                    title,
                    category,
                    amount,
                    paymentMethod,
                    date,
                    notes
                };
            }

        } else {

            const newExpense = {
                id: generateExpenseId(),
                title,
                category,
                amount,
                paymentMethod,
                date,
                notes,
                dateAdded: new Date().toISOString()
            };

            expenses.unshift(newExpense);
        }

        if (!saveExpenses(expenses)) {
            alert("Unable to save expense. Please try again.");
            return;
        }

        closeModal();

        resetExpenseForm();

        displayExpenses();

        alert(
            editingExpenseId
                ? "Expense updated successfully."
                : "Expense recorded successfully."
        );
    });

    // EDIT EXPENSE

    function editExpense(expenseId) {

        const expense = getExpenses().find(expense =>
            expense.id === expenseId
        );

        if (!expense) {
            return;
        }

        editingExpenseId = expenseId;

        expenseTitle.value = expense.title || "";
        expenseCategory.value = expense.category || "";
        expenseAmount.value = expense.amount || "";
        expensePaymentMethod.value = expense.paymentMethod || "";
        expenseDate.value = expense.date || "";
        expenseNotes.value = expense.notes || "";

        expenseModalTitle.textContent = "Edit Expense";

        expenseForm.querySelector('button[type="submit"]').textContent =
            "Update Expense";

        openModal();
    }

    // DELETE EXPENSE

    function deleteExpense(expenseId) {

        const expenses = getExpenses();

        const expense = expenses.find(expense =>
            expense.id === expenseId
        );

        if (!expense) {
            return;
        }

        const confirmDelete = confirm(
            `Are you sure you want to delete "${expense.title}"?`
        );

        if (!confirmDelete) {
            return;
        }

        const updatedExpenses = expenses.filter(expense =>
            expense.id !== expenseId
        );

        if (!saveExpenses(updatedExpenses)) {
            alert("Unable to delete expense. Please try again.");
            return;
        }

        displayExpenses();

        alert("Expense deleted successfully.");
    }


    // TABLE ACTIONS

    expensesTableBody.addEventListener("click", event => {

        const button = event.target.closest("button");

        if (!button) {
            return;
        }

        const expenseId = button.dataset.id;

        if (button.classList.contains("edit-expense-btn")) {
            editExpense(expenseId);
        }

        if (button.classList.contains("delete-expense-btn")) {
            deleteExpense(expenseId);
        }
    });


    // SEARCH AND FILTER

    expenseSearch.addEventListener("input", displayExpenses);

    expenseCategoryFilter.addEventListener("change", displayExpenses);

    // MODAL CLOSE BUTTONS

    closeExpenseModal.addEventListener("click", () => {

        closeModal();

        resetExpenseForm();
    });

    cancelExpenseForm.addEventListener("click", () => {

        closeModal();

        resetExpenseForm();
    });

    expenseModal.addEventListener("click", event => {

        if (event.target === expenseModal) {

            closeModal();

            resetExpenseForm();
        }
    });

    resetExpenseForm();

    displayExpenses();

});
