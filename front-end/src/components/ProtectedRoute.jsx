import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useApi } from "../context/api.context.jsx";
import { useRbac } from "../context/rbac.context.jsx";

// program: "online" | "offline" keeps teachers of the other side out (admins and everyone else pass)
const ProtectedRoute = ({ requiredRoles, program }) => {
    const { user, signedOutAt } = useApi();
    const { hasAnyRole } = useRbac();
    const location = useLocation();

    // Remember where the visitor was going, so sign-in can send them back there
    if (!user) {
        // After a deliberate sign-out, leave protected pages for the home page
        if (signedOutAt === location.pathname) return <Navigate to="/" replace />;
        return <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search }} />;
    }

    if (requiredRoles && !hasAnyRole(requiredRoles)) {
        return <Navigate to="/unauthorized" replace />;
    }

    if (program && user.role === "teacher" && (user.teacher?.program === "offline" ? "offline" : "online") !== program) {
        return <Navigate to="/unauthorized" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
