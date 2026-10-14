import { createContext, useContext, useMemo } from 'react';
import { useApi } from "./api.context.jsx";

const RbacContext = createContext();

// Client-side feature visibility only. API routes enforce authorization independently.
const FEATURES = {
    buyPlans: ["guest", "student"],
};

const READ = ["view"];
const MANAGE = ["view", "create", "edit", "update", "delete"];
const rolePermissions = {
    student: {
        Home: READ,
        Courses: READ,
        MyCourses: READ,
        MyPlan: READ,
        Checkout: ["view", "create"],
        Certificates: READ,
        Notifications: READ,
        Profile: ["view", "edit", "update"],
        Devices: ["view", "delete"],
        OnlineCourses: READ,
        OnlineApplications: ["view", "create"],
        Classroom: READ,
    },
    teacher: {
        Home: ["view", "edit"],
        Courses: READ,
        MyCourses: READ,
        Certificates: READ,
        Notifications: READ,
        Profile: ["view", "edit", "update"],
        Devices: ["view", "delete"],
        OnlineDashboard: READ,
        OnlineCourses: READ,
        CourseManagement: MANAGE,
        Students: READ,
        Attendance: ["view", "create", "edit", "update"],
        Lessons: MANAGE,
        Reports: READ,
        MyPayments: READ,
        Classroom: READ,
    },
    admin: {
        Home: ["view", "edit", "delete", "update"],
        Courses: MANAGE,
        MyCourses: READ,
        MyPlan: READ,
        Certificates: READ,
        Notifications: READ,
        Profile: ["view", "edit", "update"],
        Devices: ["view", "delete"],
        OnlineDashboard: READ,
        OnlineCourses: READ,
        CourseManagement: MANAGE,
        Applications: MANAGE,
        Students: MANAGE,
        Teachers: MANAGE,
        Attendance: MANAGE,
        Lessons: MANAGE,
        Reports: READ,
        TeacherPayments: MANAGE,
        OnlineSettings: MANAGE,
        Users: MANAGE,
        Approvals: MANAGE,
        Payments: MANAGE,
        LegalPages: MANAGE,
    },
};

export const RbacProvider = ({ children }) => {
    const { user } = useApi();
    const userPermissions = useMemo(() => {
        const base = rolePermissions[user?.role] || {};
        const result = Object.fromEntries(Object.entries(base).map(([resource, actions]) => [resource, [...actions]]));

        // Explicit grants may extend a signed-in account's role defaults. Admin-only routes
        // still require the admin role in App.jsx and on the server.
        if (Array.isArray(user?.permissions)) {
            for (const entry of user.permissions) {
                if (typeof entry !== "string") continue;
                const separator = entry.lastIndexOf(":");
                if (separator < 1) continue;
                const resource = entry.slice(0, separator);
                const action = entry.slice(separator + 1);
                if (!action) continue;
                result[resource] = [...new Set([...(result[resource] || []), action])];
            }
        }
        return result;
    }, [user]);

    const hasPermission = (resource, action) => Boolean(
        user && userPermissions[resource]?.includes(action)
    );

    const hasAnyPermission = (resource, actions = []) =>
        Boolean(user && actions.some((action) => hasPermission(resource, action)));

    const hasAllPermissions = (resource, actions = []) =>
        Boolean(user && actions.length > 0 && actions.every((action) => hasPermission(resource, action)));

    const hasRole = (role) => user?.role === role;

    const hasAnyRole = (roles) => {
        if (!user?.role) return false;
        return Array.isArray(roles) ? roles.includes(user.role) : user.role === roles;
    };

    const canSee = (feature) => (FEATURES[feature] || []).includes(user?.role || "guest");

    const value = {
        canSee,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        hasRole,
        hasAnyRole,
        permissions: userPermissions,
        rbacLoading: false,
        userRole: user?.role,
    };

    return <RbacContext.Provider value={value}>{children}</RbacContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useRbac = () => {
    const context = useContext(RbacContext);
    if (!context) throw new Error('useRbac must be used within an RbacProvider');
    return context;
};
