import { useRbac } from "../../../context/rbac.context.jsx"

// Renders children only for the audiences allowed to see a feature (see FEATURES in rbac.context.jsx)
export const WithFeature = ({ children, feature, fallback = null }) => {
    const { canSee } = useRbac();
    return canSee(feature) ? children : fallback;
};

export const WithPermission = ({ children, resource, action, fallback = null }) => {
    const { hasPermission } = useRbac();

    if (!hasPermission(resource, action)) {
        return fallback;
    }

    return children;
};

export const WithAnyPermission = ({ children, resource, actions, fallback = null }) => {
    const { hasAnyPermission } = useRbac();

    if (!hasAnyPermission(resource, actions)) {
        return fallback;
    }

    return children;
};

export const WithAllPermissions = ({ children, resource, actions, fallback = null }) => {
    const { hasAllPermissions } = useRbac();

    if (!hasAllPermissions(resource, actions)) {
        return fallback;
    }

    return children;
};

export const WithRole = ({ children, role,fallback = null }) => {
    const { hasRole } = useRbac();

    if (!hasRole(role)) {
        return fallback;
    }

    return children;
};

export const WithAnyRole = ({ children, roles, fallback = null }) => {
    const { hasAnyRole } = useRbac();

    if (!hasAnyRole(roles)) {
        return fallback;
    }

    return children;
};