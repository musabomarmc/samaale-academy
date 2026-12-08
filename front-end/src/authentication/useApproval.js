import { useEffect, useState } from "react";
import { useApi } from "../context/api.context.jsx";

// Someone waiting for an admin to approve their account is not signed in, so the page asks with the token it was given:
// "pending" until the admin decides, then "active" or "rejected". Asks every 5 seconds while the tab is visible.
export const useApproval = (token) => {
    const { ApprovalStatus } = useApi();
    const [answer, setAnswer] = useState({});
    const approval = answer.token === token ? answer.approval : "pending";

    useEffect(() => {
        if (!token || approval !== "pending") return;
        let cancelled = false;
        const check = () => document.visibilityState === "visible" && ApprovalStatus(token).then((res) => {
            if (!cancelled && res.success) setAnswer({ token, approval: res.approval });
        });
        const timer = setInterval(check, 5000);
        document.addEventListener("visibilitychange", check);
        return () => {
            cancelled = true;
            clearInterval(timer);
            document.removeEventListener("visibilitychange", check);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, approval]);

    return token ? approval : null;
};
