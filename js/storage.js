const STORAGE_KEYS = {
    products: "inventra_products",
    categories: "inventra_categories",
    suppliers: "inventra_suppliers",
    customers: "inventra_customers",
    sales: "inventra_sales",
    expenses: "inventra_expenses",
    stockMovements: "inventra_stock_movements",
    settings: "inventra_settings"
};
const Storage = {
    get(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error("Error reading stored data:", error);
            return [];
        }
    },
    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error("Error saving data:", error);
            return false;
        }
    },
    remove(key) {
        localStorage.removeItem(key);
    }
}