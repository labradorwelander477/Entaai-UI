class VoiceChatService {
  constructor() {
    this.apiBase = this.normalize_base(
      process.env.REACT_APP_API_BASE ||
        "https://assistant-agent.entaai.net/api",
    );

    // Session & identity
    this.authToken = null;
    this.deviceId = null;
    this.assistantId = null;
    this.assistantName = null;
    this.clientSessionId = this.create_session_id();

    // Audio
    this.stream = null;
    this.mediaRecorder = null;
    this.audioContext = null;
    this.audioSource = null;
    this.analyser = null;

    // State
    this.voiceState = "idle"; // idle | recording | sending | playing
    this.autoListen = false;
    // this.quickMode = false;
    this.quickMode = true;
    this.voiceRequestInFlight = false;

    // Timers
    this.autoListenTimer = null;
    this.retryTimer = null;

    this.voice = "verse";
    this.speechRate = 1.0;
    this.language = "auto";

    this.is_recording = false;
    this.is_muted = false;
    this.is_speaking = false;

    this.speechAbort = null;
    this.activeRequestId = 0;
    this.maxHistoryMessages = 10;
    this.audioEnabled = true;
    this.realtimeNextTime = 0;
    this.realtimeAudioDone = false;
    this.realtimePendingSamples = new Float32Array(0);
    this.realtimePcmCarryByte = null;
    this.realtimeSources = [];
    this.realtimeDrainTimer = null;
    this.realtimeInitialBufferMs = 190;
    this.realtimeSteadyBufferMs = 125;
    this.realtimeScheduleLeadMs = 28;
    this.realtimePlaybackStartedAt = 0;
    this.lastTextSendValue = "";
    this.lastTextSendAt = 0;
    this.debug =
      String(process.env.REACT_APP_DEBUG || "")
        .trim()
        .toLowerCase() === "true";
    this.activeSocket = null;
    this.activeTurnId = null;
    this.liveRealtimeSocket = null;
    this.liveRealtimeSocketReady = null;
    this.liveSttSocket = null;
    this.liveSttSocketReady = null;
    this.liveTurnActive = false;
    this.liveTurnDone = false;
    this.liveTurnAudioDone = false;
    this.liveTurnOutput = "";
    this.liveTurnMode = "realtime";
    this.liveReceivedAudio = false;
    this.liveTurnResolve = null;
    this.liveTurnReject = null;
    this.liveSttFinalizeTimer = null;

    this.liveTurnLastActivityAt = 0;
    this.liveTurnFinalizeTimer = null;
    this.voicePipelineWarmup = null;
    this.voiceTransportWarmup = null;
    this.liveInputBytesSent = 0;
    this.liveInputProcessor = null;
    this.liveInputGain = null;
    this.liveInputPreSpeechChunks = [];
    this.liveInputPreSpeechBytes = 0;
    this.liveInputSampleRate = 24000;

    this.liveInputBytesSent = 0;
    this.liveInputSpeechRms = 0.006;
    this.liveInputTrailingSilenceMs = 1200;
    this.liveInputBufferedChunks = [];
    this.liveInputBufferedBytes = 0;
    this.directRealtimeSupported =
      typeof window?.RTCPeerConnection !== "undefined";
    this.directRealtimeConnecting = null;
    this.directRealtimeConnectingState = false;
    this.directRealtimePeer = null;
    this.directRealtimeDataChannel = null;
    this.directRealtimeRemoteAudio = null;
    this.directRealtimeMicTrack = null;
    this.directRealtimeSession = null;
    this.directRealtimeAudioSource = null;
    this.directRealtimeAudioAnalyser = null;
    this.directRealtimeAudioMonitorTimer = null;
    this.directRealtimeAudioLastActiveAt = 0;
    this.directRealtimeAssistantText = "";
    this.directRealtimeUserText = "";
    this.directRealtimeResponseId = null;
    this.directRealtimeFinalizedResponseId = null;
    this.directRealtimeResponseActive = false;
    this.directRealtimePlaybackActive = false;
    this.directRealtimeFirstAudioAt = 0;
    this.directRealtimeLastUserDoneAt = 0;
    this.directRealtimeLastFirstAudioMs = null;
    this.directRealtimeLastOutputAudioDeltaAt = 0;
    this.directRealtimeOutputAudioStoppedAt = 0;
    this.directRealtimeRestartTimer = null;
    this.directRealtimeHandledToolCallIds = new Set();
    this.directRealtimeToolCallsInFlight = 0;
    this.directRealtimePendingToolCalls = new Map();
    this.lastPersistedMessageKey = "";
    this.directRealtimeAckTimer = null;
    this.directRealtimeRearmTimer = null;
    this.directRealtimeQuickRearmTimer = null;
    this.directRealtimeQuickPlaybackReleaseTimer = null;

    this.vadInterval = null;
    this.recorderMimeType = "";
    this.recordedChunks = [];
    this.activeAudio = null;
    this.vadMode = String(process.env.REACT_APP_VAD_MODE || "silero")
      .trim()
      .toLowerCase();

    try {
      const forceRmsOnWebview = String(
        process.env.REACT_APP_FORCE_RMS_ON_ANDROID_WEBVIEW || "",
      )
        .trim()
        .toLowerCase();
      const shouldForceRms = ["1", "true", "yes", "on"].includes(
        forceRmsOnWebview,
      );
      if (shouldForceRms) {
        const ua =
          typeof navigator !== "undefined"
            ? String(navigator.userAgent || "")
            : "";
        const isAndroidWebView =
          /Android/i.test(ua) &&
          (/\bwv\b/i.test(ua) ||
            (/Version\/\d+/i.test(ua) && /Chrome\/\d+/i.test(ua)));
        if (isAndroidWebView && this.vadMode === "silero") {
          this.vadMode = "rms";
        }
      }
    } catch {}

    this.micVad = null;
    this.micVadInit = null;
    this.micVadUnavailable = false;
    this.vadStopTimer = null;
    this.vadNoSpeechTimer = null;
    this.vadState = {
      startAt: 0,
      lastVoiceAt: 0,
      speechStarted: false,
      voiceFrames: 0,
      rmsSum: 0,
      rmsSamples: 0,
      noiseSum: 0,
      noiseSamples: 0,
      noiseAvg: 0,
    };
    this.vadConfig = {
      frameMs: 60,
      minVoiceMs: 120,
      silenceMs: 400,
      minRms: 0.012,
      minAvgRms: 0.01,
      maxStartMs: 2000,
      maxRecordingMs: 20000,
    };

    this.lastSpeakEndAt = 0;
    const cooldownEnv = Number(process.env.REACT_APP_AUTO_LISTEN_COOLDOWN_MS);
    this.autoListenCooldownMs =
      Number.isFinite(cooldownEnv) && cooldownEnv >= 0 ? cooldownEnv : 100;
    this.discardNextRecording = false;
    this.fallbackStopTimer = null;
    this.fallbackStopMs = 1000;
    this.autoListenRetryTimer = null;
    this.lastTranscribeRequestAt = 0;
    this.micPermissionBlocked = false;
    this.micPermissionStatus = "";
    this.micPermissionWatchersBound = false;
    this.lastMicPermissionNoticeAt = 0;

    this.conversation = [];

    this.on_chat_input = console.log;
    this.on_panel_input = console.log;
    this.on_message = console.log;
    this.on_speak_start = console.log;
    this.on_speak_end = console.log;
    this.on_connecting_change = console.log;
    this.on_record_start = console.log;
    this.on_record_stop = console.log;
    this.on_ready = console.log;
    // Bindings
    this.bind_method = (name) => {
      if (typeof this[name] === "function") this[name] = this[name].bind(this);
    };
    [
      "setupMic",
      "setup_ws",
      "prewarm_voice_transport",
      "start_recording",
      "stop_recording",
      "handle_recording_stop",
      "start_vad",
      "stop_vad",
      "send_text_message",
      "ws_send",
      "ws_send_raw",
      "set_language",
      "set_speech_rate",
      "format_message",
      "get_run_stream_path",
      "get_run_realtime_ws_url",
      "stream_agent_response",
      "stream_agent_response_ws",
      "stream_agent_response_realtime",
      "stream_agent_response_sse",
      "send_audio_message",
      "set_auto_listen",
      "maybe_auto_listen",
      "get_recent_messages",
      "create_session_id",
      "reset_session_state",
      "notify_runtime_reset",
      "clear_fallback_stop",
      "schedule_auto_listen_retry",
      "bind_mic_permission_watchers",
      "refresh_mic_permission_state",
      "handle_mic_permission_change",
      "has_usable_input_stream",
      "reset_media_input",
      "bind_stream_track_handlers",
      "unlock_output_audio",
    ].forEach((name) => this.bind_method(name));
  }

  create_session_id() {
    return `embed-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  pushChatHistory(chatHistory) {
    this.conversation = [];
    // eslint-disable-next-line array-callback-return
    chatHistory.map((item) => {
      this.conversation.push(item);
    });
  }

  // -------initialize-------------
  setup_ws(session = null) {
    console.log("session: ", session);
    if (session?.apiBase) this.apiBase = this.normalize_base(session.apiBase);
    if (session?.authToken) this.authToken = session.authToken;
    if (session?.deviceId) this.deviceId = session.deviceId;
    if (session?.assistantId) this.assistantId = session.assistantId;
    if (session?.assistantName) this.assistantName = session.assistantName;
    if (session?.voice) this.set_voice(session.voice);
    if (session?.speechRate) this.set_speech_rate(session.speechRate);
    if (session?.language) this.set_language(session.language);
    if (typeof session?.quickMode === "boolean")
      this.quickMode = Boolean(session.quickMode);

    if (this.use_live_voice_realtime() && !this.use_direct_realtime_webrtc()) {
      void this.ensure_live_realtime_socket().catch(() => null);
    }

    if (this.use_direct_realtime_webrtc()) {
      void this.ensure_direct_realtime_connection().catch(() => null);
    }

    if (!this.quickMode) {
      void this.prewarm_voice_transport().catch(() => null);
    }
    this.on_ready();
  }

  use_live_voice_realtime() {
    return !!this.quickMode;
  }

  use_direct_realtime_webrtc() {
    return this.directRealtimeSupported && !!this.quickMode;
  }

  use_backend_stt_for_direct_realtime() {
    return !this.quickMode;
  }

  get_run_realtime_ws_url() {
    const assistantId = this.assistantId ? Number(this.assistantId) : null;
    if (!assistantId || !this.authToken) return "";
    const wsBase = process.env.REACT_APP_WS_URL;
    if (!wsBase) return "";
    const url = new URL(`${wsBase}/ws/realtime/run`);
    url.searchParams.set("assistant_id", String(assistantId));
    url.searchParams.set("auth_token", this.authToken);
    url.searchParams.set("api_base", this.apiBase);
    return url.toString();
  }

  release_stale_live_realtime_turn(reason = "idle") {
    if (this.liveTurnMode !== "realtime" || !this.liveTurnActive) return false;
    if (this.is_recording || this.is_speaking) return false;
    if (this.activeAudio || this.realtimeSources.length > 0) return false;
    const lastActivityAt = Number(this.liveTurnLastActivityAt || 0);
    if (lastActivityAt && Date.now() - lastActivityAt < 700) return false;
    const finalText = String(this.liveTurnOutput || "").trim();
    const canFinalize = Boolean(
      finalText || this.liveReceivedAudio || this.liveTurnDone,
    );
    if (!canFinalize) return false;
    if (this.liveTurnResolve) {
      const resolve = this.liveTurnResolve;
      this.liveTurnResolve = null;
      resolve(finalText);
      this.reset_live_turn_state();
    }
    this.activeSocket = null;
    this.liveTurnDone = true;
    this.liveTurnAudioDone = true;
    this.reset_live_turn_state();
    if (this.autoListen && !this.is_muted) {
      setTimeout(() => {
        if (!this.autoListen || this.is_muted) return;
        this.lastSpeakEndAt = Date.now();
        this.maybe_auto_listen();
        this.schedule_direct_realtime_recording_restart(140);
      }, 80);
    }
    return true;
  }

  schedule_live_realtime_finalize(delayMs = 900) {
    if (this.liveTurnMode !== "realtime" || !this.liveTurnActive) return;
    if (this.liveTurnFinalizeTimer) {
      clearTimeout(this.liveTurnFinalizeTimer);
    }
    this.liveTurnFinalizeTimer = setTimeout(
      () => {
        this.liveTurnFinalizeTimer = null;
        this.release_stale_live_realtime_turn("watchdog");
      },
      Math.max(220, Number(delayMs) || 900),
    );
  }

  attach_live_realtime_socket_handlers(ws) {
    if (ws.__vcsLiveHandlersAttached) return;
    ws.__vcsLiveHandlersAttached = true;
    ws.addEventListener("message", (event) => {
      let parsed = null;
      try {
        parsed = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (!parsed || typeof parsed !== "object") return;
      if (parsed.type === "text_delta" && typeof parsed.delta === "string") {
        if (parsed.turn_id && !this.activeTurnId)
          this.activeTurnId = String(parsed.turn_id);
        if (
          parsed.turn_id &&
          this.activeTurnId &&
          parsed.turn_id !== this.activeTurnId
        )
          return;
        this.liveTurnLastActivityAt = Date.now();
        this.schedule_live_realtime_finalize(1200);
        this.liveTurnOutput += parsed.delta;
        this.on_message({
          message: this.liveTurnOutput,
          from: "bot",
          stream: true,
        });
        return;
      }
      if (parsed.type === "prewarm.done") {
        return;
      }
      if (parsed.type === "audio_delta" && typeof parsed.data === "string") {
        if (parsed.turn_id && !this.activeTurnId)
          this.activeTurnId = String(parsed.turn_id);
        if (
          parsed.turn_id &&
          this.activeTurnId &&
          parsed.turn_id !== this.activeTurnId
        )
          return;
        this.liveTurnLastActivityAt = Date.now();
        this.liveReceivedAudio = true;
        this.activeSocket = ws;
        this.stop_speech_synthesis_only();
        void this.enqueue_realtime_audio(
          parsed.data,
          Number(parsed.sample_rate || this.realtimeSampleRate || 24000),
        );
        this.schedule_live_realtime_finalize(1500);
        return;
      }
      if (parsed.type === "audio_done") {
        if (
          parsed.turn_id &&
          this.activeTurnId &&
          parsed.turn_id !== this.activeTurnId
        )
          return;
        this.liveTurnLastActivityAt = Date.now();
        this.liveTurnAudioDone = true;
        this.mark_realtime_audio_done();
        this.maybe_finalize_live_turn();
        return;
      }
      if (parsed.type === "done") {
        if (parsed.turn_id && !this.activeTurnId)
          this.activeTurnId = String(parsed.turn_id);
        if (
          parsed.turn_id &&
          this.activeTurnId &&
          parsed.turn_id !== this.activeTurnId
        )
          return;
        this.liveTurnLastActivityAt = Date.now();
        this.liveTurnDone = true;
        const finalText = String(parsed.output || "").trim();
        if (finalText) {
          this.liveTurnOutput = finalText;
          this.on_message({ message: finalText, from: "bot" });
          const last = this.conversation[this.conversation.length - 1];
          if (
            !(
              last &&
              last.role === "assistant" &&
              String(last.content || "").trim() === finalText
            )
          ) {
            this.conversation.push({ role: "assistant", content: finalText });
          }
        }
        if (this.liveTurnResolve) {
          const resolve = this.liveTurnResolve;
          this.liveTurnResolve = null;
          resolve(finalText);
          this.reset_live_turn_state();
        }
        this.maybe_finalize_live_turn();
        this.schedule_live_realtime_finalize(900);
        return;
      }
      if (parsed.type === "error" && typeof parsed.error === "string") {
        this.liveTurnLastActivityAt = Date.now();
        this.on_message({ message: parsed.error, from: "bot" });
        this.stop_realtime_audio(false);
        if (this.liveTurnReject) {
          const reject = this.liveTurnReject;
          this.liveTurnReject = null;
          reject(new Error(String(parsed.error)));
        }
        this.reset_live_turn_state();
      }
    });
  }

  async ensure_live_realtime_socket() {
    if (!this.use_live_voice_realtime()) return null;

    if (
      this.liveRealtimeSocket &&
      this.liveRealtimeSocket.readyState === WebSocket.OPEN
    ) {
      return this.liveRealtimeSocket;
    }

    if (this.liveRealtimeSocketReady) return this.liveRealtimeSocketReady;

    const wsUrl = this.get_run_realtime_ws_url();
    if (!wsUrl) throw new Error("Realtime endpoint unavailable.");
    this.liveRealtimeSocketReady = new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      this.liveRealtimeSocket = ws;
      ws.addEventListener(
        "open",
        () => {
          this.attach_live_realtime_socket_handlers(ws);
          if (!this.quickMode) {
            try {
              ws.send(
                JSON.stringify(
                  this.get_runtime_identity_payload({
                    type: "prewarm",
                    client_session_id: this.clientSessionId || undefined,
                  }),
                ),
              );
            } catch {}
          }
          resolve(ws);
        },
        { once: true },
      );

      ws.addEventListener(
        "error",
        () => reject(new Error("Realtime websocket error")),
        { once: true },
      );

      ws.addEventListener("close", () => {
        if (this.liveRealtimeSocket === ws) {
          this.liveRealtimeSocket = null;
        }
        this.voicePipelineReady = false;
        this.liveRealtimeSocketReady = null;
      });
    });
    return this.liveRealtimeSocketReady;
  }

  set_voice(voice) {
    if (voice?.trim()) this.voice = voice.trim();
  }

  set_speech_rate(rate) {
    const next = Number(rate);
    if (Number.isFinite(next)) this.speechRate = next;
    else this.speechRate = 1.0;
  }

  set_language(code) {
    if (code?.trim()) this.language = code.trim();
  }

  // -------initialize-------------

  // ------- Mic Setup -------------
  is_mic_permission_error(error) {
    const name = String(error?.name || "").toLowerCase();
    return [
      "notallowederror",
      "permissiondeniederror",
      "securityerror",
    ].includes(name);
  }

  is_no_mic_error(error) {
    const name = String(error?.name || "").toLowerCase();
    return [
      "notfounderror",
      "devicesnotfounderror",
      "overconstrainederror",
    ].includes(name);
  }

  has_usable_input_stream() {
    if (!this.stream || typeof this.stream.getAudioTracks !== "function")
      return false;
    const tracks = this.stream.getAudioTracks().filter(Boolean);
    return tracks.some(
      (track) => track.readyState === "live" && track.enabled !== false,
    );
  }

  async start_vad() {
    if (!this.stream) return;

    const isLiveRealtime =
      this.use_live_voice_realtime() ||
      this.use_backend_stt_for_direct_realtime();
    const quickVadConfig = isLiveRealtime
      ? {
          ...this.vadConfig,
          minVoiceMs: 120,
          silenceMs: Math.max(this.vadConfig.silenceMs || 0, 1200),
          maxStartMs: 4500,
          minRms: Math.min(this.vadConfig.minRms || 0.02, 0.012),
        }
      : this.vadConfig;

    const now = Date.now();
    this.vadState = {
      startAt: now,
      lastVoiceAt: 0,
      speechStarted: false,
      speechStartedAt: 0,
      voiceFrames: 0,
      rmsSum: 0,
      rmsSamples: 0,
      noiseSum: 0,
      noiseSamples: 0,
      noiseAvg: 0,
    };

    this.liveInputTrailingSilenceMs = isLiveRealtime
      ? quickVadConfig.silenceMs
      : 0;

    if (
      (isLiveRealtime || this.vadMode === "silero") &&
      !this.micVadUnavailable
    ) {
      try {
        const vad = await this.ensure_mic_vad();
        if (!vad?.start) throw new Error("Silero VAD unavailable");
        vad.start();

        if (this.vadNoSpeechTimer) clearTimeout(this.vadNoSpeechTimer);
        this.vadNoSpeechTimer = setTimeout(() => {
          this.vadNoSpeechTimer = null;
          if (this.is_recording && !this.vadState.speechStarted) {
            this.discardNextRecording = true;
            this.stop_recording();
          }
        }, quickVadConfig.maxStartMs);
        return;
      } catch {
        this.micVadUnavailable = true;
      }
    }

    if (!this.audioContext) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;
      this.audioContext = new AudioContextCtor();
    }
    if (!this.analyser) {
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 2048;
    }
    if (!this.audioSource) {
      this.audioSource = this.audioContext.createMediaStreamSource(this.stream);
      this.audioSource.connect(this.analyser);
    }

    // Resume AudioContext if suspended
    if (this.audioContext.state === "suspended") {
      this.audioContext.resume().catch(() => {});
      setTimeout(() => {
        if (this.audioContext?.state !== "running") {
          this.vadState.speechStarted = true;
          this.vadState.lastVoiceAt = Date.now();
        }
      }, 600);
    }

    if (this.vadInterval) clearInterval(this.vadInterval);

    const data = new Uint8Array(this.analyser.fftSize);
    let effectiveMinRms = this.vadConfig.minRms;

    // Main VAD Interval
    this.vadInterval = setInterval(() => {
      if (!this.is_recording || !this.analyser) return;

      this.analyser.getByteTimeDomainData(data);
      const rms = Math.sqrt(
        data.reduce((sum, val) => {
          const norm = (val - 128) / 128;
          return sum + norm * norm;
        }, 0) / data.length,
      );

      // Update VAD state
      this.vadState.rmsSum += rms;
      this.vadState.rmsSamples += 1;

      const nowTick = Date.now();

      // Noise estimation before speech
      if (!this.vadState.speechStarted) {
        this.vadState.noiseSum += rms;
        this.vadState.noiseSamples += 1;
        if (this.vadState.noiseSamples >= 8) {
          this.vadState.noiseAvg =
            this.vadState.noiseSum / this.vadState.noiseSamples;
          effectiveMinRms = Math.max(
            this.vadConfig.minRms,
            this.vadState.noiseAvg * 3,
          );
        }
      }

      const hasVoice = rms >= effectiveMinRms;
      if (hasVoice) {
        this.vadState.lastVoiceAt = nowTick;
        this.vadState.voiceFrames += 1;
      } else {
        this.vadState.voiceFrames = Math.max(0, this.vadState.voiceFrames - 1);
      }

      // Speech start detection
      if (!this.vadState.speechStarted) {
        if (
          this.vadState.voiceFrames * quickVadConfig.frameMs >=
          quickVadConfig.minVoiceMs
        ) {
          this.vadState.speechStarted = true;
          this.clear_fallback_stop();
        } else if (
          nowTick - this.vadState.startAt >
          quickVadConfig.maxStartMs
        ) {
          this.stop_recording();
        }
        return;
      }

      // Silence detection
      if (
        this.vadState.lastVoiceAt &&
        nowTick - this.vadState.lastVoiceAt > quickVadConfig.silenceMs
      ) {
        this.stop_recording();
        return;
      }

      // Max recording time
      if (nowTick - this.vadState.startAt > quickVadConfig.maxRecordingMs) {
        this.stop_recording();
      }
    }, quickVadConfig.frameMs);
  }

  stop_vad() {
    [this.vadStopTimer, this.vadNoSpeechTimer].forEach((timer) => {
      if (timer) {
        clearTimeout(timer);
      }
    });
    this.vadStopTimer = null;
    this.vadNoSpeechTimer = null;

    if (this.micVad?.pause) {
      try {
        this.micVad.pause();
      } catch (e) {
        console.warn("[voice] VAD pause failed:", e);
      }
    }

    if (this.vadInterval) {
      clearInterval(this.vadInterval);
      this.vadInterval = null;
    }

    if (this.audioContext && this.audioContext.state === "running") {
      this.audioContext.suspend().catch(() => {});
    }
  }

  reset_media_input(reason = "reset") {
    if (!this.quickMode)
      this.log_regular_voice("media-input-reset", { reason });

    this.stop_vad();

    if (this.mediaRecorder) {
      try {
        this.mediaRecorder.removeEventListener(
          "stop",
          this.handle_recording_stop,
        );
      } catch {}
    }

    this.mediaRecorder = null;
    this.recorderMimeType = "";

    (this.stream?.getTracks() || []).forEach((track) => {
      try {
        track.onended = track.onmute = track.onunmute = null;
      } catch {}
      try {
        track.stop();
      } catch {}
    });
    this.stream = null;

    ["liveInputProcessor", "liveInputGain", "audioSource", "analyser"].forEach(
      (node) => {
        if (this[node]?.disconnect) {
          try {
            this[node].disconnect();
          } catch {}
        }
        this[node] = null;
      },
    );

    if (this.audioContext) {
      try {
        if (this.audioContext.state !== "closed") {
          void this.audioContext.close().catch(() => {});
        }
      } catch {}
      this.audioContext = null;
    }

    this.liveInputPreSpeechChunks = [];
    this.liveInputPreSpeechBytes = 0;
    this.liveInputBufferedChunks = [];
    this.liveInputBufferedBytes = 0;
    this.liveInputBytesSent = 0;
  }

  bind_stream_track_handlers(stream) {
    const tracks = stream?.getAudioTracks?.() || [];
    for (const track of tracks) {
      if (!track || track.__vcsHandlersBound) continue;
      track.__vcsHandlersBound = true;

      track.addEventListener("ended", () => {
        if (!this.quickMode) this.log_regular_voice("mic-track-ended");
        this.reset_media_input("track-ended");
        if (this.autoListen && !this.is_muted) {
          this.schedule_auto_listen_retry();
        }
      });

      track.addEventListener("mute", () => {
        if (!this.quickMode) this.log_regular_voice("mic-track-muted");
      });

      track.addEventListener("unmute", () => {
        if (!this.quickMode) this.log_regular_voice("mic-track-unmuted");
      });
    }
  }

  pick_recorder_mime_type() {
    if (!window.MediaRecorder?.isTypeSupported) return "";
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
      "audio/ogg",
      "audio/mp4;codecs=mp4a.40.2",
      "audio/mp4",
    ];
    return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
  }

  schedule_auto_listen_retry() {
    if (
      !this.autoListen ||
      this.is_recording ||
      this.is_muted ||
      this.autoListenRetryTimer
    )
      return;

    this.autoListenRetryTimer = setTimeout(
      async () => {
        this.autoListenRetryTimer = null;
        if (this.autoListen && !this.is_recording && !this.is_muted) {
          if (this.micPermissionBlocked)
            await this.handle_mic_permission_change(true);
          if (!this.is_recording) await this.start_recording().catch(() => {});
        }
      },
      this.micPermissionBlocked ? 1500 : 1200,
    );
  }

  async setupMic() {
    if (!navigator.mediaDevices?.getUserMedia) {
      console.warn("[voice] Microphone not supported");
      return;
    }

    if (this.mediaRecorder && this.has_usable_input_stream()) return;
    if (this.mediaRecorder || this.stream)
      this.reset_media_input("setup-recreate");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 16000,
        },
      });

      this.stream = stream;
      this.bind_stream_track_handlers(stream);

      this.recorderMimeType = this.pick_recorder_mime_type();

      this.mediaRecorder = new MediaRecorder(
        stream,
        this.recorderMimeType ? { mimeType: this.recorderMimeType } : undefined,
      );

      // Collect chunks
      this.mediaRecorder.addEventListener("dataavailable", (e) => {
        if (e.data?.size > 0) this.recordedChunks.push(e.data);
      });

      // Logging
      this.mediaRecorder.addEventListener("start", () =>
        console.info("[voice] recorder start"),
      );
      this.mediaRecorder.addEventListener("stop", () =>
        console.info("[voice] recorder stop"),
      );

      // Correctly attach the stop handler
      this.mediaRecorder.addEventListener("stop", this.handle_recording_stop);
      // Make sure handle_recording_stop is bound to `this`
    } catch (error) {
      console.error("[voice] setupMic failed:", error);
      this.micPermissionBlocked =
        this.is_mic_permission_error(error) || this.is_no_mic_error(error);
      this.schedule_auto_listen_retry();
    }
  }

  async start_live_audio_turn(mode = "realtime") {
    this.reset_live_turn_state();
    this.liveTurnActive = true;
    this.liveTurnMode = mode;
    this.liveTurnLastActivityAt = Date.now();
    if (mode === "stt") {
      this.liveTurnOutput = "";
    }
    await this.ensure_live_input_graph();
    this.ensure_live_input_processor();
  }

  release_stale_voice_request_lock(reason = "idle") {
    if (!this.voiceRequestInFlight) return false;
    const hasBlockingActiveSocket = Boolean(
      this.activeSocket &&
      this.activeSocket !== this.liveRealtimeSocket &&
      this.activeSocket !== this.liveSttSocket,
    );
    const stillBusy = Boolean(
      this.is_recording ||
      this.is_speaking ||
      this.liveTurnActive ||
      this.directRealtimeResponseActive ||
      this.directRealtimePlaybackActive ||
      this.directRealtimeToolCallsInFlight > 0 ||
      hasBlockingActiveSocket,
    );
    if (stillBusy) return false;
    this.voiceRequestInFlight = false;
    if (!this.quickMode) {
      this.log_regular_voice("voice-request-lock-released", { reason });
    }
    return true;
  }

  async start_recording() {
    console.log("start recording");
    this.release_stale_voice_request_lock("start_recording");
    this.release_stale_live_realtime_turn("start_recording");

    if (!this.mediaRecorder) {
      console.warn("[voice] MediaRecorder is null, creating...");
      await this.setupMic();
    }

    if (!this.mediaRecorder) {
      console.error(
        "[voice] MediaRecorder could not be initialized. Abort recording.",
      );
      return false;
    }

    if (this.mediaRecorder.state === "inactive") {
      this.mediaRecorder.start();
      console.log(
        "[voice] MediaRecorder started, state:",
        this.mediaRecorder.state,
      );
    }

    if (
      this.activeSocket &&
      (this.activeSocket === this.liveRealtimeSocket ||
        this.activeSocket === this.liveSttSocket) &&
      !this.is_recording &&
      !this.is_speaking &&
      !this.voiceRequestInFlight
    ) {
      this.activeSocket = null;
    }

    // --- Prevent start in invalid states ---
    if (
      this.is_muted ||
      this.is_recording ||
      this.is_speaking ||
      this.voiceRequestInFlight ||
      this.liveTurnActive
    ) {
      console.log("stop recording");
      return false;
    }

    // --- Handle mic permission ---
    if (this.micPermissionBlocked) {
      await this.handle_mic_permission_change();
      if (this.micPermissionBlocked) {
        if (Date.now() - this.lastMicPermissionNoticeAt > 4000) {
          this.lastMicPermissionNoticeAt = Date.now();
          this.on_message({
            from: "bot",
            message:
              'Microphone access is blocked. Please allow microphone permission, and I will return to listening automatically. If embedded, set iframe allow="microphone".',
          });
        }
        this.schedule_auto_listen_retry();
        return false;
      }
    }

    this.bind_mic_permission_watchers();
    void this.refresh_mic_permission_state();
    this.unlock_output_audio();

    // --- Quick mode direct-realtime ---
    if (this.use_direct_realtime_webrtc() && this.quickMode) {
      try {
        await this.ensure_direct_realtime_connection();
        this.arm_quick_mode_direct_realtime();
        return true;
      } catch (error) {
        this.is_recording = false;
        this.on_record_stop();
        this.on_message({
          message: this.format_message(
            error?.message || "Realtime voice failed.",
          ),
          from: "bot",
        });
        return false;
      }
    }

    // --- Prewarm streaming STT if needed ---
    if (this.use_backend_stt_for_direct_realtime()) {
      try {
        await this.prewarm_voice_pipeline();
      } catch {}
    }

    // --- Ensure mic is ready ---
    if (!this.mediaRecorder || !this.has_usable_input_stream()) {
      await this.setupMic();
    }
    if (!this.mediaRecorder || !this.has_usable_input_stream()) {
      this.reset_media_input("start-recording-unusable");
      this.schedule_auto_listen_retry();
      return false;
    }

    // --- Initialize recording state once ---
    this.is_recording = true;
    this.on_record_start();
    this.discardNextRecording = false;
    this.recordedChunks = [];
    this.clear_fallback_stop();

    // --- Streaming-backend STT branch ---
    if (this.use_backend_stt_for_direct_realtime()) {
      try {
        await this.start_live_audio_turn("stt");
        await this.start_vad(); // Start VAD before fallback timer

        if (!this.quickMode) {
          this.log_regular_voice("start-recording-success", {
            path: "streaming-backend-stt",
          });
        }
        this.fallbackStopTimer = setTimeout(() => {
          if (!this.is_recording || this.vadState.speechStarted) return;
          this.stop_recording();
        }, this.fallbackStopMs);

        return true;
      } catch (error) {
        this.is_recording = false;
        this.on_record_stop();
        this.on_message({
          message: this.format_message(
            error?.message || "Realtime voice failed.",
          ),
          from: "bot",
        });
        if (!this.quickMode) {
          this.log_regular_voice("start-recording-failed", {
            message: String(error?.message || ""),
          });
        }
        return false;
      }
    }

    // --- Direct WebRTC or fallback MediaRecorder ---
    try {
      if (this.use_direct_realtime_webrtc()) {
        await this.ensure_direct_realtime_connection();
        if (this.mediaRecorder.state === "inactive") this.mediaRecorder.start();
      } else if (
        !this.use_live_voice_realtime() &&
        this.mediaRecorder.state === "inactive"
      ) {
        this.mediaRecorder.start();
      }

      await this.start_vad(); // Start VAD before fallback timer
      this.fallbackStopTimer = setTimeout(() => {
        if (!this.is_recording || this.vadState.speechStarted) return;
        this.stop_recording();
      }, this.fallbackStopMs);

      return true;
    } catch (error) {
      this.is_recording = false;
      this.on_record_stop();
      this.on_message({
        message: this.format_message(
          error?.message || "Realtime voice failed.",
        ),
        from: "bot",
      });
      return false;
    }
  }

  async stop_recording(options = {}) {
    if (!this.is_recording) return;

    if (!this.quickMode) this.log_regular_voice("stop-recording-enter");

    const closeRealtimeSession = Boolean(options?.closeRealtimeSession);
    const shouldCloseRealtime =
      closeRealtimeSession || this.is_muted || !this.autoListen;

    // --- Reset main recording state ---
    this.is_recording = false;
    this.discardNextRecording = false;
    this.liveTurnActive = false;
    this.voiceRequestInFlight = false;
    this.on_record_stop();
    this.stop_vad();
    this.vadState = null;

    // --- Clear timers ---
    this.clear_fallback_stop();
    if (this.fallbackStopTimer) {
      clearTimeout(this.fallbackStopTimer);
      this.fallbackStopTimer = null;
    }
    if (this.vadNoSpeechTimer) {
      clearTimeout(this.vadNoSpeechTimer);
      this.vadNoSpeechTimer = null;
    }
    console.log("this.mediaRecorder:", this.mediaRecorder);
    // --- Stop MediaRecorder safely ---
    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      try {
        console.log("media recorder stopped!");
        await this.mediaRecorder.stop(); // handle_recording_stop will run automatically
      } catch (err) {
        console.warn("[voice] mediaRecorder.stop failed:", err);
      }
    }

    // --- Close direct-realtime / streaming connections if needed ---
    if (this.use_direct_realtime_webrtc()) {
      this.sync_direct_realtime_mic_gate();
      if (shouldCloseRealtime) this.close_direct_realtime_connection();
      return;
    }

    if (this.use_backend_stt_for_direct_realtime()) {
      if (shouldCloseRealtime) {
        if (this.liveSttSocket?.readyState === WebSocket.OPEN) {
          this.liveSttSocket.send(
            JSON.stringify({ type: "input_audio_buffer.clear" }),
          );
        }
        this.close_direct_realtime_connection();
        return;
      }
      const transcript = await this.finish_live_audio_turn(
        this.liveInputBytesSent +
          this.liveInputBufferedBytes +
          this.liveInputPreSpeechBytes ===
          0,
      );

      if (transcript?.trim()) {
        await this.send_text_message(transcript.trim());
      } else {
        this.maybe_auto_listen();
      }
      this.schedule_direct_realtime_recording_restart(180);
      return;
    }

    if (this.use_live_voice_realtime()) {
      await this.finish_live_audio_turn(
        !this.vadState?.speechStarted &&
          this.liveInputBytesSent === 0 &&
          this.liveInputBufferedBytes === 0 &&
          this.liveInputPreSpeechBytes === 0,
      );
    }
  }

  async handle_recording_stop() {
    console.log("[voice] sending blob");

    // Ensure recording state is fully cleared before continuing
    this.is_recording = false;
    this.voiceRequestInFlight = false;

    if (!this.recordedChunks?.length) {
      this.maybe_auto_listen();
      return;
    }

    const blob = new Blob(this.recordedChunks, {
      type:
        this.mediaRecorder?.mimeType || this.recorderMimeType || "audio/webm",
    });

    this.recordedChunks = [];

    if (blob.size < 2500) {
      this.maybe_auto_listen();
      return;
    }

    try {
      if (this.use_direct_realtime_webrtc() && this.quickMode) {
        this.arm_quick_mode_direct_realtime();
      } else if (this.use_direct_realtime_webrtc()) {
        await this.send_audio_message(blob);
      } else if (this.use_live_voice_realtime()) {
        await this.send_realtime_audio_message(blob);
      } else {
        await this.send_audio_message(blob);
      }
    } catch (err) {
      console.warn("[voice] sending blob failed", err);
    } finally {
      // Always schedule auto-listen after sending
      this.maybe_auto_listen();

      // Safely nullify mediaRecorder so it can be recreated next time
      if (this.mediaRecorder) {
        this.mediaRecorder = null;
        this.recorderMimeType = "";
      }
    }
  }

  async handle_mic_permission_change(forceRetry = false) {
    const state = (await this.refresh_mic_permission_state()) || "";
    if (state === "granted") {
      this.micPermissionBlocked = false;
      if (this.autoListen || forceRetry) {
        this.schedule_auto_listen_retry();
        this.maybe_auto_listen();
      }
    } else if (state === "denied") {
      this.micPermissionBlocked = true;
    }
  }

  bind_mic_permission_watchers() {
    if (this.micPermissionWatchersBound || typeof window === "undefined")
      return;
    this.micPermissionWatchersBound = true;

    const retry = () => void this.handle_mic_permission_change(true);

    // Focus / visibility listeners
    this._micPermissionFocusHandler = retry;
    window.addEventListener("focus", this._micPermissionFocusHandler);

    this._micPermissionVisibilityHandler = () => {
      if (!document.hidden) retry();
    };
    document.addEventListener(
      "visibilitychange",
      this._micPermissionVisibilityHandler,
    );

    // Permissions API
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "microphone" })
        .then((status) => {
          this.micPermissionStatus = String(status?.state || "")
            .trim()
            .toLowerCase();
          if (status) {
            status.onchange = retry;
          }
        })
        .catch(() => null);
    }
  }

  set_auto_listen(flag) {
    this.autoListen = Boolean(flag);
    this.bind_mic_permission_watchers();
    if (!this.autoListen && this.autoListenTimer) {
      clearTimeout(this.autoListenTimer);
      this.autoListenTimer = null;
    }
    if (!this.autoListen && this.autoListenRetryTimer) {
      clearTimeout(this.autoListenRetryTimer);
      this.autoListenRetryTimer = null;
    }
    if (!this.autoListen && this.directRealtimeRestartTimer) {
      clearTimeout(this.directRealtimeRestartTimer);
      this.directRealtimeRestartTimer = null;
    }
    if (!this.autoListen && this.directRealtimeQuickRearmTimer) {
      clearTimeout(this.directRealtimeQuickRearmTimer);
      this.directRealtimeQuickRearmTimer = null;
    }
    if (this.autoListen) {
      void this.prewarm_voice_transport().catch(() => null);
      void this.prewarm_voice_pipeline().catch(() => null);
      clearTimeout(this.autoListenTimer);
      setTimeout(() => this.maybe_auto_listen(), 200);
      //   this.maybe_auto_listen();
    }
  }

  maybe_auto_listen() {
    if (!this.autoListen || this.is_muted) return;
    if (this.liveTurnActive || this.is_recording || this.is_speaking) return;

    this.release_stale_voice_request_lock("maybe_auto_listen");
    this.release_stale_live_realtime_turn("maybe_auto_listen");

    if (!this.quickMode) this.log_regular_voice("maybe-auto-listen-enter");

    const hasBlockingActiveSocket = Boolean(
      this.activeSocket &&
      this.activeSocket !== this.liveRealtimeSocket &&
      this.activeSocket !== this.liveSttSocket,
    );

    if (
      this.is_recording ||
      this.voiceRequestInFlight ||
      hasBlockingActiveSocket
    ) {
      if (!this.quickMode) {
        this.log_regular_voice("maybe-auto-listen-skip", {
          reason: this.is_recording
            ? "recording"
            : this.voiceRequestInFlight
              ? "voiceRequestInFlight"
              : "blockingActiveSocket",
        });
      }
      return;
    }

    if (this.use_live_voice_realtime()) {
      const idleEnough =
        !this.is_recording &&
        !this.is_speaking &&
        !this.voiceRequestInFlight &&
        (!this.lastSpeakEndAt || Date.now() - this.lastSpeakEndAt > 250);

      if (idleEnough && (this.liveTurnActive || this.liveTurnDone)) {
        this.reset_live_turn_state();
        if (
          this.activeSocket === this.liveRealtimeSocket ||
          this.activeSocket === this.liveSttSocket
        ) {
          this.activeSocket = null;
        }
      }
    }

    const cooldown = Number(this.autoListenCooldownMs) || 0;
    console.log("this is cooldown", cooldown);
    if (
      cooldown > 0 &&
      this.lastSpeakEndAt &&
      Date.now() - this.lastSpeakEndAt < cooldown
    ) {
      const waitMs = Math.max(
        50,
        cooldown - (Date.now() - this.lastSpeakEndAt),
      );
      this._schedule_auto_listen_timer(waitMs);
      return;
    }

    if (this.is_speaking) {
      this._schedule_auto_listen_timer(120, "speaking");
      return;
    }

    this._schedule_auto_listen_timer(40);
  }

  _schedule_auto_listen_timer(delayMs, reason = null) {
    if (this.autoListenTimer) clearTimeout(this.autoListenTimer);

    this.autoListenTimer = setTimeout(async () => {
      this.autoListenTimer = null;

      if (
        this.is_recording ||
        this.is_speaking ||
        this.is_muted ||
        !this.autoListen
      )
        return;

      if (!this.quickMode)
        this.log_regular_voice(
          "maybe-auto-listen-fire",
          reason ? { reason } : {},
        );

      try {
        await this.prewarm_voice_pipeline();
      } catch {}

      try {
        const started = await this.start_recording();
        if (!started) this.schedule_auto_listen_retry();
        if (this.use_direct_realtime_webrtc()) {
          this.schedule_direct_realtime_recording_restart(320);
        }
      } catch {
        this.schedule_auto_listen_retry();
        if (this.use_direct_realtime_webrtc()) {
          this.schedule_direct_realtime_recording_restart(480);
        }
      }
    }, delayMs);
  }

  clear_local_conversation_state() {
    this.conversation = [];
    this.activeTurnId = null;
    this.activeRequestId += 1;
    this.lastTextSendValue = "";
    this.lastTextSendAt = 0;
    this.lastPersistedMessageKey = "";
  }

  get_runtime_identity_payload(extra = {}) {
    return {
      auth_token: this.authToken || undefined,
      assistant_id: this.assistantId ? Number(this.assistantId) : undefined,
      ...extra,
    };
  }

  notify_runtime_reset(useBeacon = false) {
    const payload = JSON.stringify(
      this.get_runtime_identity_payload({
        type: "runtime.reset",
        client_session_id: this.clientSessionId || undefined,
      }),
    );
    for (const socket of [
      this.activeSocket,
      this.liveRealtimeSocket,
      this.liveSttSocket,
    ]) {
      if (!socket || socket.readyState !== WebSocket.OPEN) continue;
      try {
        socket.send(payload);
      } catch {
        // ignore per-socket send failures
      }
    }
  }

  reset_session_state(options = {}) {
    const useBeacon = Boolean(options?.useBeacon);
    const preserveAudioCallbacks = Boolean(options?.preserveAudioCallbacks);
    try {
      this.set_auto_listen(false);
    } catch {}
    try {
      this.stop_recording();
    } catch {}
    try {
      this.stop_active_audio(Boolean(preserveAudioCallbacks));
    } catch {}
    for (const socket of [this.liveRealtimeSocket, this.liveSttSocket]) {
      if (!socket) continue;
      try {
        socket.close();
      } catch {}
    }
    this.liveRealtimeSocket = null;
    this.liveRealtimeSocketReady = null;
    this.liveSttSocket = null;
    this.liveSttSocketReady = null;
    this.liveTurnActive = false;
    this.liveTurnDone = false;
    this.liveTurnAudioDone = false;
    this.liveTurnOutput = "";
    this.voiceRequestInFlight = false;
    this.clear_local_conversation_state();
    this.notify_runtime_reset(useBeacon);
    this.clientSessionId = this.create_session_id();
  }

  normalize_base(url) {
    if (!url) return "";
    const value = String(url || "").trim();
    if (!value) return "";
    const isHttpsPage =
      typeof window !== "undefined" && window.location?.protocol === "https:";
    const isAssistantAgent = /\/\/assistant-agent\.entaai\.net\b/i.test(value);
    return (isHttpsPage || isAssistantAgent) && value.startsWith("http://")
      ? value.replace(/^http:\/\//i, "https://")
      : value;
  }

  get_run_stream_path() {
    const agentName = String(this.assistantName || "").trim();
    if (!agentName) return "/agents/run-stream";
    return `/agents/${encodeURIComponent(agentName)}/run-stream`;
  }

  get_stt_stream_ws_url() {
    const assistantId = this.assistantId ? Number(this.assistantId) : null;
    if (!assistantId || !this.authToken) return "";
    const wsBase = process.env.REACT_APP_WS_URL;
    if (!wsBase) return "";
    const url = new URL(`${wsBase}/ws/stt/stream`);
    url.searchParams.set("assistant_id", String(assistantId));
    url.searchParams.set("auth_token", this.authToken);
    return url.toString();
  }

  stop_speech_synthesis_only() {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    if (this.speechAbort) {
      const abort = this.speechAbort;
      this.speechAbort = null;
      abort();
    }
  }

  async can_prewarm_mic_without_prompt() {
    if (typeof navigator === "undefined" || !navigator.permissions?.query)
      return false;
    try {
      const status = await navigator.permissions.query({ name: "microphone" });
      return String(status?.state || "") === "granted";
    } catch {
      return false;
    }
  }

  async refresh_mic_permission_state() {
    if (typeof navigator === "undefined" || !navigator.permissions?.query)
      return "";
    try {
      const status = await navigator.permissions.query({ name: "microphone" });
      this.micPermissionStatus = String(status?.state || "")
        .trim()
        .toLowerCase();
      return this.micPermissionStatus;
    } catch (e) {
      console.log(e);
      return "";
    }
  }

  async prewarm_voice_transport() {
    if (this.is_muted || this.quickMode) return false;
    if (!this.assistantId || !this.deviceId || !this.authToken) return false;
    if (this.voiceTransportWarmup) {
      return this.voiceTransportWarmup;
    }
    this.voiceTransportWarmup = (async () => {
      this.set_direct_realtime_connecting(true);
      try {
        const warmTasks = [];
        if (this.use_direct_realtime_webrtc()) {
          warmTasks.push(this.ensure_direct_realtime_connection());
        }
        if (this.use_live_voice_realtime()) {
          warmTasks.push(this.ensure_live_realtime_socket());
          warmTasks.push(this.ensure_live_stt_socket());
        }
        await Promise.allSettled(warmTasks);
        if (this.use_backend_stt_for_direct_realtime()) {
          const canWarmMic = await this.can_prewarm_mic_without_prompt();
          if (canWarmMic) {
            // await this.setupMic();
            await this.ensure_live_input_graph();
            this.ensure_live_input_processor();
          }
        }
        return true;
      } finally {
        this.voiceTransportWarmup = null;
        if (!this.directRealtimeConnecting) {
          this.set_direct_realtime_connecting(false);
        }
      }
    })();
    return this.voiceTransportWarmup;
  }

  async prewarm_voice_pipeline() {
    if (this.is_muted) return false;
    if (this.quickMode || !this.use_backend_stt_for_direct_realtime()) {
      return false;
    }
    if (this.voicePipelineReady) {
      return true;
    }
    if (this.voicePipelineWarmup) {
      return this.voicePipelineWarmup;
    }
    this.voicePipelineWarmup = (async () => {
      this.set_direct_realtime_connecting(true);
      try {
        await this.prewarm_voice_transport();
        // await this.setupMic();
        await this.ensure_direct_realtime_connection();
        await this.ensure_live_realtime_socket();
        await this.ensure_live_stt_socket();
        await this.ensure_live_input_graph();
        this.ensure_live_input_processor();
        this.voicePipelineReady = true;
        return true;
      } finally {
        this.voicePipelineWarmup = null;
        if (!this.directRealtimeConnecting) {
          this.set_direct_realtime_connecting(false);
        }
      }
    })();
    return this.voicePipelineWarmup;
  }

  clear_fallback_stop() {
    if (this.fallbackStopTimer) {
      clearTimeout(this.fallbackStopTimer);
      this.fallbackStopTimer = null;
    }
  }

  async send_audio_message(blob) {
    if (!this.assistantId) {
      this.on_message({ message: "Assistant is not configured.", from: "bot" });
      return;
    }
    if (!this.authToken) {
      this.on_message({ message: "Auth token is missing.", from: "bot" });
      return;
    }
    try {
      const now = Date.now();
      if (
        this.lastTranscribeRequestAt &&
        now - this.lastTranscribeRequestAt < 150
      ) {
        return;
      }
      this.lastTranscribeRequestAt = now;
      this.voiceRequestInFlight = true;
      await this.transcribe_and_send(blob);
    } catch (error) {
      this.on_message({ message: "Audio processing failed.", from: "bot" });
    } finally {
      this.voiceRequestInFlight = false;
      if (this.autoListen && !this.is_recording && !this.is_speaking) {
        this._schedule_auto_listen_timer(50); // quick restart
      }
      if (
        this.use_direct_realtime_webrtc() &&
        this.autoListen &&
        !this.is_muted &&
        !this.is_recording &&
        !this.is_speaking &&
        !this.directRealtimeResponseActive &&
        !this.directRealtimePlaybackActive &&
        this.directRealtimeToolCallsInFlight === 0
      ) {
        this.schedule_direct_realtime_recording_restart(180);
      }
    }
  }

  async send_realtime_audio_message(blob) {
    try {
      this.voiceRequestInFlight = true;
      await this.stream_realtime_audio_blob(blob);
    } catch (error) {
      this.on_message({
        message: "Voice input failed. Please try again.",
        from: "bot",
      });
    } finally {
      this.voiceRequestInFlight = false;
    }
  }

  async convert_blob_to_pcm16(blob) {
    const arrayBuffer = await blob.arrayBuffer();
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    const targetRate = this.realtimeSampleRate || 24000;
    const context = new AudioContextCtor();
    const decoded = await context.decodeAudioData(arrayBuffer.slice(0));
    const length = Math.ceil(decoded.duration * targetRate);
    const offline = new OfflineAudioContext(1, length, targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    const channel = rendered.getChannelData(0);
    const pcm = new Int16Array(channel.length);
    for (let i = 0; i < channel.length; i += 1) {
      const sample = Math.max(-1, Math.min(1, channel[i]));
      pcm[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }
    context.close().catch(() => undefined);
    return { bytes: new Uint8Array(pcm.buffer), sampleRate: targetRate };
  }

  async stream_realtime_audio_blob(blob) {
    const ws = await this.ensure_live_realtime_socket().catch(() => null);
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      throw new Error("Realtime websocket unavailable.");
    }
    const { bytes } = await this.convert_blob_to_pcm16(blob);
    if (!bytes || !bytes.byteLength) {
      throw new Error("Empty audio payload.");
    }
    this.reset_live_turn_state();
    this.liveTurnActive = true;
    const turnPromise = new Promise((resolve, reject) => {
      this.liveTurnResolve = resolve;
      this.liveTurnReject = reject;
    });
    const chunkSize = 8192;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      const chunk = bytes.subarray(offset, offset + chunkSize);
      let binary = "";
      const innerChunk = 0x8000;
      for (let i = 0; i < chunk.length; i += innerChunk) {
        const part = chunk.subarray(i, i + innerChunk);
        binary += String.fromCharCode(...part);
      }
      console.log("voice send");
      ws.send(
        JSON.stringify({
          type: "input_audio_buffer.append",
          audio: btoa(binary),
        }),
      );
    }
    ws.send(JSON.stringify({ type: "input_audio_buffer.commit" }));
    return turnPromise;
  }

  use_backend_tts_for_direct_realtime() {
    return false;
  }

  auth_headers() {
    const headers = {};
    const token = String(this.authToken || "").trim();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      headers["X-Auth-Token"] = token;
    }
    return headers;
  }

  arm_quick_mode_direct_realtime() {
    if (!this.use_direct_realtime_webrtc() || !this.quickMode) return;
    if (this.is_muted || !this.autoListen) return;
    if (
      !this.directRealtimePeer ||
      this.directRealtimePeer.connectionState === "closed"
    )
      return;
    if (!this.is_recording) {
      this.is_recording = true;
      this.lastRecordingStartAt = Date.now();
      this.on_record_start();
    }
    this.sync_direct_realtime_mic_gate();
  }

  async fetch_direct_realtime_client_secret() {
    const response = await fetch(
      `${process.env.REACT_APP_AI_SERVER}/realtime/client-secret`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...this.auth_headers(),
        },
        body: JSON.stringify(
          this.get_runtime_identity_payload({
            voice: this.voice || undefined,
            speech_pipeline: this.use_backend_stt_for_direct_realtime()
              ? "backend"
              : undefined,
          }),
        ),
      },
    );
    if (!response.ok) {
      let detail = "Failed to create realtime session.";
      try {
        const data = await response.json();
        detail = this.format_message(data.detail || detail);
      } catch {}
      throw new Error(detail);
    }
    return response.json();
  }

  async persist_chat_message(role, content) {
    const normalizedRole = String(role || "").trim();
    const text = String(content || "").trim();
    if (!normalizedRole || !text) return;
    const messageKey = `${normalizedRole}:${text}`;
    if (messageKey === this.lastPersistedMessageKey) return;
    try {
      const response = await fetch(`${this.apiBase}/chat-messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...this.auth_headers(),
        },
        body: JSON.stringify({
          agent_id: this.assistantId ? Number(this.assistantId) : undefined,
          role: normalizedRole,
          content: text,
        }),
      });
      if (response.ok) {
        this.lastPersistedMessageKey = messageKey;
      }
    } catch {}
  }

  async play_backend_tts(text, options = {}) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return;
    if (this.directRealtimeRearmTimer) {
      clearTimeout(this.directRealtimeRearmTimer);
      this.directRealtimeRearmTimer = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {}
      this.activeAudio = null;
    }
    const response = await fetch(
      `${process.env.REACT_APP_AI_SERVER}/realtime/tts`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/mpeg,application/json",
          ...this.auth_headers(),
        },
        body: JSON.stringify(
          this.get_runtime_identity_payload({
            voice: this.voice || undefined,
            text: trimmed,
            prefer_openai: Boolean(options?.preferOpenAi),
          }),
        ),
      },
    );
    if (!response.ok) {
      let detail = "Backend TTS failed.";
      try {
        const data = await response.json();
        detail = this.format_message(data.detail || detail);
      } catch {}
      throw new Error(detail);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    await new Promise((resolve, reject) => {
      const audio = new Audio();
      let playbackStarted = false;
      let finished = false;
      this.activeAudio = audio;
      audio.src = objectUrl;
      audio.autoplay = true;
      audio.playsInline = true;
      const markStarted = () => {
        if (playbackStarted) return;
        playbackStarted = true;
        this.directRealtimePlaybackActive = true;
        this.update_direct_realtime_speaking(true);
        this.sync_direct_realtime_mic_gate();
      };
      audio.onplay = markStarted;
      audio.onplaying = markStarted;
      const finish = () => {
        if (finished) return;
        finished = true;
        this.directRealtimePlaybackActive = false;
        if (!this.directRealtimeResponseActive || playbackStarted) {
          this.update_direct_realtime_speaking(false);
        }
        this.sync_direct_realtime_mic_gate();
        if (this.activeAudio === audio) {
          this.activeAudio = null;
        }
        URL.revokeObjectURL(objectUrl);
        if (options?.rearmOnFinish && !this.is_muted && this.autoListen) {
          this.lastSpeakEndAt = Date.now();
          this.maybe_auto_listen();
          this.schedule_direct_realtime_recording_restart(120);
          this.schedule_direct_realtime_rearm();
        }
        resolve();
      };
      audio.onended = finish;
      audio.onpause = () => {
        if (audio.ended) return;
        finish();
      };
      audio.onerror = () => {
        finished = true;
        if (this.activeAudio === audio) {
          this.activeAudio = null;
        }
        this.directRealtimePlaybackActive = false;
        if (!this.directRealtimeResponseActive || playbackStarted) {
          this.update_direct_realtime_speaking(false);
        }
        this.sync_direct_realtime_mic_gate();
        URL.revokeObjectURL(objectUrl);
        if (options?.rearmOnFinish && !this.is_muted && this.autoListen) {
          this.lastSpeakEndAt = Date.now();
          this.maybe_auto_listen();
          this.schedule_direct_realtime_recording_restart(180);
          this.schedule_direct_realtime_rearm();
        }
        reject(new Error("Unable to play synthesized audio."));
      };
      audio
        .play()
        .then(() => {
          markStarted();
        })
        .catch(reject);
    });
  }

  schedule_direct_realtime_ack(toolName = "", toolArgs = {}) {
    return;
  }

  clear_direct_realtime_ack() {
    if (!this.directRealtimeAckTimer) return;
    clearTimeout(this.directRealtimeAckTimer);
    this.directRealtimeAckTimer = null;
  }

  schedule_direct_realtime_rearm(delayMs = 1800) {
    if (this.directRealtimeRearmTimer) {
      clearTimeout(this.directRealtimeRearmTimer);
    }
    this.directRealtimeRearmTimer = setTimeout(
      () => {
        this.directRealtimeRearmTimer = null;
        if (!this.autoListen || this.is_muted) return;
        if (this.is_recording || this.is_speaking) return;
        if (
          this.directRealtimeResponseActive ||
          this.directRealtimePlaybackActive
        )
          return;
        if (
          this.directRealtimeToolCallsInFlight > 0 ||
          this.voiceRequestInFlight
        )
          return;
        this.lastSpeakEndAt = Date.now();
        this.maybe_auto_listen();
      },
      Math.max(200, Number(delayMs) || 1800),
    );
  }

  schedule_quick_mode_direct_realtime_rearm(delayMs = 220) {
    if (this.directRealtimeQuickRearmTimer) {
      clearTimeout(this.directRealtimeQuickRearmTimer);
    }
    this.directRealtimeQuickRearmTimer = setTimeout(
      () => {
        this.directRealtimeQuickRearmTimer = null;
        if (!this.quickMode || !this.autoListen || this.is_muted) return;
        if (
          this.directRealtimeResponseActive ||
          this.directRealtimePlaybackActive
        )
          return;
        this.arm_quick_mode_direct_realtime();
      },
      Math.max(120, Number(delayMs) || 220),
    );
  }

  clear_quick_mode_playback_release() {
    if (!this.directRealtimeQuickPlaybackReleaseTimer) return;
    clearTimeout(this.directRealtimeQuickPlaybackReleaseTimer);
    this.directRealtimeQuickPlaybackReleaseTimer = null;
  }

  finish_quick_mode_playback(stopSignalAt = 0) {
    if (!this.quickMode) return;
    if (
      stopSignalAt &&
      this.directRealtimeOutputAudioStoppedAt &&
      this.directRealtimeOutputAudioStoppedAt !== stopSignalAt
    ) {
      return;
    }
    if (
      this.directRealtimeLastOutputAudioDeltaAt &&
      stopSignalAt &&
      this.directRealtimeLastOutputAudioDeltaAt > stopSignalAt
    ) {
      return;
    }
    this.directRealtimeResponseActive = false;
    this.directRealtimePlaybackActive = false;
    this.directRealtimeOutputAudioStoppedAt = 0;
    this.update_direct_realtime_speaking(false);
    this.sync_direct_realtime_mic_gate();
    this.schedule_quick_mode_direct_realtime_rearm(180);
  }

  schedule_quick_mode_playback_release(delayMs = 1100) {
    this.clear_quick_mode_playback_release();
    this.directRealtimeQuickPlaybackReleaseTimer = setTimeout(
      () => {
        this.directRealtimeQuickPlaybackReleaseTimer = null;
        if (!this.quickMode) return;
        const audio = this.directRealtimeRemoteAudio;
        const lastSignalAt = Math.max(
          Number(this.directRealtimeLastOutputAudioDeltaAt || 0),
          Number(this.directRealtimeAudioLastActiveAt || 0),
        );
        const silenceMs = lastSignalAt
          ? Date.now() - lastSignalAt
          : Number.POSITIVE_INFINITY;
        const stopSignalAgeMs = this.directRealtimeOutputAudioStoppedAt
          ? Date.now() - this.directRealtimeOutputAudioStoppedAt
          : Number.POSITIVE_INFINITY;
        const hasStopSignal = Number.isFinite(stopSignalAgeMs);
        const audioElementActive = Boolean(
          audio &&
          !audio.paused &&
          !audio.ended &&
          !hasStopSignal &&
          silenceMs < 2500,
        );
        const stillActiveByResponse =
          this.directRealtimeResponseActive &&
          !hasStopSignal &&
          silenceMs < 2200;
        if (
          stillActiveByResponse ||
          audioElementActive ||
          (!hasStopSignal && silenceMs < 1600) ||
          (hasStopSignal && stopSignalAgeMs < 280)
        ) {
          this.schedule_quick_mode_playback_release(520);
          return;
        }
        this.finish_quick_mode_playback(
          this.directRealtimeOutputAudioStoppedAt,
        );
      },
      Math.max(180, Number(delayMs) || 1100),
    );
  }

  schedule_direct_realtime_recording_restart(delayMs = 320) {
    if (this.directRealtimeRestartTimer) {
      clearTimeout(this.directRealtimeRestartTimer);
    }
    this.directRealtimeRestartTimer = setTimeout(
      () => {
        this.directRealtimeRestartTimer = null;
        if (!this.quickMode)
          this.log_regular_voice("recording-restart-fire", { delayMs });
        if (!this.autoListen || this.is_muted) return;
        if (this.is_recording || this.is_speaking) return;
        if (
          this.directRealtimeResponseActive ||
          this.directRealtimePlaybackActive
        ) {
          if (!this.quickMode)
            this.log_regular_voice("recording-restart-skip", {
              reason: "directRealtimeActive",
            });
          return;
        }
        if (
          this.directRealtimeToolCallsInFlight > 0 ||
          this.voiceRequestInFlight
        ) {
          if (!this.quickMode)
            this.log_regular_voice("recording-restart-skip", {
              reason: "inFlight",
            });
          return;
        }
        const recorderState = this.mediaRecorder?.state || "inactive";
        if (recorderState !== "inactive") {
          if (!this.quickMode)
            this.log_regular_voice("recording-restart-delay", {
              reason: "recorderBusy",
              recorderState,
            });
          this.schedule_direct_realtime_recording_restart(220);
          return;
        }
        this.lastSpeakEndAt = Date.now();
        this.start_recording().catch(() => {
          this.schedule_direct_realtime_rearm(600);
        });
      },
      Math.max(120, Number(delayMs) || 320),
    );
  }

  finalize_direct_realtime_assistant_response() {
    const responseKey = String(this.directRealtimeResponseId || "").trim();
    const finalText = String(this.directRealtimeAssistantText || "").trim();
    if (!finalText) return false;
    if (responseKey && this.directRealtimeFinalizedResponseId === responseKey) {
      return true;
    }
    if (responseKey) {
      this.directRealtimeFinalizedResponseId = responseKey;
    }
    this.on_message({ message: finalText, from: "bot" });
    const last = this.conversation[this.conversation.length - 1];
    if (
      !(
        last &&
        last.role === "assistant" &&
        String(last.content || "").trim() === finalText
      )
    ) {
      this.conversation.push({ role: "assistant", content: finalText });
    }
    void this.persist_chat_message("assistant", finalText);
    if (this.use_backend_tts_for_direct_realtime()) {
      void this.play_backend_tts(finalText, { rearmOnFinish: true }).catch(
        (error) => {
          this.log_direct_realtime("backend-tts-error", {
            message: String(error?.message || error || ""),
          });
          this.directRealtimePlaybackActive = false;
          if (!this.directRealtimeResponseActive) {
            this.update_direct_realtime_speaking(false);
          }
          this.sync_direct_realtime_mic_gate();
          if (!this.is_muted && this.autoListen) {
            this.lastSpeakEndAt = Date.now();
            this.maybe_auto_listen();
            this.schedule_direct_realtime_recording_restart(180);
            this.schedule_direct_realtime_rearm();
          }
        },
      );
    }
    return true;
  }

  async fallback_regular_realtime_tts(finalText, options = {}) {
    const text = String(finalText || "").trim();
    if (!text || this.quickMode) return false;
    try {
      await this.play_backend_tts(text, options);
      return true;
    } catch (error) {
      console.warn("Regular realtime TTS fallback failed", error);
      return false;
    }
  }

  async execute_realtime_tool_call(toolName, toolArgs = {}) {
    const response = await fetch(
      `${process.env.REACT_APP_AI_SERVER}/realtime/tool-call`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...this.auth_headers(),
        },
        body: JSON.stringify(
          this.get_runtime_identity_payload({
            client_session_id: this.clientSessionId || undefined,
            tool_name: toolName,
            tool_args: toolArgs,
            messages: this.get_recent_messages(
              this.sanitize_messages(this.conversation),
              10,
            ),
          }),
        ),
      },
    );
    if (!response.ok) {
      let detail = "Realtime tool execution failed.";
      try {
        const data = await response.json();
        detail = this.format_message(data.detail || detail);
      } catch {}
      throw new Error(detail);
    }
    return response.json();
  }

  extract_direct_realtime_backend_summary(toolResponse) {
    const rawOutput = String(toolResponse?.output || "").trim();
    if (!rawOutput) return "";
    try {
      const parsed = JSON.parse(rawOutput);
      const action = String(parsed?.action || "").trim();
      if (["capability_summary", "list_service_catalog"].includes(action)) {
        return String(parsed?.summary || "").trim();
      }
      if (action === "list_products") {
        const products = Array.isArray(parsed?.products)
          ? parsed.products.filter(Boolean).slice(0, 12)
          : [];
        if (products.length) {
          return `الخيارات المتاحة حالياً:\n- ${products.join("\n- ")}`;
        }
      }
    } catch {}
    return "";
  }

  async wait_for_ice_complete(pc) {
    if (!pc || pc.iceGatheringState === "complete") return;
    await new Promise((resolve) => {
      const done = () => {
        try {
          pc.removeEventListener("icegatheringstatechange", onStateChange);
        } catch {}
        resolve();
      };
      const onStateChange = () => {
        if (pc.iceGatheringState === "complete") {
          done();
        }
      };
      pc.addEventListener("icegatheringstatechange", onStateChange);
      setTimeout(done, 1200);
    });
  }

  async wait_for_direct_realtime_data_channel_open(channel, timeoutMs = 10000) {
    if (!channel) {
      throw new Error("Realtime data channel unavailable.");
    }
    if (channel.readyState === "open") return channel;
    if (channel.readyState === "closing" || channel.readyState === "closed") {
      throw new Error("Realtime data channel unavailable.");
    }
    await new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        try {
          channel.removeEventListener("open", onOpen);
          channel.removeEventListener("close", onClose);
          channel.removeEventListener("error", onError);
        } catch {}
        clearTimeout(timer);
      };
      const finish = (cb, value) => {
        if (settled) return;
        settled = true;
        cleanup();
        cb(value);
      };
      const onOpen = () => finish(resolve, channel);
      const onClose = () =>
        finish(reject, new Error("Realtime data channel unavailable."));
      const onError = () =>
        finish(reject, new Error("Realtime data channel unavailable."));
      const timer = setTimeout(
        () => {
          finish(reject, new Error("Realtime data channel unavailable."));
        },
        Math.max(1000, Number(timeoutMs) || 10000),
      );
      channel.addEventListener("open", onOpen, { once: true });
      channel.addEventListener("close", onClose, { once: true });
      channel.addEventListener("error", onError, { once: true });
    });
    return channel;
  }

  get_direct_realtime_regular_tools() {
    const sessionTools = Array.isArray(
      this.directRealtimeSession?.session_config?.tools,
    )
      ? this.directRealtimeSession.session_config.tools
      : Array.isArray(this.directRealtimeSession?.session?.tools)
        ? this.directRealtimeSession.session.tools
        : [];
    if (sessionTools.length) return sessionTools;
    return [
      {
        type: "function",
        name: "run_regular_agent_turn",
        description:
          "Use the backend agent runtime for requests that may require integrations, step-engine actions, external APIs, or authoritative agent context.",
        parameters: {
          type: "object",
          properties: {
            user_input: {
              type: "string",
              description:
                "The latest user request in the user's own language.",
            },
          },
          required: ["user_input"],
        },
      },
    ];
  }

  get_direct_realtime_post_tool_response_options() {
    return {
      output_modalities: this.use_backend_tts_for_direct_realtime()
        ? ["text"]
        : ["audio"],
      tool_choice: "none",
    };
  }

  apply_direct_realtime_regular_session(channel) {
    if (this.quickMode || !channel || channel.readyState !== "open") return;
    const session = {
      type: "realtime",
      output_modalities: this.use_backend_tts_for_direct_realtime()
        ? ["text"]
        : ["audio"],
    };
    const tools = this.get_direct_realtime_regular_tools();
    const hasBackendSessionTools =
      Array.isArray(this.directRealtimeSession?.session_config?.tools) ||
      Array.isArray(this.directRealtimeSession?.session?.tools);
    if (!hasBackendSessionTools && tools.length) {
      session.tools = tools;
      session.tool_choice = "auto";
    }
    channel.send(JSON.stringify({ type: "session.update", session }));
  }

  ensure_direct_realtime_audio() {
    if (this.directRealtimeRemoteAudio) return this.directRealtimeRemoteAudio;
    const audio = new Audio();
    audio.autoplay = true;
    audio.playsInline = true;
    audio.muted = false;
    const markStart = () => {
      this.clear_quick_mode_playback_release();
      // The remote track can enter `playing` immediately when the peer connects,
      // before any assistant response exists. Ignore that warm/idle playback state
      // so the mic stays open for the first user turn.
      if (
        !this.directRealtimeResponseActive &&
        !this.directRealtimeFirstAudioAt
      ) {
        return;
      }
      if (
        this.directRealtimeResponseActive &&
        this.directRealtimeLastUserDoneAt &&
        this.directRealtimeLastFirstAudioMs === null
      ) {
        this.directRealtimeLastFirstAudioMs =
          Date.now() - this.directRealtimeLastUserDoneAt;
      }
      this.directRealtimePlaybackActive = true;
      this.sync_direct_realtime_mic_gate();
    };
    audio.addEventListener("play", markStart);
    audio.addEventListener("playing", markStart);
    audio.addEventListener("timeupdate", markStart);
    const markEnd = () => {
      if (this.quickMode) {
        this.schedule_quick_mode_playback_release(650);
        return;
      }
      if (!this.directRealtimePlaybackActive && !this.is_speaking) {
        return;
      }
      this.directRealtimePlaybackActive = false;
      this.update_direct_realtime_speaking(false);
      this.sync_direct_realtime_mic_gate();
      if (this.quickMode) {
        this.schedule_quick_mode_direct_realtime_rearm();
      }
    };
    audio.addEventListener("pause", markEnd);
    audio.addEventListener("ended", markEnd);
    this.directRealtimeRemoteAudio = audio;
    return audio;
  }

  update_direct_realtime_speaking(active) {
    if (active) {
      this.directRealtimeAudioLastActiveAt = Date.now();
      this.sync_direct_realtime_mic_gate();
      if (this.is_speaking) return;
      this.is_speaking = true;
      this.lastSpeakEndAt = 0;
      this.on_speak_start();
      return;
    }
    this.sync_direct_realtime_mic_gate();
    if (!this.is_speaking) return;
    this.is_speaking = false;
    this.lastSpeakEndAt = Date.now();
    this.on_speak_end();
  }

  sync_direct_realtime_mic_gate() {
    if (!this.directRealtimeMicTrack) return;
    const shouldEnable = Boolean(
      this.is_recording &&
      !this.is_muted &&
      !this.is_speaking &&
      !this.directRealtimeResponseActive &&
      !this.directRealtimePlaybackActive,
    );
    this.directRealtimeMicTrack.enabled = shouldEnable;
    this.log_direct_realtime("mic-gate", { shouldEnable });
  }

  schedule_direct_realtime_restart(delayMs = 300) {
    if (!this.autoListen || this.is_muted) return;
    if (this.directRealtimeRestartTimer) return;
    this.directRealtimeRestartTimer = setTimeout(
      () => {
        this.directRealtimeRestartTimer = null;
        if (!this.autoListen || this.is_muted || this.is_recording) return;
        this.start_recording().catch(() => {});
      },
      Math.max(50, Number(delayMs) || 300),
    );
  }

  stop_direct_realtime_audio_monitor() {
    if (this.directRealtimeAudioMonitorTimer) {
      clearInterval(this.directRealtimeAudioMonitorTimer);
      this.directRealtimeAudioMonitorTimer = null;
    }
    if (this.directRealtimeAudioSource) {
      try {
        this.directRealtimeAudioSource.disconnect();
      } catch {}
      this.directRealtimeAudioSource = null;
    }
    if (this.directRealtimeAudioAnalyser) {
      try {
        this.directRealtimeAudioAnalyser.disconnect();
      } catch {}
      this.directRealtimeAudioAnalyser = null;
    }
    this.directRealtimeAudioLastActiveAt = 0;
    this.update_direct_realtime_speaking(false);
  }

  set_direct_realtime_connecting(connecting) {
    const next = Boolean(connecting);
    if (this.directRealtimeConnectingState === next) return;
    this.directRealtimeConnectingState = next;
    this.on_connecting_change(next);
  }

  log_direct_realtime(event, extra = {}) {
    try {
      console.info("[direct-rt]", event, {
        recording: this.is_recording,
        muted: this.is_muted,
        speaking: this.is_speaking,
        responseActive: this.directRealtimeResponseActive,
        playbackActive: this.directRealtimePlaybackActive,
        micEnabled: Boolean(this.directRealtimeMicTrack?.enabled),
        micReadyState: this.directRealtimeMicTrack?.readyState || null,
        dcState: this.directRealtimeDataChannel?.readyState || null,
        peerState: this.directRealtimePeer?.connectionState || null,
        ...extra,
      });
    } catch {}
  }

  get_regular_debug_state() {
    return {
      recording: this.is_recording,
      muted: this.is_muted,
      speaking: this.is_speaking,
      autoListen: this.autoListen,
      voiceRequestInFlight: this.voiceRequestInFlight,
      liveTurnActive: this.liveTurnActive,
      liveTurnDone: this.liveTurnDone,
      liveTurnAudioDone: this.liveTurnAudioDone,
      liveTurnMode: this.liveTurnMode,
      liveReceivedAudio: this.liveReceivedAudio,
      liveTurnOutputLen: String(this.liveTurnOutput || "").length,
      activeSocket:
        this.activeSocket === this.liveRealtimeSocket
          ? "liveRealtimeSocket"
          : this.activeSocket === this.liveSttSocket
            ? "liveSttSocket"
            : this.activeSocket
              ? "other"
              : "none",
      liveRealtimeSocketState: this.liveRealtimeSocket?.readyState ?? null,
      liveSttSocketState: this.liveSttSocket?.readyState ?? null,
      directResponseActive: this.directRealtimeResponseActive,
      directPlaybackActive: this.directRealtimePlaybackActive,
      realtimeSources: Array.isArray(this.realtimeSources)
        ? this.realtimeSources.length
        : 0,
      realtimePendingSamples: this.realtimePendingSamples?.length || 0,
      activeAudio: Boolean(this.activeAudio),
      recorderState: this.mediaRecorder?.state || "inactive",
      lastSpeakEndAgoMs: this.lastSpeakEndAt
        ? Date.now() - this.lastSpeakEndAt
        : null,
      lastLiveTurnActivityAgoMs: this.liveTurnLastActivityAt
        ? Date.now() - this.liveTurnLastActivityAt
        : null,
    };
  }

  log_regular_voice(event, extra = {}) {
    try {
      console.info("[regular-voice]", event, {
        ...this.get_regular_debug_state(),
        ...extra,
      });
    } catch {}
  }

  handle_direct_realtime_message(event) {
    const type = String(event?.type || "");
    if (!type) return;
    if (
      type === "response.output_item.added" ||
      type === "response.output_item.done" ||
      type === "response.function_call_arguments.delta" ||
      type === "response.function_call_arguments.done"
    ) {
      this.log_direct_realtime(type, {
        itemType: String(event?.item?.type || ""),
        itemId: String(event?.item?.id || event?.item_id || ""),
        callId: String(event?.item?.call_id || event?.call_id || ""),
        name: String(event?.item?.name || event?.name || ""),
      });
    }
    if (
      type === "conversation.item.input_audio_transcription.completed" &&
      !this.use_backend_stt_for_direct_realtime()
    ) {
      this.log_direct_realtime(type, {
        transcript: String(event?.transcript || "").slice(0, 120),
      });
      const transcript = String(event?.transcript || "").trim();
      if (!transcript) return;
      this.directRealtimeUserText = transcript;
      this.directRealtimeLastUserDoneAt = Date.now();
      this.on_message({ message: transcript, from: "user" });
      const last = this.conversation[this.conversation.length - 1];
      if (
        !(
          last &&
          last.role === "user" &&
          String(last.content || "").trim() === transcript
        )
      ) {
        this.conversation.push({ role: "user", content: transcript });
      }
      void this.persist_chat_message("user", transcript);
      return;
    }
    if (type === "response.created") {
      this.log_direct_realtime(type, {
        responseId: String(event?.response?.id || ""),
      });
      this.directRealtimeResponseId = String(event?.response?.id || "");
      this.directRealtimeFinalizedResponseId = null;
      this.directRealtimeResponseActive = true;
      this.directRealtimeAssistantText = "";
      this.directRealtimeFirstAudioAt = 0;
      this.directRealtimeLastOutputAudioDeltaAt = 0;
      this.directRealtimeOutputAudioStoppedAt = 0;
      this.sync_direct_realtime_mic_gate();
      return;
    }
    if (type === "response.output_item.done") {
      const item = this.merge_direct_realtime_tool_item(event?.item);
      if (item && String(item.type || "") === "function_call") {
        this.handle_direct_realtime_tool_call(item).catch((error) => {
          this.on_message({
            message: this.format_message(
              error?.message || error || "Realtime tool failed.",
            ),
            from: "bot",
          });
        });
        return;
      }
    }
    if (type === "response.output_item.added") {
      const item = this.merge_direct_realtime_tool_item(event?.item);
      if (
        item &&
        String(item.type || "") === "function_call" &&
        String(item["arguments"] || "").trim()
      ) {
        this.handle_direct_realtime_tool_call(item).catch((error) => {
          this.on_message({
            message: this.format_message(
              error?.message || error || "Realtime tool failed.",
            ),
            from: "bot",
          });
        });
      }
      return;
    }
    if (type === "response.function_call_arguments.delta") {
      this.merge_direct_realtime_tool_arguments(event, false);
      return;
    }
    if (type === "response.function_call_arguments.done") {
      const item = this.merge_direct_realtime_tool_arguments(event, true);
      if (item) {
        this.handle_direct_realtime_tool_call(item).catch((error) => {
          this.on_message({
            message: this.format_message(
              error?.message || error || "Realtime tool failed.",
            ),
            from: "bot",
          });
        });
      }
      return;
    }
    if (type === "output_audio_buffer.started") {
      this.log_direct_realtime(type);
      if (!this.quickMode) {
        this.directRealtimePlaybackActive = true;
        this.sync_direct_realtime_mic_gate();
      }
      return;
    }
    if (
      type === "output_audio_buffer.stopped" ||
      type === "output_audio_buffer.cleared"
    ) {
      this.log_direct_realtime(type);
      if (this.quickMode) {
        const stoppedAt = Date.now();
        this.directRealtimeOutputAudioStoppedAt = stoppedAt;
        this.clear_quick_mode_playback_release();
        setTimeout(() => {
          this.finish_quick_mode_playback(stoppedAt);
        }, 220);
        return;
      }
      this.directRealtimePlaybackActive = false;
      if (!this.directRealtimeResponseActive) {
        this.update_direct_realtime_speaking(false);
      }
      this.sync_direct_realtime_mic_gate();
      return;
    }
    if (
      type === "response.audio.delta" ||
      type === "response.output_audio.delta"
    ) {
      this.directRealtimeLastOutputAudioDeltaAt = Date.now();
      if (!this.directRealtimeFirstAudioAt) {
        this.directRealtimeFirstAudioAt = Date.now();
        if (this.directRealtimeLastUserDoneAt) {
          this.directRealtimeLastFirstAudioMs =
            this.directRealtimeFirstAudioAt - this.directRealtimeLastUserDoneAt;
        }
      }
      this.clear_quick_mode_playback_release();
      if (this.quickMode && !this.directRealtimePlaybackActive) {
        this.directRealtimePlaybackActive = true;
        this.sync_direct_realtime_mic_gate();
      }
      if (this.quickMode) {
        this.schedule_quick_mode_playback_release(1900);
      }
      return;
    }
    if (
      type === "response.audio_transcript.delta" ||
      type === "response.output_audio_transcript.delta" ||
      type === "response.text.delta" ||
      type === "response.output_text.delta"
    ) {
      const delta = String(event?.delta || "");
      if (!delta) return;
      this.directRealtimeAssistantText += delta;
      this.on_message({
        message: this.directRealtimeAssistantText,
        from: "bot",
        stream: true,
      });
      return;
    }
    if (type === "response.done" || type === "response.completed") {
      this.log_direct_realtime(type);
      const outputs = Array.isArray(event?.response?.output)
        ? event.response.output
        : [];
      let queuedToolCall = false;
      for (const item of outputs) {
        const mergedItem = this.merge_direct_realtime_tool_item(item);
        if (mergedItem && String(mergedItem.type || "") === "function_call") {
          queuedToolCall = true;
          this.handle_direct_realtime_tool_call(mergedItem).catch((error) => {
            this.on_message({
              message: this.format_message(
                error?.message || error || "Realtime tool failed.",
              ),
              from: "bot",
            });
          });
        }
      }
      if (!queuedToolCall && this.directRealtimeToolCallsInFlight === 0) {
        this.directRealtimeResponseActive = false;
      }
      if (!this.directRealtimePlaybackActive) {
        this.update_direct_realtime_speaking(false);
      } else {
        if (this.quickMode) {
          this.schedule_quick_mode_playback_release(1400);
        } else {
          setTimeout(() => {
            if (
              !this.directRealtimeResponseActive &&
              this.directRealtimePlaybackActive &&
              !this.is_speaking
            ) {
              this.directRealtimePlaybackActive = false;
              this.sync_direct_realtime_mic_gate();
              if (!this.voiceRequestInFlight) {
                this.maybe_auto_listen();
              }
            }
          }, 1800);
        }
      }
      this.sync_direct_realtime_mic_gate();
      if (!this.finalize_direct_realtime_assistant_response()) {
        setTimeout(
          () => this.finalize_direct_realtime_assistant_response(),
          120,
        );
      }
      if (this.quickMode && !this.directRealtimePlaybackActive) {
        this.schedule_quick_mode_direct_realtime_rearm();
      }
      return;
    }
    if (type === "error") {
      this.log_direct_realtime(type, {
        code: String(event?.error?.code || event?.code || ""),
      });
      const code = String(event?.error?.code || event?.code || "")
        .trim()
        .toLowerCase();
      if (
        ["conversation_already_has_active_response", "invalid_value"].includes(
          code,
        )
      ) {
        return;
      }
      this.directRealtimeResponseActive = false;
      this.directRealtimePlaybackActive = false;
      this.update_direct_realtime_speaking(false);
      this.sync_direct_realtime_mic_gate();
      if (this.quickMode) {
        this.schedule_quick_mode_direct_realtime_rearm();
      } else if (!this.voiceRequestInFlight) {
        this.maybe_auto_listen();
      }
      const message = this.format_message(event?.error || event);
      this.on_message({ message, from: "bot" });
    }
  }

  get_direct_realtime_tool_call_key(item = {}) {
    return String(item?.call_id || item?.id || item?.item_id || "").trim();
  }

  merge_direct_realtime_tool_item(item) {
    if (!item || typeof item !== "object") return item;
    if (String(item.type || "") !== "function_call") return item;
    const key = this.get_direct_realtime_tool_call_key(item);
    if (!key) return item;
    const existing = this.directRealtimePendingToolCalls.get(key) || {};
    const merged = {
      ...existing,
      ...item,
      arguments: String(item["arguments"] || existing["arguments"] || ""),
      name: String(item.name || existing.name || ""),
      call_id: String(item.call_id || existing.call_id || key),
      id: String(item.id || existing.id || ""),
      type: "function_call",
    };
    this.directRealtimePendingToolCalls.set(key, merged);
    return merged;
  }

  merge_direct_realtime_tool_arguments(event, isDone = false) {
    const key = this.get_direct_realtime_tool_call_key(event);
    if (!key) return null;
    const existing = this.directRealtimePendingToolCalls.get(key) || {
      type: "function_call",
      call_id: String(event?.call_id || ""),
      id: String(event?.item_id || ""),
      name: String(event?.name || ""),
      arguments: "",
    };
    const nextArguments = isDone
      ? String(event?.arguments || existing.arguments || "")
      : String(existing.arguments || "") +
        String(event?.delta || event?.arguments || "");
    const merged = {
      ...existing,
      type: "function_call",
      call_id: String(event?.call_id || existing.call_id || key),
      id: String(event?.item_id || existing.id || ""),
      name: String(event?.name || existing.name || ""),
      arguments: nextArguments,
    };
    this.directRealtimePendingToolCalls.set(key, merged);
    if (!isDone) return null;
    return merged;
  }

  async handle_direct_realtime_tool_call(item) {
    const callId = String(item?.call_id || item?.id || "").trim();
    const toolName = String(item?.name || "").trim();
    if (!callId || !toolName) return;
    if (this.directRealtimeHandledToolCallIds.has(callId)) return;
    this.directRealtimeHandledToolCallIds.add(callId);
    let parsedArgs = {};
    try {
      parsedArgs = item?.arguments
        ? JSON.parse(String(item.arguments || "{}"))
        : {};
    } catch {
      parsedArgs = {};
    }
    if (
      !parsedArgs ||
      typeof parsedArgs !== "object" ||
      Array.isArray(parsedArgs)
    ) {
      parsedArgs = {};
    }
    if (!String(parsedArgs.user_input || "").trim()) {
      parsedArgs.user_input = String(this.directRealtimeUserText || "").trim();
    }
    const channel = await this.wait_for_direct_realtime_data_channel_open(
      this.directRealtimeDataChannel,
    );
    this.directRealtimeToolCallsInFlight += 1;
    this.directRealtimeResponseActive = true;
    this.sync_direct_realtime_mic_gate();
    this.log_direct_realtime("tool-call-start", { callId, toolName });
    this.schedule_direct_realtime_ack(toolName, parsedArgs);
    try {
      const data = await this.execute_realtime_tool_call(toolName, parsedArgs);
      const output = String(data?.output || "").trim();
      const directSummary = this.extract_direct_realtime_backend_summary(data);
      if (directSummary) {
        this.directRealtimeResponseActive = false;
        this.directRealtimeAssistantText = directSummary;
        this.directRealtimeResponseId = "";
        this.directRealtimeFinalizedResponseId = "";
        this.log_direct_realtime("tool-call-direct-summary", {
          callId,
          toolName,
          summaryLength: directSummary.length,
        });
        this.finalize_direct_realtime_assistant_response();
        this.schedule_direct_realtime_rearm(2600);
        return;
      }
      channel.send(
        JSON.stringify({
          type: "conversation.item.create",
          item: {
            type: "function_call_output",
            call_id: callId,
            output: output || "No output.",
          },
        }),
      );
      channel.send(
        JSON.stringify({
          type: "response.create",
          response: this.get_direct_realtime_post_tool_response_options(),
        }),
      );
      this.log_direct_realtime("tool-call-finished", {
        callId,
        toolName,
        outputLength: output.length,
      });
    } catch (error) {
      const message = this.format_message(
        error?.message || error || "Realtime tool failed.",
      );
      channel.send(
        JSON.stringify({
          type: "conversation.item.create",
          item: {
            type: "function_call_output",
            call_id: callId,
            output: message,
          },
        }),
      );
      channel.send(
        JSON.stringify({
          type: "response.create",
          response: this.get_direct_realtime_post_tool_response_options(),
        }),
      );
      this.log_direct_realtime("tool-call-error", {
        callId,
        toolName,
        message,
      });
    } finally {
      this.clear_direct_realtime_ack();
      this.directRealtimeToolCallsInFlight = Math.max(
        0,
        this.directRealtimeToolCallsInFlight - 1,
      );
      this.directRealtimePendingToolCalls.delete(callId);
      this.sync_direct_realtime_mic_gate();
    }
  }

  async ensure_direct_realtime_connection() {
    if (!this.use_direct_realtime_webrtc()) return null;
    if (
      this.directRealtimePeer &&
      this.directRealtimePeer.connectionState !== "closed"
    ) {
      return this.directRealtimePeer;
    }
    if (this.directRealtimeConnecting) {
      return this.directRealtimeConnecting;
    }
    this.directRealtimeConnecting = (async () => {
      this.set_direct_realtime_connecting(true);
      const session = await this.fetch_direct_realtime_client_secret();
      const secret = String(session?.client_secret || "").trim();
      if (!secret) {
        throw new Error("Realtime client secret is missing.");
      }
      // if (!this.stream) {
      //     try {
      //         await this.setupMic();
      //     } catch {
      //     }
      // }
      const pc = new RTCPeerConnection();
      const audio = this.ensure_direct_realtime_audio();
      const remoteStream = new MediaStream();
      audio.srcObject = remoteStream;
      pc.ontrack = (evt) => {
        const [stream] = evt.streams || [];
        if (stream) {
          audio.srcObject = stream;
        } else if (evt.track) {
          remoteStream.addTrack(evt.track);
        }
        audio.play().catch(() => {});
      };
      const channel = pc.createDataChannel("oai-events");
      channel.addEventListener("open", () => {
        this.log_direct_realtime("data-channel-open");
        if (this.quickMode) {
          this.arm_quick_mode_direct_realtime();
        }
        this.sync_direct_realtime_mic_gate();
      });
      channel.addEventListener("message", (evt) => {
        try {
          this.handle_direct_realtime_message(JSON.parse(String(evt.data)));
        } catch {}
      });
      channel.addEventListener("close", () => {
        this.log_direct_realtime("data-channel-close");
        if (!this.directRealtimeResponseActive && this.is_speaking) {
          this.is_speaking = false;
          this.lastSpeakEndAt = Date.now();
          this.on_speak_end();
        }
        const wasRecording = this.is_recording;
        this.close_direct_realtime_connection();
        if (wasRecording) {
          this.is_recording = false;
          this.on_record_stop();
          this.schedule_direct_realtime_restart(250);
        }
      });
      pc.addEventListener("connectionstatechange", () => {
        const state = String(pc.connectionState || "");
        this.log_direct_realtime("peer-connection-state", { state });
        if (state === "connected") {
          if (this.quickMode) {
            this.arm_quick_mode_direct_realtime();
          }
          this.sync_direct_realtime_mic_gate();
          return;
        }
        if (!["failed", "closed", "disconnected"].includes(state)) return;
        const wasRecording = this.is_recording;
        this.close_direct_realtime_connection();
        if (wasRecording) {
          this.is_recording = false;
          this.on_record_stop();
          this.schedule_direct_realtime_restart(
            state === "disconnected" ? 200 : 500,
          );
        }
      });
      if (
        !this.use_backend_stt_for_direct_realtime() &&
        this.stream?.getAudioTracks?.().length
      ) {
        for (const track of this.stream.getAudioTracks()) {
          track.enabled = false;
          pc.addTrack(track, this.stream);
          this.directRealtimeMicTrack = track;
        }
      } else {
        this.directRealtimeMicTrack = null;
        // Allow text-only sessions to establish and receive audio even when the
        // browser cannot provide a microphone stream yet.
        pc.addTransceiver("audio", { direction: "recvonly" });
      }
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await this.wait_for_ice_complete(pc);
      const sdp = String(pc.localDescription?.sdp || offer.sdp || "");
      let answerResponse = null;
      try {
        answerResponse = await fetch(
          "https://api.openai.com/v1/realtime/calls",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${secret}`,
              "Content-Type": "application/sdp",
            },
            body: sdp,
          },
        );
      } catch (error) {
        if (!this.quickMode) {
          this.directRealtimeRegularFallback = true;
          this.log_direct_realtime("regular-direct-fallback", {
            phase: "fetch",
            message: String(error?.message || error || ""),
          });
          try {
            pc.close();
          } catch {}
          return null;
        }
        throw error;
      }
      if (!answerResponse.ok) {
        const detail = await answerResponse
          .text()
          .catch(() => "Failed to connect realtime audio.");
        if (!this.quickMode) {
          this.directRealtimeRegularFallback = true;
          this.log_direct_realtime("regular-direct-fallback", {
            phase: "response",
            status: Number(answerResponse.status || 0),
            message: String(detail || "Failed to connect realtime audio."),
          });
          try {
            pc.close();
          } catch {}
          return null;
        }
        throw new Error(detail || "Failed to connect realtime audio.");
      }
      const answerSdp = await answerResponse.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
      this.log_direct_realtime("remote-description-set");
      this.directRealtimeSession = session;
      this.directRealtimePeer = pc;
      this.directRealtimeDataChannel = channel;
      await this.wait_for_direct_realtime_data_channel_open(channel);
      this.apply_direct_realtime_regular_session(channel);
      return pc;
    })();
    try {
      return await this.directRealtimeConnecting;
    } finally {
      this.directRealtimeConnecting = null;
      this.set_direct_realtime_connecting(false);
    }
  }

  close_direct_realtime_connection() {
    const sttSocket = this.liveSttSocket;
    this.liveSttSocket = null;
    this.liveSttSocketReady = null;
    if (sttSocket) {
      try {
        sttSocket.close();
      } catch {}
    }
    const channel = this.directRealtimeDataChannel;
    this.directRealtimeDataChannel = null;
    if (channel) {
      try {
        channel.close();
      } catch {}
    }
    const pc = this.directRealtimePeer;
    this.directRealtimePeer = null;
    if (pc) {
      try {
        pc.close();
      } catch {}
    }
    const audio = this.directRealtimeRemoteAudio;
    this.directRealtimeRemoteAudio = null;
    if (audio) {
      try {
        audio.pause();
      } catch {}
      audio.srcObject = null;
    }
    this.stop_direct_realtime_audio_monitor();
    this.directRealtimeSession = null;
    this.directRealtimeResponseActive = false;
    this.directRealtimePlaybackActive = false;
    this.directRealtimeResponseId = null;
    this.directRealtimeAssistantText = "";
    this.directRealtimeUserText = "";
    this.directRealtimeHandledToolCallIds.clear();
    this.directRealtimePendingToolCalls.clear();
    this.directRealtimeToolCallsInFlight = 0;
    this.clear_direct_realtime_ack();
    this.clear_quick_mode_playback_release();
    if (this.directRealtimeRearmTimer) {
      clearTimeout(this.directRealtimeRearmTimer);
      this.directRealtimeRearmTimer = null;
    }
    this.sync_direct_realtime_mic_gate();
    this.set_direct_realtime_connecting(false);
  }

  async transcribe_and_send(blob) {
    if (!blob || !blob.size) return "";

    const form = new FormData();

    // Clean MIME type
    let mime = String(
      blob.type ||
        this.mediaRecorder?.mimeType ||
        this.recorderMimeType ||
        "audio/webm",
    ).split(";")[0];

    let ext = "webm";
    if (/ogg/i.test(mime)) ext = "ogg";
    else if (/mp4|m4a/i.test(mime)) ext = "m4a";
    else if (/wav/i.test(mime)) ext = "wav";

    form.append("file", blob, `audio.${ext}`);

    if (this.assistantId) {
      form.append("assistant_id", String(this.assistantId));
    }

    const response = await fetch(
      `${process.env.REACT_APP_AI_SERVER}/ai/speech/transcribe`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          ...this.auth_headers(),
        },
        body: form,
      },
    );

    if (!response.ok) {
      let detail = "Voice transcription failed.";
      try {
        const data = await response.json();
        detail = data?.detail || detail;
      } catch {}
      throw new Error(detail);
    }

    const data = await response.json().catch(() => ({}));
    const transcript = String(data?.text || "").trim();
    if (!transcript) return "";

    this.directRealtimeUserText = transcript;
    this.directRealtimeLastUserDoneAt = Date.now();
    this.directRealtimeLastFirstAudioMs = null;

    await this.send_text_message(transcript);

    return transcript;
  }

  async ensure_live_stt_socket() {
    if (
      this.liveSttSocket &&
      this.liveSttSocket.readyState === WebSocket.OPEN
    ) {
      return this.liveSttSocket;
    }
    if (this.liveSttSocketReady) {
      return this.liveSttSocketReady;
    }
    const wsUrl = this.get_stt_stream_ws_url();
    if (!wsUrl)
      throw new Error("Streaming transcription endpoint unavailable.");
    this.liveSttSocketReady = new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      this.liveSttSocket = ws;
      ws.addEventListener(
        "open",
        () => {
          this.attach_live_stt_socket_handlers(ws);
          resolve(ws);
        },
        { once: true },
      );
      ws.addEventListener(
        "error",
        () => reject(new Error("Streaming transcription websocket error")),
        { once: true },
      );
      ws.addEventListener("close", () => {
        if (this.liveSttSocket === ws) {
          this.liveSttSocket = null;
        }
        this.voicePipelineReady = false;
        this.liveSttSocketReady = null;
      });
    });
    return this.liveSttSocketReady;
  }

  attach_live_stt_socket_handlers(ws) {
    if (ws.__vcsLiveSttHandlersAttached) return;
    ws.__vcsLiveSttHandlersAttached = true;
    const clearPartialFinalizeTimer = () => {
      if (this.liveSttFinalizeTimer) {
        clearTimeout(this.liveSttFinalizeTimer);
        this.liveSttFinalizeTimer = null;
      }
    };
    const resolveStreamingTranscriptEarly = () => {
      const finalText = String(this.liveTurnOutput || "").trim();
      if (!finalText || !this.liveTurnResolve) return;
      const resolve = this.liveTurnResolve;
      this.liveTurnResolve = null;
      resolve(finalText);
      this.reset_live_turn_state();
    };
    ws.addEventListener("message", (event) => {
      let parsed = null;
      try {
        parsed = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (!parsed || typeof parsed !== "object") return;
      const liveSttActive = this.liveTurnMode === "stt" && this.liveTurnActive;
      if (
        parsed.type === "transcription.delta" &&
        typeof parsed.delta === "string"
      ) {
        if (!liveSttActive) return;
        this.liveTurnOutput += parsed.delta;
        return;
      }
      if (parsed.type === "transcription.completed") {
        if (!liveSttActive) return;
        if (!this.quickMode)
          this.log_regular_voice("stt-transcription-completed", {
            textLength: String(parsed.text || this.liveTurnOutput || "").trim()
              .length,
          });
        clearPartialFinalizeTimer();
        const finalText = String(
          parsed.text || this.liveTurnOutput || "",
        ).trim();
        if (this.liveTurnResolve) {
          const resolve = this.liveTurnResolve;
          this.liveTurnResolve = null;
          resolve(finalText);
        //   this.reset_live_turn_state();
        }
        this.reset_live_turn_state();
        return;
      }
      if (parsed.type === "input_audio_buffer.speech_stopped") {
        if (!liveSttActive) return;
        if (!this.quickMode) this.log_regular_voice("stt-speech-stopped");
        this.liveSttSpeechStoppedAt = Date.now();
        clearPartialFinalizeTimer();
        this.liveSttFinalizeTimer = setTimeout(() => {
          resolveStreamingTranscriptEarly();
        }, 320);
        return;
      }
      if (parsed.type === "commit_empty" || parsed.type === "noop") {
        if (!liveSttActive) return;
        if (!this.quickMode)
          this.log_regular_voice("stt-commit-empty", { type: parsed.type });
        clearPartialFinalizeTimer();
        if (this.liveTurnResolve) {
          const resolve = this.liveTurnResolve;
          this.liveTurnResolve = null;
          resolve("");
          this.reset_live_turn_state();
        }
        this.reset_live_turn_state();
        setTimeout(() => {
          if (
            !this.autoListen ||
            this.is_muted ||
            this.is_recording ||
            this.is_speaking
          )
            return;
          this.lastSpeakEndAt = Date.now();
          this.maybe_auto_listen();
          this.schedule_direct_realtime_recording_restart(120);
        }, 50);
        return;
      }
      if (parsed.type === "error" && typeof parsed.error === "string") {
        if (!liveSttActive) return;
        if (!this.quickMode)
          this.log_regular_voice("stt-error", {
            error: String(parsed.error || ""),
          });
        clearPartialFinalizeTimer();
        const errText = String(parsed.error || "").toLowerCase();
        if (
          errText.includes("buffer too small") ||
          errText.includes("input audio buffer") ||
          errText.includes("commit empty")
        ) {
          if (this.liveTurnResolve) {
            const resolve = this.liveTurnResolve;
            this.liveTurnResolve = null;
            resolve("");
            this.reset_live_turn_state();
          }
          this.reset_live_turn_state();
          setTimeout(() => {
            if (
              !this.autoListen ||
              this.is_muted ||
              this.is_recording ||
              this.is_speaking
            )
              return;
            this.lastSpeakEndAt = Date.now();
            this.maybe_auto_listen();
            this.schedule_direct_realtime_recording_restart(120);
          }, 50);
          return;
        }
        if (this.liveTurnReject) {
          const reject = this.liveTurnReject;
          this.liveTurnReject = null;
          reject(new Error(String(parsed.error)));
        }
        this.reset_live_turn_state();
      }
    });
  }

  maybe_finalize_live_turn() {
    if (!this.liveTurnDone) {
      if (!this.quickMode)
        this.log_regular_voice("live-turn-finalize-skip", {
          reason: "notDone",
        });
      return;
    }
    if (this.liveReceivedAudio && !this.liveTurnAudioDone) {
      if (!this.quickMode)
        this.log_regular_voice("live-turn-finalize-skip", {
          reason: "awaitingAudioDone",
        });
      return;
    }
    if (!this.quickMode) this.log_regular_voice("live-turn-finalize");
    this.activeSocket = null;
    this.reset_live_turn_state();
    if (
      this.autoListen &&
      !this.is_muted &&
      !this.is_speaking &&
      !this.voiceRequestInFlight
    ) {
      this.lastSpeakEndAt = Date.now();
      this.maybe_auto_listen();
      this.schedule_direct_realtime_recording_restart(140);
    }
  }

  reset_live_turn_state() {
    if (this.liveSttFinalizeTimer) {
      clearTimeout(this.liveSttFinalizeTimer);
      this.liveSttFinalizeTimer = null;
    }
    if (this.liveTurnFinalizeTimer) {
      clearTimeout(this.liveTurnFinalizeTimer);
      this.liveTurnFinalizeTimer = null;
    }
    this.liveTurnLastActivityAt = 0;
    this.liveTurnActive = false;
    this.liveTurnDone = false;
    this.liveTurnAudioDone = false;
    this.liveTurnOutput = "";
    this.liveTurnMode = "realtime";
    this.liveReceivedAudio = false;
    this.activeTurnId = null;
    this.liveTurnResolve = null;
    this.liveTurnReject = null;
    this.voicePipelineReady = false;
    this.liveInputBytesSent = 0;
    this.liveInputBufferedChunks = [];
    this.liveInputBufferedBytes = 0;
    if (!this.quickMode) this.log_regular_voice("live-turn-reset");
  }

  async finish_live_audio_turn(clearOnly = false) {
    const ws =
      this.liveTurnMode === "stt"
        ? await this.ensure_live_stt_socket().catch(() => null)
        : await this.ensure_live_realtime_socket().catch(() => null);
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      if (!this.quickMode)
        this.log_regular_voice("finish-live-audio-turn-no-socket");
      this.reset_live_turn_state();
      return "";
    }
    if (!this.liveTurnActive) return;
    if (!this.quickMode)
      this.log_regular_voice("finish-live-audio-turn-enter", { clearOnly });
    const allowCommitWithoutLocalSpeech =
      this.liveTurnMode === "stt" &&
      (this.liveInputBytesSent > 0 ||
        this.liveInputBufferedBytes > 0 ||
        this.liveInputPreSpeechBytes > 0);
    if (!this.vadState.speechStarted && !allowCommitWithoutLocalSpeech) {
      ws.send(JSON.stringify({ type: "input_audio_buffer.clear" }));
      if (!this.quickMode)
        this.log_regular_voice("finish-live-audio-turn-clear-nospeech");
      this.reset_live_turn_state();
      return "";
    }
    const minCommitBytes = 4800;
    if (this.liveInputBufferedChunks.length) {
      if (this.liveInputPreSpeechChunks.length) {
        this.flush_live_pre_speech_chunks(ws);
      }
      this.flush_live_buffered_chunks(ws);
      clearOnly = false;
    }
    if (
      this.liveInputBytesSent > 0 &&
      this.liveInputBytesSent < minCommitBytes
    ) {
      const missingBytes = minCommitBytes - this.liveInputBytesSent;
      const silenceBytes = new Uint8Array(missingBytes + (missingBytes % 2));
      let binary = "";
      const chunkSize = 0x8000;
      for (let i = 0; i < silenceBytes.length; i += chunkSize) {
        const chunk = silenceBytes.subarray(i, i + chunkSize);
        binary += String.fromCharCode(...chunk);
      }

      ws.send(
        JSON.stringify({
          type: "input_audio_buffer.append",
          audio: btoa(binary),
        }),
      );
      this.liveInputBytesSent += silenceBytes.byteLength;
    }
    if (this.liveInputBytesSent === 0 && this.liveInputPreSpeechChunks.length) {
      this.flush_live_pre_speech_chunks(ws);
      clearOnly = false;
    }
    const hasActualAudio = this.liveInputBytesSent >= minCommitBytes;
    if (clearOnly && !hasActualAudio) {
      ws.send(JSON.stringify({ type: "input_audio_buffer.clear" }));
      if (!this.quickMode)
        this.log_regular_voice("finish-live-audio-turn-clear-empty");
      this.reset_live_turn_state();
      return "";
    }
    if (!hasActualAudio) {
      ws.send(JSON.stringify({ type: "input_audio_buffer.clear" }));
      if (!this.quickMode)
        this.log_regular_voice("finish-live-audio-turn-clear-too-small", {
          liveInputBytesSent: this.liveInputBytesSent,
        });
      this.reset_live_turn_state();
      return "";
    }
    const trailingFrames = Math.max(
      1,
      Math.round(
        (this.liveInputSampleRate * this.liveInputTrailingSilenceMs) / 1000,
      ),
    );
    const trailingSilence = new Uint8Array(trailingFrames * 2);
    let silenceBinary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < trailingSilence.length; i += chunkSize) {
      const chunk = trailingSilence.subarray(i, i + chunkSize);
      silenceBinary += String.fromCharCode(...chunk);
    }
    ws.send(
      JSON.stringify({
        type: "input_audio_buffer.append",
        audio: btoa(silenceBinary),
      }),
    );
    this.liveInputBytesSent += trailingSilence.byteLength;
    const turnPromise =
      this.liveTurnMode === "stt"
        ? new Promise((resolve, reject) => {
            this.liveTurnResolve = resolve;
            this.liveTurnReject = reject;
          })
        : null;
    ws.send(JSON.stringify({ type: "input_audio_buffer.commit" }));
    if (!this.quickMode)
      this.log_regular_voice("finish-live-audio-turn-commit", {
        liveInputBytesSent: this.liveInputBytesSent,
      });
    if (!turnPromise) return "";
    try {
      const localTranscriptFallback =
        this.liveTurnMode === "stt"
          ? new Promise((resolve) => {
              setTimeout(() => {
                const partial = String(this.liveTurnOutput || "").trim();
                if (partial) {
                  this.liveTurnResolve = null;
                  this.liveTurnReject = null;
                  this.reset_live_turn_state();
                  resolve(partial);
                  return;
                }
                resolve("");
              }, 1800);
            })
          : null;
      return await Promise.race([
        turnPromise,
        ...(localTranscriptFallback ? [localTranscriptFallback] : []),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("Streaming transcription timed out.")),
            15000,
          ),
        ),
      ]);
    } catch {
      return "";
    }
  }

  schedule_realtime_audio_drain_finalize(delayMs = 360) {
    if (this.realtimeDrainTimer) {
      clearTimeout(this.realtimeDrainTimer);
    }
    this.realtimeDrainTimer = setTimeout(
      () => {
        this.realtimeDrainTimer = null;
        if (this.quickMode) return;
        if (!this.use_live_voice_realtime()) return;
        if (this.is_recording || this.activeAudio) return;
        if (this.realtimeSources.length > 0) return;
        if (
          this.realtimePendingSamples &&
          this.realtimePendingSamples.length > 0
        )
          return;
        if (this.is_speaking) {
          this.is_speaking = false;
          this.lastSpeakEndAt = Date.now();
          this.on_speak_end();
        }
        const finalized = this.release_stale_live_realtime_turn(
          "local-audio-drained",
        );
        if (
          !finalized &&
          this.autoListen &&
          !this.is_muted &&
          !this.voiceRequestInFlight
        ) {
          this.maybe_auto_listen();
        }
      },
      Math.max(120, Number(delayMs) || 360),
    );
  }

  flush_live_pre_speech_chunks(ws) {
    if (!this.liveInputPreSpeechChunks.length) return;
    for (const bytes of this.liveInputPreSpeechChunks) {
      this.send_live_audio_bytes(ws, bytes);
    }
    this.liveInputPreSpeechChunks = [];
    this.liveInputPreSpeechBytes = 0;
  }

  queue_live_pre_speech_chunk(bytes) {
    const limitBytes = 24000;
    this.liveInputPreSpeechChunks.push(bytes);
    this.liveInputPreSpeechBytes += bytes.byteLength;
    while (
      this.liveInputPreSpeechBytes > limitBytes &&
      this.liveInputPreSpeechChunks.length
    ) {
      const dropped = this.liveInputPreSpeechChunks.shift();
      this.liveInputPreSpeechBytes -= (dropped && dropped.byteLength) || 0;
    }
  }

  buffer_live_audio_chunk(bytes) {
    this.liveInputBufferedChunks.push(bytes);
    this.liveInputBufferedBytes += bytes.byteLength;
  }

  send_live_audio_bytes(ws, bytes) {
    if (!ws || ws.readyState !== WebSocket.OPEN || !bytes?.byteLength) return;
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...chunk);
    }
    ws.send(
      JSON.stringify({
        type: "input_audio_buffer.append",
        audio: btoa(binary),
      }),
    );
    this.liveInputBytesSent += bytes.byteLength;
  }

  flush_live_buffered_chunks(ws) {
    if (!this.liveInputBufferedChunks.length) return;
    for (const bytes of this.liveInputBufferedChunks) {
      this.send_live_audio_bytes(ws, bytes);
    }
    this.liveInputBufferedChunks = [];
    this.liveInputBufferedBytes = 0;
  }

  ensure_live_input_processor() {
    if (!this.audioContext || !this.stream) return;
    if (this.liveInputProcessor) return;
    const inputSampleRate =
      Number(this.audioContext.sampleRate || 48000) || 48000;
    this.liveInputSampleRate = 24000;
    this.liveInputRemainder = [];
    this.liveInputBytesSent = 0;
    this.liveInputProcessor = this.audioContext.createScriptProcessor(
      4096,
      1,
      1,
    );
    this.liveInputGain = this.audioContext.createGain();
    this.liveInputGain.gain.value = 0;
    this.liveInputProcessor.onaudioprocess = (event) => {
      if (!this.is_recording || !this.liveTurnActive) return;
      const ws =
        this.liveTurnMode === "stt"
          ? this.liveSttSocket
          : this.liveRealtimeSocket;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      const input = event.inputBuffer.getChannelData(0);
      if (!input || !input.length) return;
      let rmsSum = 0;
      for (let i = 0; i < input.length; i += 1) {
        const sample = input[i] || 0;
        rmsSum += sample * sample;
      }
      const inputRms = Math.sqrt(rmsSum / input.length);
      const ratio = inputSampleRate / this.liveInputSampleRate;
      const outLength = Math.max(1, Math.floor(input.length / ratio));
      const pcm = new Int16Array(outLength);
      let srcIndex = 0;
      for (let i = 0; i < outLength; i += 1) {
        const idx = Math.min(input.length - 1, Math.floor(srcIndex));
        let sample = input[idx];
        sample = Math.max(-1, Math.min(1, sample));
        pcm[i] =
          sample < 0
            ? Math.round(sample * 0x8000)
            : Math.round(sample * 0x7fff);
        srcIndex += ratio;
      }
      const bytes = new Uint8Array(pcm.buffer);
      let binary = "";
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        const chunk = bytes.subarray(i, i + chunkSize);
        binary += String.fromCharCode(...chunk);
      }
      const now = Date.now();
      if (!this.vadState.speechStarted && inputRms >= this.liveInputSpeechRms) {
        this.vadState.speechStarted = true;
        this.vadState.lastVoiceAt = now;
      }
      const isStreamingSttTurn = this.liveTurnMode === "stt";
      if (isStreamingSttTurn) {
        const speechStartRms = Math.max(this.liveInputSpeechRms, 0.0075);
        const speechKeepaliveRms = Math.max(0.0055, speechStartRms * 0.72);
        if (inputRms >= speechStartRms) {
          this.vadState.voiceFrames = Math.min(
            this.vadState.voiceFrames + 1,
            12,
          );
        } else {
          this.vadState.voiceFrames = Math.max(
            this.vadState.voiceFrames - 1,
            0,
          );
        }
        if (!this.vadState.speechStarted && this.vadState.voiceFrames >= 2) {
          this.vadState.speechStarted = true;
          this.vadState.speechStartedAt = now;
          this.vadState.lastVoiceAt = now;
        } else if (
          this.vadState.speechStarted &&
          inputRms >= speechKeepaliveRms
        ) {
          this.vadState.lastVoiceAt = now;
        }
        this.send_live_audio_bytes(ws, bytes);
        if (
          this.vadState.speechStarted &&
          this.vadState.lastVoiceAt &&
          now - this.vadState.lastVoiceAt > this.liveInputTrailingSilenceMs
        ) {
          queueMicrotask(() => {
            if (this.is_recording && this.liveTurnActive) {
              this.stop_recording();
            }
          });
          return;
        }
        if (
          this.vadState.speechStarted &&
          this.vadState.speechStartedAt &&
          now - this.vadState.speechStartedAt > 6000
        ) {
          if (!this.quickMode) {
            this.log_regular_voice("stt-force-stop-after-speech", {
              speechMs: now - this.vadState.speechStartedAt,
              liveInputBytesSent: this.liveInputBytesSent,
            });
          }
          queueMicrotask(() => {
            if (this.is_recording && this.liveTurnActive) {
              this.stop_recording();
            }
          });
          return;
        }
        const maxStreamingTurnMs = this.vadState.speechStarted ? 13000 : 7000;
        if (now - this.vadState.startAt > maxStreamingTurnMs) {
          if (!this.quickMode) {
            this.log_regular_voice("stt-force-stop-max-duration", {
              speechStarted: this.vadState.speechStarted,
              inputRms,
              liveInputBytesSent: this.liveInputBytesSent,
            });
          }
          queueMicrotask(() => {
            if (this.is_recording && this.liveTurnActive) {
              this.stop_recording();
            }
          });
        }
        return;
      }
      if (!this.vadState.speechStarted && this.liveInputBytesSent === 0) {
        this.queue_live_pre_speech_chunk(bytes);
        if (now - this.vadState.startAt > 3500) {
          queueMicrotask(() => {
            if (
              this.is_recording &&
              this.liveTurnActive &&
              !this.vadState.speechStarted
            ) {
              this.stop_recording();
            }
          });
        }
        return;
      }
      if (this.vadState.speechStarted && this.liveInputPreSpeechChunks.length) {
        this.flush_live_pre_speech_chunks(ws);
      }
      if (this.vadState.speechStarted) {
        if (inputRms >= Math.max(0.008, this.liveInputSpeechRms * 0.55)) {
          this.vadState.lastVoiceAt = now;
        } else if (
          this.vadState.lastVoiceAt &&
          now - this.vadState.lastVoiceAt > this.liveInputTrailingSilenceMs
        ) {
          queueMicrotask(() => {
            if (this.is_recording && this.liveTurnActive) {
              this.stop_recording();
            }
          });
          return;
        }
        this.send_live_audio_bytes(ws, bytes);
        return;
      }
      this.buffer_live_audio_chunk(bytes);
    };
    if (this.audioSource) {
      this.audioSource.connect(this.liveInputProcessor);
      this.liveInputProcessor.connect(this.liveInputGain);
      this.liveInputGain.connect(this.audioContext.destination);
    }
  }

  async ensure_live_input_graph() {
    if (!this.stream) return false;
    if (!this.audioContext) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return false;
      this.audioContext = new AudioContextCtor();
    }
    if (!this.analyser) {
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 2048;
    }
    if (!this.audioSource) {
      this.audioSource = this.audioContext.createMediaStreamSource(this.stream);
      this.audioSource.connect(this.analyser);
    }
    if (this.audioContext.state === "suspended") {
      try {
        await this.audioContext.resume();
      } catch {}
    }
    return true;
  }

  async ensure_mic_vad() {
    if (!this.stream) return null;
    if (this.micVad) return this.micVad;
    if (this.micVadInit) return this.micVadInit;
    this.micVadInit = Promise.allSettled([
      import("onnxruntime-web"),
      import("@ricky0123/vad-web"),
    ])
      .then(async ([ortResult, vadResult]) => {
        const ort = ortResult?.status === "fulfilled" ? ortResult.value : null;
        try {
          if (ort?.env) ort.env.logLevel = "error";
        } catch {}
        const mod = vadResult?.status === "fulfilled" ? vadResult.value : null;
        const MicVAD = mod?.MicVAD;
        if (!MicVAD?.new) {
          this.micVadUnavailable = true;
          return null;
        }
        const pos = Number(process.env.REACT_APP_VAD_POSITIVE_THRESHOLD) || 0.6;
        const neg =
          Number(process.env.REACT_APP_VAD_NEGATIVE_THRESHOLD) || 0.45;
        const model =
          String(process.env.REACT_APP_VAD_MODEL || "legacy")
            .trim()
            .toLowerCase() === "v5"
            ? "v5"
            : "legacy";
        const ensureSlash = (value) =>
          String(value || "").endsWith("/")
            ? String(value || "")
            : `${String(value || "")}/`;
        const defaultVadBase =
          typeof window !== "undefined"
            ? `${window.location.origin}/vad/`
            : "/vad/";
        const baseAssetPath = ensureSlash(
          process.env.REACT_APP_VAD_BASE_PATH || defaultVadBase,
        );
        const onnxWASMBasePath = ensureSlash(
          process.env.REACT_APP_VAD_ONNX_WASM_BASE_PATH ||
            `${baseAssetPath}onnxruntime`,
        );
        try {
          if (ort?.env?.wasm) {
            ort.env.wasm.simd = false;
            ort.env.wasm.proxy = false;
            ort.env.wasm.numThreads = 1;
          }
        } catch {}
        const vad = await MicVAD.new({
          stream: this.stream,
          model,
          baseAssetPath,
          onnxWASMBasePath,
          positiveSpeechThreshold: pos,
          negativeSpeechThreshold: neg,
          redemptionFrames: 10,
          preSpeechPadFrames: 6,
          minSpeechFrames: 4,
          onSpeechStart: () => {
            this.vadState.speechStarted = true;
            this.vadState.lastVoiceAt = Date.now();
            this.clear_fallback_stop();
            if (this.vadNoSpeechTimer) {
              clearTimeout(this.vadNoSpeechTimer);
              this.vadNoSpeechTimer = null;
            }
          },
          onSpeechEnd: () => {
            this.vadState.lastVoiceAt = Date.now();
            if (this.vadStopTimer) clearTimeout(this.vadStopTimer);
            const stopDelayMs = Math.max(
              700,
              Number(this.liveInputTrailingSilenceMs) || 0,
            );
            this.vadStopTimer = setTimeout(() => {
              this.vadStopTimer = null;
              this.stop_recording();
            }, stopDelayMs);
          },
        });
        this.micVad = vad;
        return vad;
      })
      .catch(() => {
        this.micVadUnavailable = true;
        return null;
      })
      .finally(() => {
        this.micVadInit = null;
      });
    return this.micVadInit;
  }

  mute(is_muted = true) {
    this.is_muted = is_muted;
    if (is_muted) this.stop_recording({ closeRealtimeSession: true });
    else if (this.use_direct_realtime_webrtc() && this.is_recording)
      this.sync_direct_realtime_mic_gate();
  }

  async stream_agent_response_sse(payload, requestId = null) {
    const headers = {
      "Content-Type": "application/json",
      Accept: "text/event-stream, application/json",
      ...this.auth_headers(),
    };
    const response = await fetch(
      `${process.env.REACT_APP_AI_SERVER}${this.get_run_stream_path()}`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      },
    );

    if (response.status === 402) {
      this.on_message({
        message: "Insufficient text tokens. Please recharge.",
        from: "bot",
      });
      return "";
    }

    if (requestId !== null && requestId !== this.activeRequestId) {
      return "";
    }

    if (!response.ok) {
      let detail = "Failed to get response.";
      try {
        const data = await response.json();
        detail = this.format_message(data.detail || detail);
      } catch {}
      this.on_message({ message: detail, from: "bot" });
      return "";
    }

    const contentType = response.headers.get("Content-Type") || "";
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let output = "";
    let hasStreamed = false;

    const pushOutput = (delta) => {
      if (!delta) return;
      if (requestId !== null && requestId !== this.activeRequestId) return;
      output += delta;
      hasStreamed = true;
      this.on_message({ message: output, from: "bot", stream: true });
    };

    if (!reader) {
      const data = await response.json();
      const text = this.format_message(data.output || "");
      if (text) {
        this.on_message({ message: text, from: "bot" });
      }
      return text;
    }

    if (contentType.includes("text/event-stream")) {
      this.on_message({ message: "", from: "bot", stream: true });
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        buffer = buffer.replace(/\r\n/g, "\n");
        let separatorIndex = buffer.indexOf("\n\n");
        while (separatorIndex !== -1) {
          const packet = buffer.slice(0, separatorIndex);
          buffer = buffer.slice(separatorIndex + 2);
          const lines = packet.split("\n");
          const dataLines = lines
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.replace(/^data:\s?/, ""));
          const data = dataLines.join("\n").trim();
          if (!data) {
            separatorIndex = buffer.indexOf("\n\n");
            continue;
          }
          if (data === "[DONE]") {
            separatorIndex = buffer.indexOf("\n\n");
            continue;
          }
          let parsed;
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = null;
          }
          if (parsed && typeof parsed === "object") {
            if (typeof parsed.delta === "string") {
              pushOutput(parsed.delta);
            } else if (typeof parsed.token === "string") {
              pushOutput(parsed.token);
            } else if (typeof parsed.output === "string") {
              const nextOutput = parsed.output;
              if (
                !(
                  hasStreamed &&
                  (!nextOutput.trim() || nextOutput === "No response.")
                )
              ) {
                output = nextOutput;
                hasStreamed = true;
                this.on_message({ message: output, from: "bot", stream: true });
              }
            } else if (typeof parsed.text === "string") {
              pushOutput(parsed.text);
            } else if (typeof parsed.error === "string") {
              this.on_message({ message: parsed.error, from: "bot" });
              return parsed.error;
            }
          } else {
            pushOutput(data);
          }
          separatorIndex = buffer.indexOf("\n\n");
        }
      }
    } else {
      this.on_message({ message: "", from: "bot", stream: true });
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        pushOutput(chunk);
      }
    }

    if (!hasStreamed) {
      output = output.trim();
      if (output) {
        this.on_message({ message: output, from: "bot" });
        return output;
      }
    }

    output = output.trim();
    if (!output) {
      output = "No response.";
      this.on_message({ message: output, from: "bot", stream: true });
    }

    return output;
  }

  stop_active_audio(silent = false) {
    if (this.activeSocket) {
      try {
        this.activeSocket.close();
      } catch {
        // ignore
      }
      this.activeSocket = null;
    }
    this.stop_realtime_audio(silent);
    if (!this.activeAudio && typeof this.speechAbort !== "function") return;
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch (error) {
        // ignore
      }
      this.activeAudio = null;
    }
    if (typeof this.speechAbort === "function") {
      const abort = this.speechAbort;
      this.speechAbort = null;
      abort();
    }
    if (this.is_speaking) {
      this.is_speaking = false;
      this.lastSpeakEndAt = Date.now();
      if (!silent) {
        this.on_speak_end();
        this.maybe_auto_listen();
      }
    }
  }

  unlock_output_audio() {
    void (async () => {
      const ctx = await this.ensure_realtime_audio_context();
      if (!ctx) return;
      try {
        const buffer = ctx.createBuffer(1, 1, ctx.sampleRate || 24000);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
      } catch {}
    })();
  }

  mark_realtime_audio_done() {
    if (this.realtimeDrainTimer) {
      clearTimeout(this.realtimeDrainTimer);
      this.realtimeDrainTimer = null;
    }
    this.flush_realtime_audio_pending(true);
    this.realtimeAudioDone = true;
    this.maybe_finish_realtime_audio();
  }

  maybe_finish_realtime_audio() {
    if (!this.realtimeAudioDone) return;
    if (this.activeAudio) return;
    if (this.realtimeSources.length > 0) return;
    const ctx = this.realtimeAudioContext;
    if (ctx && this.realtimeNextTime > ctx.currentTime + 0.03) return;
    this.realtimeAudioDone = false;
    if (!this.is_speaking) return;
    this.is_speaking = false;
    this.lastSpeakEndAt = Date.now();
    this.on_speak_end();

    this.release_stale_voice_request_lock("audio_finished");
    this.release_stale_live_realtime_turn("audio-drained");
    this.maybe_auto_listen();
  }

  stop_realtime_audio(silent = false) {
    if (this.realtimeDrainTimer) {
      clearTimeout(this.realtimeDrainTimer);
      this.realtimeDrainTimer = null;
    }
    this.realtimeAudioDone = false;
    this.realtimeNextTime = 0;
    this.realtimePlaybackStartedAt = 0;
    this.realtimePendingSamples = new Float32Array(0);
    this.realtimePcmCarryByte = null;
    const activeSources = Array.isArray(this.realtimeSources)
      ? this.realtimeSources.splice(0)
      : [];
    this.realtimeSources = Array.isArray(this.realtimeSources)
      ? this.realtimeSources
      : [];
    for (const source of activeSources) {
      try {
        source.onended = null;
        source.stop(0);
      } catch {}
      try {
        source.disconnect();
      } catch {}
    }
    if (silent && this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {}
      this.activeAudio = null;
    }
    if (this.is_speaking && !this.activeAudio) {
      this.is_speaking = false;
      this.lastSpeakEndAt = Date.now();
      this.on_speak_end();

      if (!silent) this.maybe_auto_listen();
    }
  }

  async ensure_realtime_audio_context() {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return null;
    if (!this.realtimeAudioContext) {
      this.realtimeAudioContext = new AudioContextCtor();
    }
    if (this.realtimeAudioContext.state === "suspended") {
      try {
        await this.realtimeAudioContext.resume();
      } catch {}
    }
    return this.realtimeAudioContext;
  }

  decode_pcm16(base64) {
    const raw = atob(String(base64 || ""));
    const input = new Uint8Array(
      raw.length + (this.realtimePcmCarryByte === null ? 0 : 1),
    );
    let offset = 0;
    if (this.realtimePcmCarryByte !== null) {
      input[0] = this.realtimePcmCarryByte;
      this.realtimePcmCarryByte = null;
      offset = 1;
    }
    for (let i = 0; i < raw.length; i += 1) {
      input[offset + i] = raw.charCodeAt(i);
    }
    let usable = input.length;
    if (usable % 2 === 1) {
      this.realtimePcmCarryByte = input[usable - 1];
      usable -= 1;
    }
    const view = new DataView(input.buffer, input.byteOffset, usable);
    const samples = new Float32Array(usable / 2);
    for (let i = 0; i < usable; i += 2) {
      samples[i / 2] = view.getInt16(i, true) / 32768;
    }
    return samples;
  }

  resample_pcm(samples, fromRate, toRate) {
    if (
      !samples ||
      !samples.length ||
      !fromRate ||
      !toRate ||
      fromRate === toRate
    ) {
      return samples;
    }
    const outLen = Math.max(
      1,
      Math.round((samples.length * toRate) / fromRate),
    );
    const out = new Float32Array(outLen);
    const ratio = fromRate / toRate;
    for (let i = 0; i < outLen; i += 1) {
      const srcPos = i * ratio;
      const idx = Math.floor(srcPos);
      const next = Math.min(samples.length - 1, idx + 1);
      const frac = srcPos - idx;
      out[i] = samples[idx] + (samples[next] - samples[idx]) * frac;
    }
    return out;
  }

  concat_float32(left, right) {
    if (!left || !left.length) return right || new Float32Array(0);
    if (!right || !right.length) return left;
    const out = new Float32Array(left.length + right.length);
    out.set(left, 0);
    out.set(right, left.length);
    return out;
  }

  flush_realtime_audio_pending(force = false) {
    const ctx = this.realtimeAudioContext;
    const pending = this.realtimePendingSamples;
    if (!ctx || !pending || !pending.length) return;
    const hasQueuedAudio =
      Array.isArray(this.realtimeSources) && this.realtimeSources.length > 0;
    const targetMs = hasQueuedAudio
      ? this.realtimeSteadyBufferMs
      : this.realtimeInitialBufferMs;
    const minFrames = Math.max(
      2048,
      Math.round(ctx.sampleRate * (targetMs / 1000)),
    );
    if (!force && pending.length < minFrames) return;
    const samples = pending;
    this.realtimePendingSamples = new Float32Array(0);
    if (!this.is_speaking) {
      this.is_speaking = true;
      this.realtimePlaybackStartedAt = Date.now();
      this.lastSpeakEndAt = 0;
      this.on_speak_start();
    }
    const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    const now = ctx.currentTime;
    const leadSeconds = Math.max(
      0.005,
      (this.realtimeScheduleLeadMs || 0) / 1000,
    );

    const startAt = hasQueuedAudio
      ? Math.max(this.realtimeNextTime || 0, now + leadSeconds)
      : Math.max(now + leadSeconds, this.realtimeNextTime || 0);

    this.realtimeNextTime = startAt + buffer.duration;
    this.realtimeSources.push(source);
    source.onended = () => {
      this.realtimeSources = this.realtimeSources.filter(
        (item) => item !== source,
      );
      try {
        source.disconnect();
      } catch {}
      this.flush_realtime_audio_pending(true);
      if (this.realtimeSources.length === 0) {
        this.schedule_realtime_audio_drain_finalize(320);
      }
      this.maybe_finish_realtime_audio();
    };
    source.start(startAt);
  }

  async enqueue_realtime_audio(base64, sampleRate) {
    if (!this.audioEnabled || this.is_muted) return;
    if (this.realtimeDrainTimer) {
      clearTimeout(this.realtimeDrainTimer);
      this.realtimeDrainTimer = null;
    }
    const ctx = await this.ensure_realtime_audio_context();
    if (!ctx) return;
    let samples = this.decode_pcm16(base64);
    if (!samples.length) return;
    if (sampleRate && sampleRate !== ctx.sampleRate) {
      samples = this.resample_pcm(samples, sampleRate, ctx.sampleRate);
    }
    if (!samples.length) return;
    this.realtimePendingSamples = this.concat_float32(
      this.realtimePendingSamples,
      samples,
    );
    this.flush_realtime_audio_pending(false);
  }

  format_message(value) {
    if (typeof value === "string") return value;
    if (value === null || value === undefined) return "";
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  ws_send(payload) {
    if (!payload) return;
    if (payload.command === "text" && typeof payload.payload === "string") {
      this.send_text_message(payload.payload);
      return;
    }
    if (payload.command === "ui.output") {
      const text = JSON.stringify(payload.payload ?? payload);
      this.send_text_message(text);
    }
  }

  ws_send_raw(payload) {
    if (typeof payload === "string") {
      try {
        const parsed = JSON.parse(payload);
        this.ws_send(parsed);
      } catch {
        this.send_text_message(payload);
      }
    }
  }

  is_error_message(text) {
    const normalized = String(text || "")
      .trim()
      .toLowerCase();
    if (!normalized) return true;
    if (normalized === "no response." || normalized === "no response")
      return true;
    if (normalized.startsWith("transcription failed")) return true;
    if (normalized.startsWith("unable to reach the assistant")) return true;
    if (normalized.startsWith("network error")) return true;
    if (normalized.startsWith("auth token is missing")) return true;
    if (normalized.startsWith("assistant is not configured")) return true;
    if (normalized.includes("audio tokens")) return true;
    return normalized.includes("recharge audio");
  }

  sanitize_messages(messages) {
    if (!Array.isArray(messages)) return [];
    return messages.filter((msg) => {
      if (!msg || !msg.content || !String(msg.content).trim()) return false;
      if (msg.role !== "assistant") return true;
      return !this.is_error_message(msg.content);
    });
  }

  get_recent_messages(messages, limit = this.maxHistoryMessages) {
    if (!Array.isArray(messages)) return [];
    const safeLimit = Number.isFinite(limit)
      ? Math.max(limit, 1)
      : this.maxHistoryMessages;
    if (messages.length <= safeLimit) return messages;
    return messages.slice(messages.length - safeLimit);
  }

  async stream_agent_response(payload, requestId = null) {
    const realtimeUrl = this.get_run_realtime_ws_url();
    if (!realtimeUrl) {
      throw new Error("Realtime endpoint unavailable.");
    }
    return this.stream_agent_response_realtime(realtimeUrl, payload, requestId);
  }

  async stream_agent_response_ws(wsUrl, payload, requestId = null) {
    const enrichedPayload = {
      ...payload,
      auth_token: this.authToken || undefined,
      client_session_id: this.clientSessionId || undefined,
    };

    return new Promise((resolve, reject) => {
      let output = "";
      let hasStreamed = false;
      let resolved = false;
      let opened = false;
      let receivedAudio = false;
      let userTranscript = "";
      let userTranscriptShown = false;
      let lastTranscriptDelta = "";
      let doneReceived = false;
      let closeTimer = null;

      const ws = new WebSocket(wsUrl);
      this.activeSocket = ws;
      this.activeSocket = ws;

      const finalize = (finalText) => {
        if (resolved) return;
        if (requestId !== null && requestId !== this.activeRequestId) {
          resolved = true;
          return;
        }
        resolved = true;
        const text = (finalText || output).trim() || "No response.";
        this.on_message({ message: text, from: "bot" });
        this.voiceRequestInFlight = false;
        resolve(text);
      };

      const pushOutput = (delta) => {
        if (!delta) return;
        if (requestId !== null && requestId !== this.activeRequestId) {
          ws.close();
          return;
        }
        output += delta;
        hasStreamed = true;
        this.on_message({ message: output, from: "bot", stream: true });
      };

      ws.addEventListener("open", () => {
        opened = true;
        if (requestId !== null && requestId !== this.activeRequestId) {
          ws.close();
          return;
        }
        this.on_message({ message: "", from: "bot", stream: true });
        ws.send(JSON.stringify(enrichedPayload));
      });

      ws.addEventListener("message", (event) => {
        if (requestId !== null && requestId !== this.activeRequestId) {
          ws.close();
          return;
        }
        let parsed = null;
        try {
          parsed = JSON.parse(String(event.data));
        } catch {
          parsed = null;
        }

        if (parsed && typeof parsed === "object") {
          if (typeof parsed.delta === "string") {
            pushOutput(parsed.delta);
            return;
          }
          if (typeof parsed.output === "string" && parsed.done) {
            const finalText = parsed.output;
            if (
              hasStreamed &&
              (!finalText.trim() || finalText === "No response.")
            ) {
              finalize(output);
            } else {
              finalize(finalText);
            }
            ws.close();
            return;
          }
          if (typeof parsed.error === "string") {
            finalize(parsed.error);
            ws.close();
            return;
          }
        }

        if (typeof event.data === "string") {
          pushOutput(event.data);
        }
      });

      ws.addEventListener("error", () => {
        if (this.activeSocket === ws) {
          this.activeSocket = null;
        }
        if (!resolved && !hasStreamed) {
          reject(new Error("WebSocket error"));
        }
      });

      ws.addEventListener("close", () => {
        if (this.activeSocket === ws) {
          this.activeSocket = null;
        }
        if (resolved) return;
        if (requestId !== null && requestId !== this.activeRequestId) return;
        if (!hasStreamed && !opened) {
          reject(new Error("WebSocket closed before open"));
          return;
        }
        if (!hasStreamed && opened) {
          reject(new Error("WebSocket closed before response"));
          return;
        }
        finalize();
      });
    });
  }

  async stream_agent_response_realtime(wsUrl, payload, requestId = null) {
    return new Promise((resolve, reject) => {
      let output = "";
      let hasStreamed = false;
      let resolved = false;
      let opened = false;
      let receivedAudio = false;
      let userTranscript = "";
      let userTranscriptShown = false;
      let lastTranscriptDelta = "";
      let doneReceived = false;
      let closeTimer = null;
      let userTranscriptStored = false;
      let assistantStored = false;
      let lastServerText = "";
      let audioDoneTimer = null;
      let responseTimeout = null;
      let closeSpeakGuardTimer = null;
      let audioDoneReceived = false;

      const ws = new WebSocket(wsUrl);

      const finalize = async (finalText) => {
        if (resolved) return;
        resolved = true;
        const resolvedText = (finalText || lastServerText || output).trim();
        if (!resolvedText && !receivedAudio) {
          resolve("");
          return;
        }
        const text = resolvedText;
        if (text) {
          this.on_message({ message: text, from: "bot" });
        }
        if (!assistantStored && text && !this.is_error_message(text)) {
          assistantStored = true;
          this.conversation.push({ role: "assistant", content: text });
        }
        if (
          !this.quickMode &&
          text &&
          (!receivedAudio || !this.realtimePlaybackStartedAt) &&
          !this.is_error_message(text)
        ) {
          await this.play_backend_tts(text);
        }
        resolve(text);
      };

      const pushOutput = (delta) => {
        if (!delta) return;
        if (requestId !== null && requestId !== this.activeRequestId) {
          ws.close();
          return;
        }
        output += delta;
        hasStreamed = true;
        lastServerText = output;
        this.on_message({ message: output, from: "bot", stream: true });
      };

      ws.addEventListener("open", () => {
        opened = true;
        if (requestId !== null && requestId !== this.activeRequestId) {
          ws.close();
          return;
        }
        if (responseTimeout) {
          clearTimeout(responseTimeout);
        }
        responseTimeout = setTimeout(async () => {
          if (resolved) return;
          try {
            ws.close();
          } catch {}
          this.stop_realtime_audio(false);
          await finalize(lastServerText || output);
        }, 45000);
        this.on_message({ message: "", from: "bot", stream: true });
        ws.send(JSON.stringify(payload));
      });

      ws.addEventListener("message", (event) => {
        if (requestId !== null && requestId !== this.activeRequestId) {
          ws.close();
          return;
        }
        let parsed = null;
        try {
          parsed = JSON.parse(String(event.data));
        } catch {
          parsed = null;
        }
        if (parsed && typeof parsed === "object") {
          if (
            parsed.type === "input_transcript_delta" &&
            typeof parsed.delta === "string"
          ) {
            const delta = parsed.delta;
            if (!delta) return;
            if (delta === lastTranscriptDelta && userTranscript.endsWith(delta))
              return;
            if (userTranscript.endsWith(delta)) return;
            lastTranscriptDelta = delta;
            userTranscript += delta;
            if (!userTranscriptShown) {
              userTranscriptShown = true;
              this.on_message({ message: "", from: "user", stream: true });
            }
            this.on_message({
              message: userTranscript,
              from: "user",
              stream: true,
            });
            return;
          }
          if (parsed.type === "input_transcript_done") {
            const finalUserTranscript = userTranscript.trim();
            if (finalUserTranscript) {
              this.on_message({ message: finalUserTranscript, from: "user" });
              if (!userTranscriptStored) {
                userTranscriptStored = true;
                this.conversation.push({
                  role: "user",
                  content: finalUserTranscript,
                });
              }
            }
            return;
          }
          if (
            parsed.type === "text_delta" &&
            typeof parsed.delta === "string"
          ) {
            if (
              parsed.turn_id &&
              this.activeTurnId &&
              parsed.turn_id !== this.activeTurnId
            ) {
              return;
            }
            if (parsed.turn_id && !this.activeTurnId) {
              this.activeTurnId = String(parsed.turn_id);
            }
            pushOutput(parsed.delta);
            return;
          }
          if (
            parsed.type === "audio_delta" &&
            typeof parsed.data === "string"
          ) {
            if (
              parsed.turn_id &&
              this.activeTurnId &&
              parsed.turn_id !== this.activeTurnId
            ) {
              return;
            }
            if (parsed.turn_id && !this.activeTurnId) {
              this.activeTurnId = String(parsed.turn_id);
            }
            receivedAudio = true;
            this.stop_speech_synthesis_only();
            void this.enqueue_realtime_audio(
              parsed.data,
              Number(parsed.sample_rate || this.realtimeSampleRate || 24000),
            );
            return;
          }
          if (parsed.type === "audio_done") {
            if (
              parsed.turn_id &&
              this.activeTurnId &&
              parsed.turn_id !== this.activeTurnId
            ) {
              return;
            }
            audioDoneReceived = true;
            this.mark_realtime_audio_done();
            if (doneReceived) {
              ws.close();
            }
            return;
          }
          if (parsed.type === "done" && typeof parsed.output === "string") {
            if (parsed.turn_id && !this.activeTurnId) {
              this.activeTurnId = String(parsed.turn_id);
            }
            doneReceived = true;
            const serverText = String(parsed.output || "").trim();
            if (serverText) {
              output = serverText;
              lastServerText = serverText;
            }
            const finalText = serverText || lastServerText || output;
            finalize(finalText);
            if (receivedAudio) {
              const closeWhenAudioIdle = () => {
                if (audioDoneReceived && this.realtimeSources.length === 0) {
                  ws.close();
                  return;
                }
                closeTimer = setTimeout(closeWhenAudioIdle, 60);
              };
              if (closeTimer) {
                clearTimeout(closeTimer);
              }
              closeTimer = setTimeout(closeWhenAudioIdle, 60);
              return;
            }
            const speakFallback = async () => {
              if (receivedAudio) return;
              await this.fallback_regular_realtime_tts(finalText, {
                rearmOnFinish: true,
              });
              this.mark_realtime_audio_done();
              ws.close();
            };
            if (closeTimer) clearTimeout(closeTimer);
            closeTimer = setTimeout(() => {
              void speakFallback();
            }, 350);
            return;
          }
          if (parsed.type === "error" && typeof parsed.error === "string") {
            const code = typeof parsed.code === "string" ? parsed.code : "";
            const errText = parsed.error.toLowerCase();
            if (
              code === "input_audio_too_short" ||
              errText.includes("input_audio_buffer_commit_empty")
            ) {
              if (responseTimeout) {
                clearTimeout(responseTimeout);
                responseTimeout = null;
              }
              this.stop_realtime_audio(true);
              this.voiceRequestInFlight = false;
              if (!resolved) {
                finalize("");
              }
              this.maybe_auto_listen();
              return;
            }
            finalize(parsed.error);
            this.mark_realtime_audio_done();
            ws.close();
            return;
          }
        }
        if (typeof event.data === "string") {
          pushOutput(event.data);
        }
      });

      ws.addEventListener("error", () => {
        if (this.activeSocket === ws) {
          this.activeSocket = null;
        }
        if (!resolved && !hasStreamed) {
          reject(new Error("WebSocket error"));
        }
      });

      ws.addEventListener("close", () => {
        if (this.activeSocket === ws) {
          this.activeSocket = null;
        }
        if (closeTimer) {
          clearTimeout(closeTimer);
          closeTimer = null;
        }
        if (audioDoneTimer) {
          clearTimeout(audioDoneTimer);
          audioDoneTimer = null;
        }
        if (responseTimeout) {
          clearTimeout(responseTimeout);
          responseTimeout = null;
        }
        if (closeSpeakGuardTimer) {
          clearTimeout(closeSpeakGuardTimer);
          closeSpeakGuardTimer = null;
        }
        if (receivedAudio) {
          this.mark_realtime_audio_done();
          const forceStopIfStuck = () => {
            if (!this.is_speaking) return;
            if (this.realtimeSources.length > 0) {
              closeSpeakGuardTimer = setTimeout(forceStopIfStuck, 120);
              return;
            }
            this.stop_realtime_audio(false);
          };
          closeSpeakGuardTimer = setTimeout(forceStopIfStuck, 120);
        } else {
          this.stop_realtime_audio(false);
        }
        if (resolved) return;
        if (!hasStreamed && !opened) {
          reject(new Error("WebSocket closed before open"));
          return;
        }
        if (!hasStreamed && opened) {
          reject(new Error("WebSocket closed before response"));
          return;
        }
        finalize(output);
      });
    });
  }

  async send_text_message(text, options = {}) {
    const trimmed = text?.trim();
    if (!trimmed) return;
    const now = Date.now();
    if (
      trimmed === this.lastTextSendValue &&
      now - this.lastTextSendAt < 1200
    ) {
      return;
    }

    this.lastTextSendValue = trimmed;
    this.lastTextSendAt = now;
    this.unlock_output_audio();
    this.voiceRequestInFlight = false;

    this.activeRequestId += 1;
    const requestId = this.activeRequestId;
    if (!this.autoListen) {
      this.stop_active_audio(false);
    }
    this.activeTurnId = null;

    if (this.use_direct_realtime_webrtc()) {
      void this.persist_chat_message("user", trimmed);
    }

    if (!this.assistantId) {
      this.on_message({ message: "Assistant is not configured.", from: "bot" });
      this.maybe_auto_listen();
      return;
    }

    if (!this.authToken) {
      this.on_message({ message: "Auth token is missing.", from: "bot" });
      this.maybe_auto_listen();
      return;
    }

    const messages = this.get_recent_messages(this.conversation, 10);
    this.conversation.push({ role: "user", content: trimmed });
    this.on_message({ message: trimmed, from: "user" });
    const openaiMessages = messages.map((msg) => ({
      role: msg.from === "user" ? "user" : "assistant",
      content: msg.message,
    }));

    try {
      const payload = this.get_runtime_identity_payload({
        input: trimmed,
        messages: openaiMessages,
        client_session_id: this.clientSessionId || undefined,
      });

      const realtimeUrl = this.get_run_realtime_ws_url();

      if (!realtimeUrl) {
        throw new Error("Realtime endpoint unavailable.");
      }

      const output = await this.stream_agent_response_realtime(
        realtimeUrl,
        payload,
        requestId,
      );

      if (output) {
        if (requestId !== this.activeRequestId) return;
        if (!this.is_error_message(output)) {
          const normalizedOutput = String(output || "").trim();
          const lastConversationItem =
            this.conversation[this.conversation.length - 1];
          const alreadyTracked =
            String(lastConversationItem?.role || "") === "assistant" &&
            String(lastConversationItem?.content || "").trim() ===
              normalizedOutput;
          if (!alreadyTracked) {
            this.conversation.push({ role: "bot", content: output });
          }
        }
      }
    } catch (error) {
      if (!this.quickMode)
        this.log_regular_voice("send-text-error", {
          message: String(error?.message || error || ""),
        });
      this.on_message({
        message: "Network error. Check server logs.",
        from: "bot",
      });
    } finally {
      if (this.autoListen && !this.is_recording && !this.is_speaking) {
        this._schedule_auto_listen_timer(50);
      }
      this.release_stale_voice_request_lock("send_text_finally");
      if (!this.quickMode) this.log_regular_voice("send-text-finally");
    }
  }
}

const vcs = new VoiceChatService();
await vcs.setupMic();
window.vcs = vcs;
export default vcs;
