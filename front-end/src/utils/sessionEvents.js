// When the server says this device's session has ended (signed out on another device, password
// changed, expired…), every API helper reports it here and the app signs out in one place.
const EVENT = "samaale:session-ended";
export const NOTICE_KEY = "signout-notice";

export const reportSessionEnd = (res) => {
    if (res?.status === 401 && ["SESSION_REVOKED", "SESSION_EXPIRED"].includes(res.code)) {
        window.dispatchEvent(new CustomEvent(EVENT, { detail: res }));
    }
    return res;
};

export const onSessionEnd = (handler) => {
    const listener = (e) => handler(e.detail);
    window.addEventListener(EVENT, listener);
    return () => window.removeEventListener(EVENT, listener);
};

// One-time message for the sign-in page
export const takeSignOutNotice = () => {
    try {
        const notice = sessionStorage.getItem(NOTICE_KEY);
        sessionStorage.removeItem(NOTICE_KEY);
        return notice;
    } catch {
        return null;
    }
};
