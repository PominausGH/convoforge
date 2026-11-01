'use client';

import React, { useState } from 'react';
import { captureEmail } from '@/lib/api';
import UpgradeButton from '@/components/UpgradeButton';
import type { PauseStats } from '@/lib/pauses';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://convoforge.app';
const SHARE_URL = `${SITE_URL}/?utm_source=share&utm_medium=social&utm_campaign=score_share`;

interface StoryFeedback {
    structure_score?: number;
    hook_quality?: number;
    energy_score?: number;
    pacing_score?: number;
    pauses?: PauseStats;
    beats_present?: string[];
    rewrite_example?: string;
}

interface ListeningFeedback {
    accuracy_score?: number;
    validation_score?: number;
    paraphrase_quality?: number;
    key_points_captured?: string[];
    key_points_missed?: string[];
    rewrite_example?: string;
}

interface ConnectionFeedback {
    warmth_score?: number;
    curiosity_score?: number;
    next_step_score?: number;
    rewrite_example?: string;
}

interface ScoreCardProps {
    /** null when the session couldn't be scored. */
    score: number | null;
    streak?: number | null;
    tier?: 'free' | 'pro';
    verbal: { filler_rate?: number; wpm?: number; hedging_count?: number };
    visual: { eye_contact_pct?: number; smile_frequency?: number };
    insight: string;
    story?: StoryFeedback;
    listening?: ListeningFeedback;
    connection?: ConnectionFeedback;
    saveError?: string;
    onClose: () => void;
    onRetry?: () => void;
}

export default function ScoreCard({
    score,
    streak,
    tier = 'free',
    verbal,
    visual,
    insight,
    story,
    listening,
    connection,
    saveError,
    onClose,
    onRetry,
}: ScoreCardProps) {
    const [shareState, setShareState] = useState<'idle' | 'copied' | 'shared' | 'error'>('idle');
    const [email, setEmail] = useState('');
    const [emailState, setEmailState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const scored = score !== null;
    const shareText = `I scored ${score} on my Daily Forge 🔥 #ConvoForge`;

    const saveEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = email.trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmed)) {
            setEmailState('error');
            return;
        }
        setEmailState('saving');
        try {
            const uid =
                typeof window !== 'undefined'
                    ? window.localStorage.getItem('cf_user_id')
                    : null;
            if (!uid) throw new Error('no user id');
            await captureEmail(uid, trimmed, true);
            try {
                window.localStorage.setItem('cf_email', trimmed);
            } catch {
                /* prefill only */
            }
            setEmailState('saved');
        } catch {
            setEmailState('error');
        }
    };

    const handleShare = async () => {
        const nav = navigator as Navigator & {
            share?: (data: ShareData) => Promise<void>;
        };
        try {
            if (typeof nav.share === 'function') {
                await nav.share({ title: 'ConvoForge', text: shareText, url: SHARE_URL });
                setShareState('shared');
                return;
            }
            await nav.clipboard.writeText(`${shareText} ${SHARE_URL}`);
            setShareState('copied');
        } catch (err) {
            const aborted = err instanceof DOMException && err.name === 'AbortError';
            setShareState(aborted ? 'idle' : 'error');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-lg z-[100] flex items-center justify-center p-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 max-w-md w-full shadow-2xl">
                <div className="text-center mb-8">
                    <h2 className="text-zinc-500 text-sm font-bold uppercase tracking-[0.2em] mb-2">Forge Score</h2>
                    {scored ? (
                        <div className="text-7xl font-black text-white">{score}</div>
                    ) : (
                        <div className="text-2xl font-bold text-zinc-300">Not scored</div>
                    )}
                    {streak != null && (
                        <div className="mt-2 text-orange-400 text-sm font-semibold">
                            🔥 {streak}-day streak
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                    <Metric label="Fillers" value={verbal.filler_rate != null ? `${verbal.filler_rate.toFixed(1)}%` : '–'} />
                    <Metric label="Eye Contact" value={visual.eye_contact_pct != null ? `${visual.eye_contact_pct}%` : '–'} />
                    <Metric label="WPM" value={verbal.wpm != null ? `${verbal.wpm}` : '–'} />
                    <Metric label="Smile Rate" value={visual.smile_frequency != null ? visual.smile_frequency.toFixed(2) : '–'} />
                </div>

                {scored && story && (
                    <div className="mb-8">
                        <div className="grid grid-cols-2 gap-3 mb-3">
                            {story.hook_quality != null && (
                                <Metric label="Hook" value={`${story.hook_quality}`} />
                            )}
                            {story.structure_score != null && (
                                <Metric label="Structure" value={`${story.structure_score}`} />
                            )}
                            {story.energy_score != null && (
                                <Metric label="Energy" value={`${story.energy_score}`} />
                            )}
                            {story.pacing_score != null && (
                                <Metric label="Pauses" value={`${story.pacing_score}`} />
                            )}
                        </div>
                        {story.pauses && (
                            <p className="text-xs text-zinc-500 mb-3">
                                {story.pauses.pause_count} clean{' '}
                                {story.pauses.pause_count === 1 ? 'pause' : 'pauses'} · longest stretch without a
                                breath: {story.pauses.longest_run_s}s
                                {story.pauses.long_gap_count > 0 &&
                                    ` · ${story.pauses.long_gap_count} long ${story.pauses.long_gap_count === 1 ? 'gap' : 'gaps'}`}
                            </p>
                        )}
                        {story.beats_present && story.beats_present.length < 5 && (
                            <p className="text-xs text-zinc-500 mb-3">
                                Beats landed: {story.beats_present.join(', ') || 'none clearly'}
                            </p>
                        )}
                        {story.rewrite_example && (
                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl">
                                <div className="text-emerald-400 text-xs font-bold uppercase mb-1">Try it this way</div>
                                <p className="text-emerald-100 text-sm leading-relaxed italic">
                                    &ldquo;{story.rewrite_example}&rdquo;
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {scored && connection && (
                    <div className="mb-8">
                        <div className="grid grid-cols-3 gap-3 mb-3">
                            {connection.warmth_score != null && (
                                <Metric label="Warmth" value={`${connection.warmth_score}`} />
                            )}
                            {connection.curiosity_score != null && (
                                <Metric label="Curiosity" value={`${connection.curiosity_score}`} />
                            )}
                            {connection.next_step_score != null && (
                                <Metric label="Next step" value={`${connection.next_step_score}`} />
                            )}
                        </div>
                        {connection.rewrite_example && (
                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl">
                                <div className="text-emerald-400 text-xs font-bold uppercase mb-1">Try saying</div>
                                <p className="text-emerald-100 text-sm leading-relaxed italic">
                                    &ldquo;{connection.rewrite_example}&rdquo;
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {scored && listening && (
                    <div className="mb-8">
                        <div className="grid grid-cols-3 gap-3 mb-3">
                            {listening.accuracy_score != null && (
                                <Metric label="Accuracy" value={`${listening.accuracy_score}`} />
                            )}
                            {listening.validation_score != null && (
                                <Metric label="Validation" value={`${listening.validation_score}`} />
                            )}
                            {listening.paraphrase_quality != null && (
                                <Metric label="Paraphrase" value={`${listening.paraphrase_quality}`} />
                            )}
                        </div>
                        {listening.key_points_missed && listening.key_points_missed.length > 0 && (
                            <p className="text-xs text-zinc-500 mb-3">
                                You missed: {listening.key_points_missed.join(', ')}
                            </p>
                        )}
                        {listening.rewrite_example && (
                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl">
                                <div className="text-emerald-400 text-xs font-bold uppercase mb-1">Try it this way</div>
                                <p className="text-emerald-100 text-sm leading-relaxed italic">
                                    &ldquo;{listening.rewrite_example}&rdquo;
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {tier === 'free' && (
                    <div className="bg-gradient-to-br from-violet-500/10 to-blue-500/10 border border-violet-500/20 p-4 rounded-2xl mb-4">
                        <div className="text-violet-400 text-xs font-bold uppercase mb-1">Unlock Pro</div>
                        <p className="text-zinc-300 text-sm mb-3">Sincerity scoring, Carnegie alignment flags, and 157 Pro lessons — unlimited sessions.</p>
                        <UpgradeButton
                            trackProps={{ source: 'scorecard' }}
                            busyLabel="Redirecting…"
                            className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-2 rounded-xl text-sm transition-colors"
                        >
                            Upgrade to Pro — $9/month
                        </UpgradeButton>
                    </div>
                )}

                <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-2xl mb-4">
                    <div className="text-blue-400 text-xs font-bold uppercase mb-1">
                        {scored ? 'Top Insight' : 'Feedback unavailable'}
                    </div>
                    <p className="text-blue-100 text-sm leading-relaxed">{insight}</p>
                </div>

                {saveError && (
                    <div className="bg-red-500/10 border border-red-500/30 p-3 rounded-2xl mb-4 text-red-200 text-xs">
                        Couldn&apos;t save this session: {saveError}
                    </div>
                )}

                {/* Non-mandatory email capture — survives browser clears + weekly lesson email */}
                {emailState === 'saved' ? (
                    <div className="bg-green-500/10 border border-green-500/20 p-3 rounded-2xl mb-4 text-green-200 text-xs text-center">
                        Saved. We&apos;ll send you a new lesson once a week — nothing else.
                    </div>
                ) : (
                    <form
                        onSubmit={saveEmail}
                        className="bg-zinc-800/50 border border-zinc-700/60 p-4 rounded-2xl mb-4"
                    >
                        <label className="block text-zinc-300 text-xs font-semibold mb-2">
                            Save your streak across devices (optional)
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (emailState !== 'idle') setEmailState('idle');
                                }}
                                placeholder="you@work.com"
                                aria-label="Your email"
                                className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
                            />
                            <button
                                type="submit"
                                disabled={emailState === 'saving'}
                                className="bg-white text-black text-sm font-bold px-4 py-2 rounded-xl hover:bg-zinc-200 disabled:opacity-60"
                            >
                                {emailState === 'saving' ? '…' : 'Save'}
                            </button>
                        </div>
                        {emailState === 'error' && (
                            <div className="text-red-300 text-[11px] mt-2">
                                Couldn&apos;t save that. Check the address and try again.
                            </div>
                        )}
                        <div className="text-zinc-500 text-[11px] mt-2">
                            Weekly lesson email. No tracking, no resale. Unsubscribe in one click.
                        </div>
                    </form>
                )}

                <div className="flex flex-col gap-3">
                    {scored && (
                        <button
                            onClick={handleShare}
                            className="w-full bg-zinc-800 text-white font-semibold py-3 rounded-2xl border border-zinc-700 hover:bg-zinc-700 transition-colors"
                        >
                            {shareState === 'copied' && 'Copied to clipboard ✓'}
                            {shareState === 'shared' && 'Shared ✓'}
                            {shareState === 'error' && 'Share unavailable'}
                            {shareState === 'idle' && 'Share Forge Score'}
                        </button>
                    )}

                    {onRetry && (
                        <button
                            onClick={onRetry}
                            className="w-full bg-zinc-800 text-white font-semibold py-3 rounded-2xl border border-zinc-700 hover:bg-zinc-700 transition-colors"
                        >
                            Try this lesson again
                        </button>
                    )}

                    <div className="flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-[2] bg-white text-black font-bold py-4 rounded-2xl hover:bg-zinc-200 transition-colors"
                        >
                            Continue Journey
                        </button>
                        <button
                            onClick={onClose}
                            aria-label="Quit and return home"
                            className="flex-1 bg-transparent border border-zinc-700 text-zinc-300 font-semibold py-4 rounded-2xl hover:bg-zinc-800 transition-colors"
                        >
                            Quit
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Metric({ label, value }: { label: string; value: string }) {
    return (
        <div className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700/50">
            <div className="text-zinc-500 text-xs font-bold uppercase mb-1">{label}</div>
            <div className="text-xl font-bold text-white">{value}</div>
        </div>
    );
}
