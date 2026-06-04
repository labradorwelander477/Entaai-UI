import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useSelector} from 'react-redux';
import vcs from '@/services/VoiceChatService';
import './BasicAssistant.css';

const mic = '/assets/images/mic.svg';

const normalizeMediaUrl = (value) => {
    const src = String(value || '').trim();
    if (!src) return '';
    if (typeof window !== 'undefined' && window.location.protocol === 'https:' && src.startsWith('http://')) {
        return `https://${src.slice('http://'.length)}`;
    }
    return src;
};

const BasicAssistant = ({voiceOnly}) => {
    const {state, images, balance} = useSelector((state) => state.assistant);
    const isConnected = useSelector((state) => state.connection.is_connected);
    const assistantVideo = normalizeMediaUrl(images.video || '');
    const assistantImage = normalizeMediaUrl(images.png || images.gif || '');
    const [videoDisabled, setVideoDisabled] = useState(false);
    const [videoPosterSrc, setVideoPosterSrc] = useState('');
    const preferImage = Boolean(images.fullBody && (!assistantVideo || videoDisabled));
    const [isRecording, setIsRecording] = useState(false);
    const isRecordingRef = useRef(false);

    const videoRef = useRef(null);
    const videoCandidatesRef = useRef([]);
    const videoCandidateIndexRef = useRef(0);
    const lastAppliedSrcRef = useRef('');

    const videoCandidates = useMemo(() => {
        const src = String(assistantVideo || '').trim();
        if (!src) return [];
        const out = [];
        if (/\.mp4(\?|#|$)/i.test(src) && !/_compat\.mp4(\?|#|$)/i.test(src)) {
            out.push(src.replace(/\.mp4(\?|#|$)/i, '.mp4$1'));
        }
        out.push(src);
        return Array.from(new Set(out.filter(Boolean)));
    }, [assistantVideo]);

    const showConnecting = Boolean(voiceOnly && (!isConnected || state.is_connecting));
    const connectionLabel = !isConnected ? 'Connecting assistant...' : 'Connecting voice...';
    
    // const isAutoListening = vcs.autoListen && !state.is_speaking && isConnected;
    // const isActuallyRecording = state.is_recording || isAutoListening;

    const voiceStatusLabel = useMemo(() => {
        if (!voiceOnly) return '';
        if (!isConnected) return 'Connecting assistant...';
        if (vcs.voiceState === 'recognizing') return 'Voice recognizing...';
        if (vcs.voiceState === 'sending') return 'Sending text...';
        if (vcs.voiceState === 'replying') return 'Assistant replying...';
        if (vcs.voiceState === 'tts') return 'Playing assistant...';
        if (state.is_recording) return 'Listening now...';
        return 'Ready. Start speaking.';
    }, [voiceOnly, isConnected, state.is_recording, vcs.voiceState]);

    const handleToggle = async () => {
        if (state.is_muted || voiceOnly) return;

        try {
            if (isRecordingRef.current) {
                await vcs.stop_recording();
                isRecordingRef.current = false;
                setIsRecording(false);
            } else {
                const started = await vcs.start_recording();
                if (started) {
                    isRecordingRef.current = true;
                    setIsRecording(true);
                }
            }
        } catch (error) {
            console.error('Error toggling recording:', error);
            try { await vcs.stop_recording(); } catch {}
            isRecordingRef.current = false;
            setIsRecording(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const syncVoiceOnly = async () => {
            if (!voiceOnly) return;

            if (!isConnected) {
                vcs.set_auto_listen(false);
                if (isRecordingRef.current) await vcs.stop_recording();
                return;
            }
            vcs.set_auto_listen(true);

            if (!isRecordingRef.current && !cancelled) {
                try {
                    const started = await vcs.start_recording();
                    if (!cancelled && started) isRecordingRef.current = true;
                } catch {
                    vcs.set_auto_listen(false);
                }
            }
        };

        syncVoiceOnly();

        return () => {
            cancelled = true;
            if (isRecordingRef.current) {
                vcs.stop_recording();
                isRecordingRef.current = false;
            }
        };
    }, [voiceOnly, isConnected]);

    useEffect(() => {
        isRecordingRef.current = state.is_recording;
    }, [state.is_recording]);

    useEffect(() => {
        if (!videoCandidates.length) return;
        let cancelled = false;
        const nextSrc = videoCandidates[0] || '';
        if (!nextSrc) return;
        setVideoPosterSrc('');
        const probe = document.createElement('video');
        probe.crossOrigin = 'anonymous';
        probe.muted = true;
        probe.playsInline = true;
        probe.preload = 'metadata';
        probe.src = nextSrc;
        const capture = () => {
            if (cancelled) return;
            try {
                const canvas = document.createElement('canvas');
                canvas.width = probe.videoWidth || 0;
                canvas.height = probe.videoHeight || 0;
                if (!canvas.width || !canvas.height) return;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;
                ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
                setVideoPosterSrc(canvas.toDataURL('image/png'));
            } catch {
            }
        };
        const seekAndCapture = () => {
            if (cancelled) return;
            const duration = Number(probe.duration || 0);
            const seekTarget = Number.isFinite(duration) && duration > 0
                ? Math.min(Math.max(duration * 0.45, 0.9), Math.max(duration - 0.1, 0.9))
                : 0.9;
            const onSeeked = () => capture();
            probe.addEventListener('seeked', onSeeked, {once: true});
            const fallbackTimer = window.setTimeout(() => {
                probe.removeEventListener('seeked', onSeeked);
                capture();
            }, 1200);
            const wrappedOnSeeked = () => {
                window.clearTimeout(fallbackTimer);
                onSeeked();
            };
            probe.removeEventListener('seeked', onSeeked);
            probe.addEventListener('seeked', wrappedOnSeeked, {once: true});
            try {
                probe.currentTime = seekTarget;
            } catch {
                window.clearTimeout(fallbackTimer);
                probe.removeEventListener('seeked', wrappedOnSeeked);
                capture();
            }
        };
        probe.addEventListener('loadedmetadata', seekAndCapture, {once: true});
        probe.load();
        return () => {
            cancelled = true;
            try {
                probe.pause();
                probe.removeAttribute('src');
                probe.load();
            } catch {
            }
        };
    }, [videoCandidates]);

    useEffect(() => {
        videoCandidatesRef.current = videoCandidates;
        videoCandidateIndexRef.current = 0;
        lastAppliedSrcRef.current = '';
        setVideoDisabled(false);
        setVideoPosterSrc('');
    }, [videoCandidates]);

    const handleVideoError = () => {
        const vid = videoRef.current;
        const nextIndex = videoCandidateIndexRef.current + 1;
        if (nextIndex < videoCandidatesRef.current.length && vid) {
            videoCandidateIndexRef.current = nextIndex;
            const nextSrc = videoCandidatesRef.current[nextIndex];
            if (nextSrc && nextSrc !== lastAppliedSrcRef.current) {
                try {
                    vid.pause();
                    vid.currentTime = 0;
                    vid.src = nextSrc;
                    lastAppliedSrcRef.current = nextSrc;
                    vid.load();
                } catch {
                }
            }
            return;
        }
        setVideoDisabled(true);
    };

    useEffect(() => {
        const vid = videoRef.current;
        if (!vid || !videoCandidates.length) return;

        if (!vid.currentSrc && !vid.src) {
            const first = videoCandidates[0];
            if (first) {
                try {
                    vid.src = first;
                    lastAppliedSrcRef.current = first;
                    vid.load();
                } catch {
                }
            }
        }

        if (videoDisabled && state.is_speaking) {
            try {
                const first = videoCandidates[0];
                if (first) {
                    videoCandidateIndexRef.current = 0;
                    lastAppliedSrcRef.current = first;
                    vid.src = first;
                    vid.load();
                    setVideoDisabled(false);
                }
            } catch {
            }
        }
        if (videoDisabled) return;

        if (state.is_speaking) {
            try {
                vid.muted = true;
                vid.playsInline = true;
                const p = vid.play();
                if (p && typeof p.catch === 'function') {
                    p.catch(() => {
                        setTimeout(() => {
                            try {
                                vid.play().catch(() => {
                                });
                            } catch {
                            }
                        }, 120);
                    });
                }
            } catch {
            }
        } else {
            try {
                vid.pause();
                vid.currentTime = 0;
                const p = assistantImage || videoPosterSrc;
                if (p) {
                    vid.poster = p;
                }
            } catch {
            }
        }
    }, [state.is_speaking, videoCandidates, videoDisabled]);

    useEffect(() => {
        if (state.is_speaking) return;
        const vid = videoRef.current;
        if (!vid || !videoCandidates.length || videoDisabled) return;
        const t = window.setTimeout(() => {
            try {
                vid.pause();
                vid.currentTime = 0;
                const p = assistantImage || videoPosterSrc;
                if (p) {
                    vid.poster = p;
                }
            } catch {
            }
        }, 120);
        return () => window.clearTimeout(t);
    }, [state.is_speaking, videoCandidates, videoDisabled]);

    useEffect(() => {
        setIsRecording(state.is_recording);
        isRecordingRef.current = state.is_recording;
    }, [state.is_recording]);

    useEffect(() => {
        const syncRecording = () => {
            isRecordingRef.current = vcs.is_recording;
            setIsRecording(vcs.is_recording);
        };

        syncRecording();

        const interval = setInterval(syncRecording, 200);
        return () => clearInterval(interval);
    }, []);

    const balanceBlocked = Boolean(balance?.blocked);
    const balanceMessage = balance?.message || "Balance is insufficient. Please recharge to continue.";

    return (
        <div className="BasicAssistant">
            {balanceBlocked ? (
                <div className="BasicAssistant-blocked" role="status">
                    <div className="BasicAssistant-blocked-card">
                        <h3>Balance is insufficient</h3>
                        <p>{balanceMessage}</p>
                    </div>
                </div>
            ) : assistantImage && preferImage ? (
                <img
                    src={assistantImage}
                    alt="Assistant"
                    className="BasicAssistant-image"
                    draggable="false"
                />
            ) : assistantVideo && !videoDisabled ? (
                <>
                    {!state.is_speaking && (assistantImage || videoPosterSrc) ? (
                        <img
                            src={assistantImage || videoPosterSrc}
                            alt="Assistant"
                            className="BasicAssistant-image"
                            draggable="false"
                        />
                    ) : null}
                    <video
                        key={`assistant-video-${assistantVideo}`}
                        ref={videoRef}
                        className="BasicAssistant-image"
                        src={videoCandidates[0] || undefined}
                        loop={state.is_speaking}
                        muted
                        playsInline
                        preload="metadata"
                        poster={assistantImage || videoPosterSrc || undefined}
                        onError={handleVideoError}
                        controls={false}
                        aria-hidden="true"
                        draggable="false"
                        style={{
                            pointerEvents: 'none',
                            display: state.is_speaking ? 'block' : 'none',
                        }}
                    />
                </>
            ) : (assistantImage || videoPosterSrc) ? (
                <img
                    src={assistantImage || videoPosterSrc}
                    alt="Assistant"
                    className="BasicAssistant-image"
                    draggable="false"
                />
            ) : (
                <div className="BasicAssistant-image" aria-hidden="true"/>
            )}
            {(showConnecting || (voiceOnly && isConnected)) && !balanceBlocked && (
                <div className="BasicAssistant-status" role="status" aria-live="polite">
                    <span className="BasicAssistant-status-dot" aria-hidden="true"/>
                    <span>{showConnecting ? connectionLabel : voiceStatusLabel}</span>
                </div>
            )}
            {!voiceOnly && !balanceBlocked && (
                <button
                    className={`BasicAssistant-mic-button ${isRecording ? 'active' : ''}`}
                    onClick={handleToggle}
                    aria-pressed={isRecording}
                >
                    <img src={mic} alt="Mic" className="BasicAssistant-mic-icon" draggable="false"/>
                </button>
            )}
        </div>
    );
};

export default BasicAssistant;
