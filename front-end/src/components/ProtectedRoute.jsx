import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useApi } from "../context/api.context.jsx";
import { useRbac } from "../context/rbac.context.jsx";
import { adminCan } from "../utils/roles.js";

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

// A page of the admin area that needs a part of the admin's access level (config/adminAccess.js on the server):
//   <Route path="/admin/finance" element={<AdminArea area="finance"><AdminFinanceReport /></AdminArea>} />
// Teachers who reach a shared page (e.g. reports) are not admins and pass; the page's own role check applies.
export const AdminArea = ({ area, children }) => {
    const { user } = useApi();
    if (user?.role === "admin" && !adminCan(user, area)) return <Navigate to="/unauthorized" replace />;
    return children;
};
