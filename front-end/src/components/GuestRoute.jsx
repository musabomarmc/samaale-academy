import { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useApi } from "../context/api.context.jsx";
import { dashboardPath } from "../utils/roles.js";

// Pages for people without an account (sign-in, sign-up). Anyone already signed in is sent to their
// dashboard, so a learner cannot open the instructor application. Only checked when the page opens,
// so it does not interfere with the redirect that follows a successful sign-in.
const GuestRoute = () => {
    const { user } = useApi();
    const [signedInOnArrival] = useState(user);
    return signedInOnArrival ? <Navigate to={dashboardPath(signedInOnArrival)} replace /> : <Outlet />;
};

export default GuestRoute;
