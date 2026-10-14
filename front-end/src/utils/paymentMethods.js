import { tr } from "../i18n/online.js";
// Display names for the payment services (the numbers themselves come from the server's plan catalog)
export const METHOD_NAMES = {
    evc: "EVC Plus",
    merchant: "EVC Plus Merchant",
    zaad: "Zaad",
    sahal: "Sahal",
    edahab: "eDahab",
    get card() { return tr("Mastercard / Visa"); }
};
