import React from 'react';

/**
 * ServerWakeupScreen
 * 
 * Beautiful animated screen shown when Render backend is waking up from sleep.
 * Features:
 * - Kstitch tailor styling: Warm neutrals, copper/amber accents, glowing nodes
 * - Live animated sewing needle and pulsing thread wave
 * - Informative cold-boot status tips
 * - Elapsed seconds timer and estimated progress bar
 * - Manual Retry button + "Continue anyway" option
 */
const ServerWakeupScreen = ({ elapsedSeconds = 0, onRetry, onBypass, isRetrying }) => {
    // Render free-tier cold starts typically take 30 to 55 seconds
    const estimatedMaxSeconds = 50;
    const progressPercent = Math.min(96, Math.round((elapsedSeconds / estimatedMaxSeconds) * 100));

    // Dynamic message based on how long it has been waiting
    const getStatusMessage = () => {
        if (elapsedSeconds < 8) {
            return {
                title: 'Connecting to Cloud Server...',
                subtitle: 'Render free tier spins down after 15 min of inactivity. Initializing container...',
                step: '1 of 3'
            };
        } else if (elapsedSeconds < 25) {
            return {
                title: 'Waking Up Backend Services...',
                subtitle: 'Node.js runtime & MongoDB connection are starting up. Thanks for your patience!',
                step: '2 of 3'
            };
        } else if (elapsedSeconds < 45) {
            return {
                title: 'Almost Ready to Stitch!',
                subtitle: 'Running final health checks and prepping your dashboard...',
                step: '3 of 3'
            };
        } else {
            return {
                title: 'Taking a Little Longer than Usual...',
                subtitle: 'Cold starts sometimes take ~50-60s on Render free tier. Still waiting for green light...',
                step: 'Wrapping up'
            };
        }
    };

    const status = getStatusMessage();

    return (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center min-h-screen bg-linear-to-br from-[#FDFBF7] via-[#F4EBE1] to-[#E8DC CE] px-4 text-slate-800 selection:bg-[#6b4423]/20 overflow-hidden">
            {/* Background Decorative Ambient Circles */}
            <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-linear-to-br from-amber-200/30 to-orange-100/20 blur-3xl pointer-events-none animate-pulse" />
            <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-linear-to-br from-rose-200/25 to-amber-100/30 blur-3xl pointer-events-none" />

            {/* Main Card Container */}
            <div className="relative w-full max-w-lg bg-white/80 backdrop-blur-xl border border-white/80 shadow-2xl rounded-3xl p-6 sm:p-10 flex flex-col items-center text-center">
                
                {/* Brand Header */}
                <div className="flex items-center gap-2.5 mb-6">
                    <div className="w-10 h-10 rounded-2xl bg-linear-to-br from-[#6b4423] to-[#8b5a3c] flex items-center justify-center text-white shadow-md shadow-[#6b4423]/25">
                        {/* Spool / Stitch Icon */}
                        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="6" cy="6" r="3" />
                            <circle cx="6" cy="18" r="3" />
                            <line x1="20" y1="4" x2="8.12" y2="15.88" />
                            <line x1="14.47" y1="14.48" x2="20" y2="20" />
                            <line x1="8.12" y1="8.12" x2="12" y2="12" />
                        </svg>
                    </div>
                    <span className="text-2xl font-serif font-bold tracking-tight text-slate-900">
                        Kstitch
                    </span>
                    <span className="px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase bg-amber-100 text-amber-800 rounded-full border border-amber-200">
                        Cloud Server Wakeup
                    </span>
                </div>

                {/* Animated Sewing Machine / Needle Graphic */}
                <div className="relative w-36 h-36 my-2 flex items-center justify-center">
                    {/* Glowing outer ring */}
                    <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#8b5a3c]/30 animate-spin" style={{ animationDuration: '14s' }} />
                    <div className="absolute inset-2 rounded-full border-2 border-[#6b4423]/20 animate-ping opacity-30" style={{ animationDuration: '3s' }} />
                    
                    {/* Center Needle & Spool Circle */}
                    <div className="w-24 h-24 rounded-full bg-linear-to-tr from-[#6b4423] via-[#8b5a3c] to-[#a36f4d] shadow-lg shadow-[#6b4423]/30 flex flex-col items-center justify-center relative overflow-hidden">
                        {/* Animated needle stitch movement */}
                        <div className="animate-bounce" style={{ animationDuration: '1.2s' }}>
                            <svg className="w-10 h-10 text-amber-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 2v14" />
                                <path d="M9 13l3 3 3-3" />
                                <circle cx="12" cy="5" r="1" fill="currentColor" />
                                <path d="M5 21h14" />
                            </svg>
                        </div>
                    </div>

                    {/* Server status pill on graphic */}
                    <div className="absolute -bottom-2 bg-emerald-600 text-white text-[10px] font-bold px-3 py-0.5 rounded-full shadow-md flex items-center gap-1.5 border border-white">
                        <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
                        Booting...
                    </div>
                </div>

                {/* Status Texts */}
                <div className="mt-4 mb-3 space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 tracking-tight">
                        {status.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 max-w-xs mx-auto leading-relaxed">
                        {status.subtitle}
                    </p>
                </div>

                {/* Progress Bar & Counter */}
                <div className="w-full mt-4 bg-slate-100/90 rounded-2xl p-4 border border-slate-200/60 shadow-inner">
                    <div className="flex justify-between items-center text-xs font-semibold text-slate-600 mb-2">
                        <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                            Step: {status.step}
                        </span>
                        <span className="tabular-nums font-mono text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs">
                            {elapsedSeconds}s elapsed
                        </span>
                    </div>

                    {/* Progress Track */}
                    <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden relative">
                        <div 
                            className="h-full bg-linear-to-r from-[#6b4423] via-[#a36f4d] to-amber-500 rounded-full transition-all duration-700 ease-out relative"
                            style={{ width: `${Math.max(12, progressPercent)}%` }}
                        >
                            {/* Shimmer light effect across bar */}
                            <div className="absolute inset-0 bg-white/30 skew-x-12 animate-pulse" />
                        </div>
                    </div>

                    <div className="flex justify-between items-center mt-2 text-[11px] text-slate-500">
                        <span>Render free instance</span>
                        <span>Auto-transitioning when online</span>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
                    <button
                        onClick={onRetry}
                        disabled={isRetrying}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-linear-to-r from-[#6b4423] to-[#8b5a3c] hover:from-[#573619] hover:to-[#6b4423] text-white text-xs sm:text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                        <svg className={`w-4 h-4 ${isRetrying ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        {isRetrying ? 'Checking server...' : 'Check Status Now'}
                    </button>

                    {elapsedSeconds >= 30 && (
                        <button
                            onClick={onBypass}
                            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-medium transition cursor-pointer border border-slate-200"
                        >
                            Open Dashboard Anyway
                        </button>
                    )}
                </div>

                {/* Footnote about Render Sleep
                <p className="mt-5 text-[11px] text-slate-400 max-w-sm">
                    Render free instances automatically sleep after 15 minutes of inactivity to save resources. Once warmed up, the app runs at full speed!
                </p> */}
            </div>
        </div>
    );
};

export default ServerWakeupScreen;
