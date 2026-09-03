import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import API_URL from '../config/api';

/**
 * useServerHealth
 * 
 * Pings the backend immediately upon mount.
 * If the server responds within fastThreshold (1200ms),
 * it flags server as ready immediately without showing the wake-up screen.
 * If server is sleeping on Render, it sets isWakingUp=true, tracks elapsed time,
 * and polls until the server returns 200 OK.
 */
export const useServerHealth = () => {
    const [isReady, setIsReady] = useState(false);
    const [isWakingUp, setIsWakingUp] = useState(false);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [isRetrying, setIsRetrying] = useState(false);

    const timerRef = useRef(null);
    const pollIntervalRef = useRef(null);
    const isCheckingRef = useRef(false);

    const checkHealth = useCallback(async () => {
        try {
            const res = await axios.get(`${API_URL}/api/health`, {
                timeout: 6000,
                headers: { 'Cache-Control': 'no-cache' }
            });
            if (res.status === 200) return true;
        } catch (err) {
            // Fallback to '/' in case health route is still deploying
            try {
                const fallback = await axios.get(`${API_URL}/`, {
                    timeout: 4000,
                    headers: { 'Cache-Control': 'no-cache' }
                });
                if (fallback.status === 200) return true;
            } catch (fallbackErr) {
                // Down / sleeping
            }
        }
        return false;
    }, []);

    const onServerAwake = useCallback(() => {
        if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
        }
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        setIsWakingUp(false);
        setIsReady(true);
    }, []);

    const startPolling = useCallback(() => {
        setIsWakingUp(true);

        if (!timerRef.current) {
            timerRef.current = setInterval(() => {
                setElapsedSeconds((prev) => prev + 1);
            }, 1000);
        }

        if (!pollIntervalRef.current) {
            pollIntervalRef.current = setInterval(async () => {
                const healthy = await checkHealth();
                if (healthy) {
                    onServerAwake();
                }
            }, 2500);
        }
    }, [checkHealth, onServerAwake]);

    const manualRetry = useCallback(async () => {
        setIsRetrying(true);
        const healthy = await checkHealth();
        setIsRetrying(false);
        if (healthy) {
            onServerAwake();
        }
    }, [checkHealth, onServerAwake]);

    const bypass = useCallback(() => {
        onServerAwake();
    }, [onServerAwake]);

    useEffect(() => {
        if (isCheckingRef.current) return;
        isCheckingRef.current = true;

        let timedOut = false;
        const delayTimer = setTimeout(() => {
            timedOut = true;
            startPolling();
        }, 1200);

        checkHealth().then((healthy) => {
            clearTimeout(delayTimer);
            if (healthy) {
                onServerAwake();
            } else if (!timedOut) {
                startPolling();
            }
        });

        return () => {
            clearTimeout(delayTimer);
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [checkHealth, startPolling, onServerAwake]);

    return {
        isReady,
        isWakingUp,
        elapsedSeconds,
        isRetrying,
        manualRetry,
        bypass
    };
};

export default useServerHealth;
