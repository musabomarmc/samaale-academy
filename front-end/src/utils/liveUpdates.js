import { useSyncExternalStore } from "react";

// Pages that update by themselves (an admin approved something, a new request arrived…).
// One small question to the server (GET /api/updates, see back-end/utils/liveUpdates.js) is shared by every page of the
// tab: every 4 seconds while a page that shows requests or approvals is open, otherwise every 20. Only while the tab is
// visible, and at once when it comes back into view. When the answer changes, useLiveRound() goes up by one:
//
//   const live = useLiveRound();
//   useEffect(() => { load(); }, [live]);
const FAST = 4000;
const SLOW = 20000;

let round = 0;
let version = null;
let ask = null;             // () => Promise<{ success, version }>, set while someone is signed in
let asking = false;
let timer = null;
let fastPages = 0;
const listeners = new Set();

const plan = () => {
    clearTimeout(timer);
    if (ask && document.visibilityState === "visible") timer = setTimeout(check, fastPages ? FAST : SLOW);
};

async function check() {
    if (!ask || asking || document.visibilityState !== "visible") return;
    asking = true;
    const mine = ask;
    const res = await mine();
    asking = false;
    if (mine !== ask) return void check();      // someone else signed in meanwhile
    if (res.success && res.version) {
        const changed = version !== null && version !== res.version;
        version = res.version;
        if (changed) {
            round += 1;
            listeners.forEach((fn) => fn());
        }
    }
    plan();
}

// Called by the API context while someone is signed in. Returns the function that stops it.
export const startLiveUpdates = (request) => {
    ask = request;
    version = null;
    check();
    document.addEventListener("visibilitychange", check);
    return () => {
        ask = null;
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", check);
    };
};

const subscribeSlow = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};
const subscribeFast = (fn) => {
    listeners.add(fn);
    fastPages += 1;
    if (fastPages === 1) plan();
    return () => {
        listeners.delete(fn);
        fastPages -= 1;
    };
};

// fast = false: for parts that are on every page (the bell, the saved user), so they do not speed up the question
export const useLiveRound = (fast = true) => useSyncExternalStore(fast ? subscribeFast : subscribeSlow, () => round);
