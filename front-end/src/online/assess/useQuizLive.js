import { useCallback, useEffect, useRef, useState } from "react";
import { useApi } from "../../context/api.context.jsx";

// The live state of a quiz (GET /quizzes/:id/live), asked for about once a second. Countdowns use the server's clock:
// each answer carries serverNow, and the difference to this device's clock is kept, so every screen counts down the
// same, whatever the device's time is set to. After a lost connection the next answer puts the screen right again.
export const useQuizLive = (quizId, { every = 1000 } = {}) => {
    const { OnlineRequest } = useApi();
    const [state, setState] = useState(null);
    const [error, setError] = useState("");
    const [offline, setOffline] = useState(false);
    const [now, setNow] = useState(() => Date.now());
    const offset = useRef(0);          // server clock − device clock
    const round = useRef(0);

    const load = useCallback(async () => {
        const mine = ++round.current;
        const sent = Date.now();
        const res = await OnlineRequest(`/quizzes/${quizId}/live`, { method: "GET" });
        if (mine !== round.current) return;   // an older answer that arrived late
        if (res?.success) {
            // half the round trip is the best guess of how old serverNow is
            offset.current = res.data.serverNow + (Date.now() - sent) / 2 - Date.now();
            setState(res.data);
            setOffline(false);
            setError("");
        } else if (res?.status) setError(res.message);   // the server answered: not found, no access…
        else setOffline(true);                              // no answer at all: keep trying, the screen says so
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quizId]);

    useEffect(() => {
        let stopped = false;
        let timer;
        const loop = async () => {
            await load();
            if (!stopped) timer = setTimeout(loop, every);
        };
        loop();
        return () => { stopped = true; clearTimeout(timer); };
    }, [load, every]);

    // Smooth countdowns between two answers from the server
    useEffect(() => {
        const tick = setInterval(() => setNow(Date.now() + offset.current), 100);
        return () => clearInterval(tick);
    }, []);

    return { state, error, offline, now, reload: load };
};

// Whole seconds left until `endsAt` (server time), never below 0
export const secondsLeft = (endsAt, now) => Math.max(0, Math.ceil((endsAt - now) / 1000));
