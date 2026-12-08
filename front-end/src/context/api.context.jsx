import { createContext, useContext, useEffect, useState } from 'react';
import { reportSessionEnd, onSessionEnd, NOTICE_KEY } from "../utils/sessionEvents.js";
import { languageHeaders, localizeResponse, tr } from "../i18n/online.js";
import { confirmIdentity } from "../components/PasswordPrompt.jsx";
import { clearOfflineUserData } from "../utils/pwa.js";
import { startLiveUpdates, useLiveRound } from "../utils/liveUpdates.js";

const apiContext = createContext();

// "Confirm it's you": the password again, then the server allows risky actions for a few minutes
const verifyPassword = (password) => request("/api/auth/confirm-password", { body: { password } });
const CANCELLED = () => ({ success: false, cancelled: true, message: tr("Cancelled: your password is needed for this action.") });

// Sends JSON (or FormData) and always resolves to the server's { success, message, ... } body (message in the reader's language).
// A risky action the server wants the password for (REAUTH_REQUIRED) asks for it, then runs once more.
const request = async (url, { body, method = "POST" } = {}, retried = false) => {
    try {
        const isForm = body instanceof FormData;
        const res = await fetch(url, {
            method,
            credentials: "include",
            headers: { ...languageHeaders(), ...(isForm || body === undefined ? {} : { "Content-Type": "application/json" }) },
            body: isForm || body === undefined ? body : JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({ success: false, message: tr("Unexpected server response") }));
        if (data.code === "REAUTH_REQUIRED" && !retried) {
            return (await confirmIdentity(verifyPassword)) ? request(url, { body, method }, true) : CANCELLED();
        }
        return reportSessionEnd(localizeResponse({ ...data, success: res.ok && data.success !== false, status: res.status }));
    } catch {
        return { success: false, message: tr("Could not reach the server. Check your connection and try again.") };
    }
};

// Downloads a file (CSV exports) through fetch, so a "confirm it's you" step or an error is shown on the page
// instead of opening a raw error. Resolves { success, message }.
// eslint-disable-next-line react-refresh/only-export-components
export const downloadFile = async (url, retried = false) => {
    try {
        const res = await fetch(url, { credentials: "include", headers: languageHeaders() });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            if (data.code === "REAUTH_REQUIRED" && !retried) return (await confirmIdentity(verifyPassword)) ? downloadFile(url, true) : CANCELLED();
            return reportSessionEnd(localizeResponse({ ...data, success: false, status: res.status }));
        }
        const name = /filename="?([^";]+)"?/i.exec(res.headers.get("Content-Disposition") || "")?.[1] || url.split("/").pop().split("?")[0];
        const link = document.createElement("a");
        link.href = URL.createObjectURL(await res.blob());
        link.download = name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
        return { success: true };
    } catch {
        return { success: false, message: tr("Could not reach the server. Check your connection and try again.") };
    }
};

let authConfigCache = null;

export const ApiProvider = ({ children }) => {

    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem("user") || sessionStorage.getItem("user");
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const [loading, setLoading] = useState(false);
    // The page where the user deliberately signed out: that protected page sends them home, not to sign-in
    const [signedOutAt, setSignedOutAt] = useState(null);

    // "Remember me" keeps the user across browser restarts, otherwise only for this session
    const saveUser = (signedInUser, remember) => {
        setUser(signedInUser);
        setSignedOutAt(null);
        if (remember) {
            localStorage.setItem("user", JSON.stringify(signedInUser));
            sessionStorage.removeItem("user");
        } else {
            sessionStorage.setItem("user", JSON.stringify(signedInUser));
            localStorage.removeItem("user");
        }
    };

    // Faculties, email domains, dropdown options... for the sign-up forms
    const GetAuthConfig = async () => {
        if (authConfigCache) return authConfigCache;
        const res = await request("/api/auth/config", { method: "GET" });
        if (res.success) authConfigCache = res;
        return res;
    };

    // to sign up use /api/auth/sign_up (FormData with a JSON "data" field + files)
    const Registration = (formData) => request("/api/auth/sign_up", { body: formData });

    const SendSignupOtp = ({ email, role, username }) => request("/api/auth/signup-otp", { body: { email, role, username } });
    const VerifySignupOtp = (email, code) => request("/api/auth/signup-otp/verify", { body: { email, code } });
    const VerifyInvite = (code) => request("/api/auth/admin-invite/verify", { body: { code } });

    // to sign in use /api/auth/sign_in: { identifier, password | otp, role, remember }
    // Admins get { twoFactorRequired, twoFactorToken } and finish with VerifyTwoFactor
    const Login = async ({ remember, ...credentials }) => {
        const res = await request("/api/auth/sign_in", { body: { ...credentials, remember } });
        if (res.success && res.data) saveUser(res.data, remember);
        return res;
    };

    const SendLoginOtp = (identifier, role) => request("/api/auth/login-otp", { body: { identifier, role } });

    const VerifyTwoFactor = async (twoFactorToken, code, remember) => {
        const res = await request("/api/auth/two-factor/verify", { body: { twoFactorToken, code } });
        if (res.success && res.data) saveUser(res.data, remember);
        return res;
    };

    const ResendTwoFactor = (twoFactorToken) => request("/api/auth/two-factor/resend", { body: { twoFactorToken } });

    // Waiting for an admin to approve the account (the token comes from sign-up or sign-in) → { approval }
    const ApprovalStatus = (token) => request("/api/auth/approval-status", { body: { token } });

    // Devices signed in to this account
    const ListSessions = () => request("/api/auth/sessions", { method: "GET" });
    const RemoveSession = (id) => request(`/api/auth/sessions/${id}`, { method: "DELETE" });
    const RemoveOtherSessions = () => request("/api/auth/sessions", { method: "DELETE" });
    // 2-step sign-in (an emailed code after the password) for students and teachers; admins always have it
    const SetTwoFactor = async (enabled, password) => {
        const res = await request("/api/auth/two-factor", { method: "PATCH", body: { enabled, password } });
        if (res.success && res.data) replaceUser(res.data);
        return res;
    };
    // Teachers: show or hide their photo and details on the public website
    const SetPublicProfile = async (visible) => {
        const res = await request("/api/auth/public-profile", { method: "PATCH", body: { visible } });
        if (res.success && res.data) replaceUser(res.data);
        return res;
    };

    // Admin approvals: /api/admin/...
    const AdminRequest = (path, options) => request(`/api/admin${path}`, options);
    // The Online program (courses, applications, dashboard): OnlineRequest("/courses", { method: "GET" })
    const OnlineRequest = (path, options) => request(`/api/online${path}`, options);
    // Self-paced course videos (uploaded by teachers, approved by admins): CourseVideosRequest("/manage?course=reactjs", { method: "GET" })
    const CourseVideosRequest = (path, options) => request(`/api/course-videos${path}`, options);
    // Self-paced courses created in Offline → Courses, and the Offline report: OfflineRequest("/manage/report", { method: "GET" })
    const OfflineRequest = (path, options) => request(`/api/offline${path}`, options);

    // Replace the saved copy of the user (keeps "remember me" storage choice)
    const replaceUser = (fresh) => {
        setUser(fresh);
        if (localStorage.getItem("user")) localStorage.setItem("user", JSON.stringify(fresh));
        else sessionStorage.setItem("user", JSON.stringify(fresh));
    };

    const clearUser = (deliberate = false) => {
        setUser(null);
        setSignedOutAt(deliberate ? window.location.pathname : null);
        localStorage.removeItem("user");
        sessionStorage.removeItem("user");
        // course data saved for offline reading leaves this device too
        clearOfflineUserData();
    };

    // On page load, refresh the saved user from the server (status, avatar, approvals may have changed)
    useEffect(() => {
        if (!user) return;
        request("/api/auth/me", { method: "GET" }).then((res) => {
            if (res.success) replaceUser(res.data);
            else if (res.status === 401) clearUser();
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // This device was signed out by the server (device limit, password change, removed in settings…)
    useEffect(() => onSessionEnd((res) => {
        if (res.code === "SESSION_REVOKED" && res.reason !== "signed_out") {
            try { sessionStorage.setItem(NOTICE_KEY, res.message); } catch { /* storage unavailable */ }
        }
        clearUser();
    }), []);

    // Check now and then (and when the tab comes back) that this device is still signed in,
    // so a device signed out elsewhere finds out within a minute
    const userId = user?._id;
    useEffect(() => {
        if (!userId) return;
        const check = () => document.visibilityState === "visible" && request("/api/auth/me", { method: "GET" });
        const timer = setInterval(check, 60000);
        document.addEventListener("visibilitychange", check);
        window.addEventListener("focus", check);
        return () => {
            clearInterval(timer);
            document.removeEventListener("visibilitychange", check);
            window.removeEventListener("focus", check);
        };
    }, [userId]);

    // Open pages update by themselves (approvals, new requests): see utils/liveUpdates.js
    useEffect(() => (userId ? startLiveUpdates(() => request("/api/updates", { method: "GET" })) : undefined), [userId]);

    // Something changed for this person: their role, access or status may have too
    const live = useLiveRound(false);
    useEffect(() => {
        if (!live || !userId) return;
        let cancelled = false;
        request("/api/auth/me", { method: "GET" }).then((res) => {
            if (!cancelled && res.success && JSON.stringify(res.data) !== JSON.stringify(user)) replaceUser(res.data);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [live, userId]);

    const withLoading = async (promise) => {
        setLoading(true);
        try {
            return await promise;
        } finally {
            setLoading(false);
        }
    };

    // Own profile: PATCH /api/auth/update_account/:id
    const UpdateProfile = async (id, userData) => {
        const res = await withLoading(request(`/api/auth/update_account/${id}`, { method: "PATCH", body: userData }));
        if (res.success) replaceUser(res.data);
        return res;
    };

    const ChangePassword = (currentPassword, newPassword) =>
        withLoading(request("/api/auth/password", { method: "PATCH", body: { currentPassword, newPassword } }));

    const UploadAvatar = async (file) => {
        const formData = new FormData();
        formData.append("data", "{}");
        formData.append("profilePhoto", file);
        const res = await withLoading(request("/api/auth/avatar", { body: formData }));
        if (res.success) replaceUser(res.data);
        return res;
    };

    // Requires the account password to confirm
    const DeleteAccount = async (id, password) => {
        const res = await withLoading(request(`/api/auth/delete_account/${id}`, { method: "DELETE", body: { password } }));
        if (res.success) clearUser(true);
        return res;
    };

    // deliberate = false (signed out for inactivity): the page sends them to sign in, with the notice.
    // The saved copy of the user is removed at once; the server ends the device session and clears the
    // httpOnly cookie. Returns the server's answer, for callers that want to wait for it.
    const Logout = (deliberate = true) => {
        const done = request("/api/auth/sign_out");
        clearUser(deliberate);
        return done;
    };

    // Forgot password: the server emails a one-time link to /reset-password?token=…
    const ForgotPassword = (email) => request("/api/auth/forgot-password", { body: { email } });
    // Is the link still valid? → { success, passwordMin }
    const CheckResetToken = (token) => request("/api/auth/reset-password/check", { body: { token } });
    const ResetPassword = (token, password, confirmPassword) =>
        request("/api/auth/reset-password", { body: { token, password, confirmPassword } });

    const value = {
        Registration,
        GetAuthConfig,
        SendSignupOtp,
        VerifySignupOtp,
        VerifyInvite,
        SendLoginOtp,
        VerifyTwoFactor,
        ResendTwoFactor,
        ApprovalStatus,
        ListSessions,
        RemoveSession,
        RemoveOtherSessions,
        SetTwoFactor,
        SetPublicProfile,
        AdminRequest,
        OnlineRequest,
        CourseVideosRequest,
        OfflineRequest,
        Login,
        UpdateProfile,
        ChangePassword,
        UploadAvatar,
        DeleteAccount,
        ForgotPassword,
        CheckResetToken,
        ResetPassword,
        Logout,

        user,
        loading,
        signedOutAt,
        forgetSignOut: () => setSignedOutAt(null),
    }

    return (
        <apiContext.Provider value={value}>
            {children}
        </apiContext.Provider>
    );
};

// Renamed from useContext to useApi to avoid conflict with React's useContext
// eslint-disable-next-line react-refresh/only-export-components
export const useApi = () => {
    const context = useContext(apiContext);
    if (!context) {
        throw new Error('useApi must be used within an ApiProvider');
    }
    return context;
};