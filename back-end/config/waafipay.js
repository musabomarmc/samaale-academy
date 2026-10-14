import crypto from "crypto";

// WaafiPay Hosted Payment Page (https://docs.waafipay.com/hpp-api): learners type their card details
// on WaafiPay's own secure page, so card numbers never reach this server.
//
// .env:
//   WAAFIPAY_MERCHANT_UID   merchant UID from WaafiPay
//   WAAFIPAY_STORE_ID       store ID (a number)
//   WAAFIPAY_HPP_KEY        HPP key
//   WAAFIPAY_ENV            "production" for live payments (anything else uses the sandbox)
//   WAAFIPAY_CARD_METHOD    payment method sent to WaafiPay for cards (default CREDIT_CARD)
//   APP_URL                 the site's public address, where WaafiPay sends learners back (e.g. https://samaaleacademy.com)
//   WAAFIPAY_ENDPOINT       optional: a different API address (only for testing against a mock)

const ENDPOINTS = {
    sandbox: "https://sandbox.waafipay.com/asm",
    production: "https://api.waafipay.net/asm"
};

const credentials = () => ({
    merchantUid: process.env.WAAFIPAY_MERCHANT_UID,
    storeId: Number(process.env.WAAFIPAY_STORE_ID),
    hppKey: process.env.WAAFIPAY_HPP_KEY
});

// Card payments are offered only when the academy's WaafiPay account is connected
export const cardPaymentsEnabled = () => {
    const { merchantUid, storeId, hppKey } = credentials();
    return Boolean(merchantUid && storeId && hppKey && process.env.APP_URL);
};

export class WaafiPayError extends Error {}

const call = async (serviceName, serviceParams) => {
    const endpoint = process.env.WAAFIPAY_ENDPOINT || (process.env.WAAFIPAY_ENV === "production" ? ENDPOINTS.production : ENDPOINTS.sandbox);
    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            schemaVersion: "1.0",
            requestId: crypto.randomUUID(),
            timestamp: String(Math.floor(Date.now() / 1000)),
            channelName: "WEB",
            serviceName,
            serviceParams: { ...credentials(), ...serviceParams }
        }),
        signal: AbortSignal.timeout(20000)
    });
    const data = await response.json().catch(() => null);
    // 2001 = RCS_SUCCESS
    if (!data || String(data.responseCode) !== "2001") {
        throw new WaafiPayError(data?.responseMsg || `WaafiPay answered with HTTP ${response.status}`);
    }
    return data.params || {};
};

// Opens a payment on WaafiPay's page. Returns { hppUrl, orderId }.
export const startCardPayment = async ({ referenceId, amount, description }) => {
    const back = (result) => `${process.env.APP_URL.replace(/\/$/, "")}/checkout/card-return?ref=${encodeURIComponent(referenceId)}&result=${result}`;
    const params = await call("HPP_PURCHASE", {
        paymentMethod: process.env.WAAFIPAY_CARD_METHOD || "CREDIT_CARD",
        hppSuccessCallbackUrl: back("success"),
        hppFailureCallbackUrl: back("failure"),
        hppRespDataFormat: 2, // 2 = GET: the learner's browser comes back to the URLs above
        transactionInfo: { referenceId, invoiceId: referenceId, amount, currency: "USD", description }
    });
    if (!params.hppUrl) throw new WaafiPayError("WaafiPay did not return a payment page");
    return { hppUrl: params.hppUrl, orderId: params.orderId };
};

// Asks WaafiPay what happened to a payment. Returns { approved, amount, currency, transactionId, status }.
export const cardPaymentResult = async (referenceId) => {
    const params = await call("HPP_GETTRANINFO", { referenceId });
    const status = String(params.status || params.tranStatusDesc || "");
    return {
        approved: status.toLowerCase() === "approved",
        status,
        amount: Number(params.tranAmount ?? params.amount),
        currency: params.currency,
        transactionId: params.transactionId ? String(params.transactionId) : null
    };
};
