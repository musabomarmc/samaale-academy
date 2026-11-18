import { alert } from "./alerts.js";

// Answers a request that failed inside a controller.
// An id in the address that is not a real database id (a CastError) means the thing does not exist: 404.
// Anything else is logged and answered as a server error; the details go to the visitor only outside production.
export const serverError = (res, error) => {
    if (error?.name === "CastError") return res.status(404).json({ success: false, message: "Not found" });
    console.error("Server error:", error);
    alert("Server error", error);
    return res.status(500).json({ success: false, message: "Server error", ...(process.env.NODE_ENV !== "production" && { error: error?.message }) });
};
