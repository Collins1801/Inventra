document.addEventListener("DOMContentLoaded", () => {

    const businessSettingsForm = document.getElementById("businessSettingsForm");
    const generalSettingsForm = document.getElementById("generalSettingsForm");

    const businessName = document.getElementById("businessName");
    const businessEmail = document.getElementById("businessEmail");
    const businessPhone = document.getElementById("businessPhone");
    const businessAddress = document.getElementById("businessAddress");

    const currency = document.getElementById("currency");
    const dateFormat = document.getElementById("dateFormat");
    const lowStockAlert = document.getElementById("lowStockAlert");

    // LOAD SAVED SETTINGS

    function getSettings() {

        const settings = Storage.get(STORAGE_KEYS.settings);

        if (
            settings &&
            typeof settings === "object" &&
            !Array.isArray(settings)
        ) {
            return settings;
        }

        return {};
    }


    function loadSettings() {

        const settings = getSettings();

        // Business Profile

        businessName.value = settings.businessName || "";
        businessEmail.value = settings.businessEmail || "";
        businessPhone.value = settings.businessPhone || "";
        businessAddress.value = settings.businessAddress || "";

        // General Preferences

        currency.value = settings.currency || "NGN";
        dateFormat.value = settings.dateFormat || "DD/MM/YYYY";

        lowStockAlert.value =
            settings.lowStockThreshold !== undefined
                ? settings.lowStockThreshold
                : 5;

    }

    // SAVE BUSINESS PROFILe

    businessSettingsForm.addEventListener("submit", (event) => {

        event.preventDefault();

        const settings = getSettings();

        settings.businessName = businessName.value.trim();
        settings.businessEmail = businessEmail.value.trim();
        settings.businessPhone = businessPhone.value.trim();
        settings.businessAddress = businessAddress.value.trim();

        const saved = Storage.save(STORAGE_KEYS.settings, settings);

        if (saved) {
            alert("Business profile saved successfully!");
        } else {
            alert("Unable to save business profile. Please try again.");
        }

    });

    // SAVE GENERAL PREFERENCES

    generalSettingsForm.addEventListener("submit", (event) => {

        event.preventDefault();

        const threshold = Number(lowStockAlert.value);

        if (!Number.isFinite(threshold) || threshold < 0) {
            alert("Please enter a valid low stock threshold.");
            return;
        }

        const settings = getSettings();

        settings.currency = currency.value;
        settings.dateFormat = dateFormat.value;
        settings.lowStockThreshold = threshold;

        const saved = Storage.save(STORAGE_KEYS.settings, settings);

        if (saved) {
            alert("General preferences saved successfully!");
        } else {
            alert("Unable to save preferences. Please try again.");
        }

    });

    // INITIALIZE SETTINGS

    loadSettings();

});

