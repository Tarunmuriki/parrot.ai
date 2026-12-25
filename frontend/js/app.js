
/* =========================================
   PARROT.AI â€” FRONTEND APPLICATION
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // -------------------------------------
    // ELEMENT REFERENCES
    // -------------------------------------

    const sidebar = document.getElementById("sidebar");
    const mobileMenu = document.getElementById("mobileMenu");

    const navItems = document.querySelectorAll(".nav-item");
    const pages = document.querySelectorAll(".page");

    const breadcrumbPage = document.getElementById("breadcrumbPage");

    const audioInput = document.getElementById("audioInput");
    const uploadZone = document.getElementById("uploadZone");
    const chooseFileButton = document.getElementById("chooseFileButton");

    const selectedFile = document.getElementById("selectedFile");
    const fileName = document.getElementById("fileName");
    const fileSize = document.getElementById("fileSize");
    const removeFileButton = document.getElementById("removeFile");
    const uploadSelectedFileButton = document.getElementById("uploadSelectedFileButton");
    const fileUploadStatus = document.getElementById("fileUploadStatus");

    // -------------------------------------
    // COMPUTER MICROPHONE RECORDER
    // -------------------------------------

    const recordingNameInput = document.getElementById("recordingName");
    const recordingTimer = document.getElementById("recordingTimer");
    const recordingStatus = document.getElementById("recordingStatus");

    const startRecordingButton = document.getElementById("startRecordingButton");
    const pauseRecordingButton = document.getElementById("pauseRecordingButton");
    const resumeRecordingButton = document.getElementById("resumeRecordingButton");
    const stopRecordingButton = document.getElementById("stopRecordingButton");

    const recordingSaveArea = document.getElementById("recordingSaveArea");
    const recordingPreviewInfo = document.getElementById("recordingPreviewInfo");
    const saveRecordingButton = document.getElementById("saveRecordingButton");
    const discardRecordingButton = document.getElementById("discardRecordingButton");

    const dashboardEmpty = document.getElementById("dashboardEmpty");
    const recentMeetings = document.getElementById("recentMeetings");
    const allMeetings = document.getElementById("allMeetings");

    const meetingCount = document.getElementById("meetingCount");
    const totalMeetings = document.getElementById("totalMeetings");
    const totalAudioMinutes = document.getElementById("totalAudioMinutes");
    const totalTranscriptions = document.getElementById("totalTranscriptions");
    const totalLanguages = document.getElementById("totalLanguages");
    const meetingSearch = document.getElementById("meetingSearch");

    // -------------------------------------
    // AI ASSISTANT ELEMENTS
    // -------------------------------------

    const API_BASE_URL =
        `https://${window.location.hostname}:8000`;

    // -------------------------------------
    // DASHBOARD ANALYTICS
    // -------------------------------------

    const dailyActivityChart = document.getElementById("dailyActivityChart");
    const usageTimeChart = document.getElementById("usageTimeChart");
    const languageDistribution = document.getElementById("languageDistribution");
    const analyticsRecentRecordings = document.getElementById("analyticsRecentRecordings");

    function renderAnalyticsBars(container, items, labelKey) {
        if (!container) return;

        container.replaceChildren();

        if (!items || items.length === 0) {
            const empty = document.createElement("div");
            empty.className = "analytics-empty";
            empty.textContent = "No analytics data available yet.";
            container.appendChild(empty);
            return;
        }

        const maxCount = Math.max(1, ...items.map(item => Number(item.count) || 0));

        items.forEach(item => {
            const count = Number(item.count) || 0;

            let label = String(item[labelKey] || "");

            if (labelKey === "date" && /^\d{4}-\d{2}-\d{2}$/.test(label)) {
                const parts = label.split("-");
                label = new Date(
                    Number(parts[0]),
                    Number(parts[1]) - 1,
                    Number(parts[2])
                ).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short"
                });
            }

            if (labelKey === "language") {
                const languageNames = {
                    en: "English",
                    te: "Telugu",
                    hi: "Hindi",
                    ta: "Tamil",
                    kn: "Kannada",
                    ml: "Malayalam",
                    fr: "French",
                    de: "German",
                    es: "Spanish"
                };

                label = languageNames[label.toLowerCase()] || label.toUpperCase();
            }

            const row = document.createElement("div");
            row.className = "analytics-bar-row";

            const meta = document.createElement("div");
            meta.className = "analytics-bar-meta";

            const labelElement = document.createElement("span");
            labelElement.textContent = label;

            const countElement = document.createElement("span");
            countElement.textContent = String(count);

            meta.appendChild(labelElement);
            meta.appendChild(countElement);

            const track = document.createElement("div");
            track.className = "analytics-bar-track";

            const fill = document.createElement("div");
            fill.className = "analytics-bar-fill";
            fill.style.width = `${Math.max(0, Math.min(100, count / maxCount * 100))}%`;

            track.appendChild(fill);
            row.appendChild(meta);
            row.appendChild(track);
            container.appendChild(row);
        });
    }

    function renderAnalyticsRecentRecordings(recordings) {
        if (!analyticsRecentRecordings) return;

        analyticsRecentRecordings.replaceChildren();

        if (!recordings || recordings.length === 0) {
            const empty = document.createElement("div");
            empty.className = "analytics-empty";
            empty.textContent = "No recordings saved yet.";
            analyticsRecentRecordings.appendChild(empty);
            return;
        }

        recordings.slice(0, 5).forEach(recording => {
            const item = document.createElement("div");
            item.className = "analytics-recording-item";

            const main = document.createElement("div");
            main.className = "analytics-recording-main";

            const name = document.createElement("div");
            name.className = "analytics-recording-name";
            name.textContent = recording.display_name || recording.filename || "Untitled recording";

            const meta = document.createElement("div");
            meta.className = "analytics-recording-meta";

            const details = [];

            if (recording.created_at) {
                const date = new Date(recording.created_at);

                if (!Number.isNaN(date.getTime())) {
                    details.push(date.toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit"
                    }));
                }
            }

            const seconds = Number(recording.duration_seconds);

            if (Number.isFinite(seconds) && seconds > 0) {
                const minutes = Math.floor(seconds / 60);
                const remainingSeconds = Math.floor(seconds % 60);
                details.push(`${minutes}:${String(remainingSeconds).padStart(2, "0")}`);
            }

            if (recording.language) {
                details.push(String(recording.language).toUpperCase());
            }

            meta.textContent = details.join(" · ");

            const status = document.createElement("div");
            status.className = "analytics-recording-status";
            status.textContent = recording.transcribed ? "Transcribed" : "Not transcribed";

            main.appendChild(name);
            main.appendChild(meta);
            item.appendChild(main);
            item.appendChild(status);

            analyticsRecentRecordings.appendChild(item);
        });
    }

    async function loadDashboardAnalytics() {
        try {
            const response = await fetch(`${API_BASE_URL}/api/analytics/dashboard`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Unable to load dashboard analytics.");
            }

            if (totalMeetings) {
                totalMeetings.textContent = Number(data.total_recordings || 0);
            }

            if (totalAudioMinutes) {
                const minutes = Number(data.total_duration_minutes || 0);
                totalAudioMinutes.innerHTML = `${minutes.toFixed(1)} <small>min</small>`;
            }

            if (totalTranscriptions) {
                totalTranscriptions.textContent = Number(data.transcribed_recordings || 0);
            }

            if (totalLanguages) {
                totalLanguages.textContent = Number(data.distinct_languages || 0);
            }

            renderAnalyticsBars(
                dailyActivityChart,
                data.daily_activity || [],
                "date"
            );

            renderAnalyticsBars(
                usageTimeChart,
                data.usage_by_time || [],
                "period"
            );

            renderAnalyticsBars(
                languageDistribution,
                data.language_distribution || [],
                "language"
            );

            renderAnalyticsRecentRecordings(data.recent_recordings || []);

        } catch (error) {
            console.error("Dashboard analytics error:", error);
        }
    }
    const aiSourceText = document.getElementById("aiSourceText");
    const summarizeButton = document.getElementById("summarizeButton");
    const structuredButton = document.getElementById("structuredButton");

    const aiStatus = document.getElementById("aiStatus");
    const aiResults = document.getElementById("aiResults");
    const aiLoader = document.getElementById("aiLoader");

    const aiResultActions = document.getElementById("aiResultActions");
    const copyResultButton = document.getElementById("copyResultButton");
    const downloadResultButton = document.getElementById("downloadResultButton");
    const clearTextButton = document.getElementById("clearTextButton");

    const resultTitle = document.getElementById("resultTitle");
    const resultSummary = document.getElementById("resultSummary");

    const resultKeyPoints = document.getElementById("resultKeyPoints");
    const resultImportantInfo = document.getElementById("resultImportantInfo");
    const resultActionItems = document.getElementById("resultActionItems");

    const aiModelInfo = document.getElementById("aiModelInfo");

    // -------------------------------------
    // APPLICATION STATE
    // -------------------------------------

    let selectedAudio = null;
    let meetings = [];

    // Microphone recorder state
    let mediaRecorder = null;
    let mediaStream = null;
    let recordingChunks = [];
    let pendingRecordingBlob = null;
    let recordingTimerInterval = null;
    let recordingStartedAt = 0;
    let elapsedBeforePause = 0;

    const MAX_FILE_SIZE = 100 * 1024 * 1024;

    const allowedExtensions = [
        "mp3",
        "wav",
        "m4a",
        "ogg",
        "webm",
        "mp4"
    ];

    // -------------------------------------
    // PAGE NAVIGATION
    // -------------------------------------

    function showPage(pageName) {

        pages.forEach(page => {
            page.classList.remove("active-page");
        });

        navItems.forEach(item => {
            item.classList.remove("active");
        });

        const selectedPage = document.getElementById(
            `${pageName}Page`
        );

        if (!selectedPage) return;

        selectedPage.classList.add("active-page");

        const activeNav = document.querySelector(
            `.nav-item[data-page="${pageName}"]`
        );

        if (activeNav) {
            activeNav.classList.add("active");
        }

        const pageNames = {
            dashboard: "Dashboard",
            meetings: "Meetings",

            assistant: "AI Assistant"
        };

        if (breadcrumbPage) {
            breadcrumbPage.textContent =
                pageNames[pageName] || "Dashboard";
        }

        if (sidebar) {
            sidebar.classList.remove("sidebar-open");
        }

        if (mobileMenu) {
            mobileMenu.setAttribute("aria-expanded", "false");
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    navItems.forEach(item => {

        item.addEventListener("click", () => {
            showPage(item.dataset.page);
        });

    });

    document.querySelectorAll("[data-navigate]").forEach(button => {

        button.addEventListener("click", () => {
            showPage(button.dataset.navigate);
        });

    });

    // -------------------------------------
    // MOBILE SIDEBAR
    // -------------------------------------

    function closeMobileMenu() {

        if (sidebar) {
            sidebar.classList.remove("sidebar-open");
        }

        if (mobileMenu) {
            mobileMenu.setAttribute("aria-expanded", "false");
        }
    }

    if (mobileMenu && sidebar) {

        mobileMenu.setAttribute("aria-expanded", "false");

        mobileMenu.addEventListener("click", event => {

            event.stopPropagation();

            const isOpen = sidebar.classList.toggle("sidebar-open");

            mobileMenu.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

        });

        document.addEventListener("click", event => {

            if (
                window.innerWidth <= 700 &&
                sidebar.classList.contains("sidebar-open") &&
                !sidebar.contains(event.target) &&
                !mobileMenu.contains(event.target)
            ) {
                closeMobileMenu();
            }

        });

        window.addEventListener("resize", () => {

            if (window.innerWidth > 700) {
                closeMobileMenu();
            }

        });
    }

    // -------------------------------------
    // FILE SIZE FORMATTER
    // -------------------------------------

    // =====================================
    // COMPUTER MICROPHONE RECORDING LOGIC
    // =====================================

    function updateRecordingTimer() {
        if (!recordingTimer) return;

        const elapsed = elapsedBeforePause +
            (mediaRecorder && mediaRecorder.state === "recording"
                ? Date.now() - recordingStartedAt
                : 0);

        const totalSeconds = Math.floor(elapsed / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        recordingTimer.textContent =
            `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    function startRecordingTimer() {
        clearInterval(recordingTimerInterval);
        updateRecordingTimer();
        recordingTimerInterval = setInterval(updateRecordingTimer, 500);
    }

    function stopRecordingTimer() {
        clearInterval(recordingTimerInterval);
        recordingTimerInterval = null;
        updateRecordingTimer();
    }

    function releaseMicrophone() {
        if (mediaStream) {
            mediaStream.getTracks().forEach(track => track.stop());
            mediaStream = null;
        }
    }

    function resetRecorderButtons() {
        if (startRecordingButton) startRecordingButton.disabled = false;
        if (pauseRecordingButton) pauseRecordingButton.disabled = true;
        if (resumeRecordingButton) resumeRecordingButton.disabled = true;
        if (stopRecordingButton) stopRecordingButton.disabled = true;
    }

    if (startRecordingButton) {
        startRecordingButton.addEventListener("click", async () => {
            try {
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    throw new Error("Microphone access requires HTTPS or localhost.");
                }

                const name = recordingNameInput
                    ? recordingNameInput.value.trim()
                    : "";

                if (!name || name.length > 255) {
                    throw new Error("Enter a recording name between 1 and 255 characters.");
                }

                if (typeof MediaRecorder === "undefined") {
                    throw new Error("This browser does not support audio recording.");
                }

                startRecordingButton.disabled = true;

                if (recordingStatus) {
                    recordingStatus.textContent = "Requesting microphone permission...";
                }

                mediaStream = await navigator.mediaDevices.getUserMedia({
                    audio: true
                });

                const preferredTypes = [
                    "audio/webm;codecs=opus",
                    "audio/webm",
                    "audio/mp4"
                ];

                const selectedType = preferredTypes.find(type =>
                    MediaRecorder.isTypeSupported(type)
                );

                mediaRecorder = selectedType
                    ? new MediaRecorder(mediaStream, { mimeType: selectedType })
                    : new MediaRecorder(mediaStream);

                recordingChunks = [];
                pendingRecordingBlob = null;
                elapsedBeforePause = 0;

                mediaRecorder.addEventListener("dataavailable", event => {
                    if (event.data && event.data.size > 0) {
                        recordingChunks.push(event.data);
                    }
                });

                mediaRecorder.addEventListener("stop", () => {
                    stopRecordingTimer();
                    releaseMicrophone();

                    const mimeType = mediaRecorder.mimeType || "audio/webm";

                    pendingRecordingBlob = new Blob(recordingChunks, {
                        type: mimeType
                    });

                    if (!pendingRecordingBlob.size) {
                        if (recordingStatus) {
                            recordingStatus.textContent = "No audio was captured. Please try again.";
                        }

                        if (recordingSaveArea) recordingSaveArea.hidden = true;
                        resetRecorderButtons();
                        return;
                    }

                    const duration = recordingTimer
                        ? recordingTimer.textContent
                        : "Unknown";

                    const extension = mimeType.includes("mp4")
                        ? "mp4"
                        : mimeType.includes("ogg")
                            ? "ogg"
                            : mimeType.includes("wav")
                                ? "wav"
                                : "webm";

                    pendingRecordingBlob.recordingFilename =
                        `laptop-recording.${extension}`;

                    if (recordingPreviewInfo) {
                        recordingPreviewInfo.textContent =
                            `Recording ready Â· ${duration} Â· ${formatFileSize(pendingRecordingBlob.size)}`;
                    }

                    if (recordingSaveArea) recordingSaveArea.hidden = false;

                    if (recordingStatus) {
                        recordingStatus.textContent = "Recording stopped. Ready to save.";
                    }

                    resetRecorderButtons();
                });

                mediaRecorder.addEventListener("error", event => {
                    console.error("MediaRecorder error:", event.error);
                    stopRecordingTimer();
                    releaseMicrophone();
                    resetRecorderButtons();

                    if (recordingStatus) {
                        recordingStatus.textContent = "Recording failed. Please try again.";
                    }
                });

                mediaRecorder.start(1000);
                recordingStartedAt = Date.now();
                startRecordingTimer();

                if (recordingStatus) {
                    recordingStatus.textContent = "Recording from your computer microphone...";
                }

                if (recordingSaveArea) recordingSaveArea.hidden = true;

                if (pauseRecordingButton) pauseRecordingButton.disabled = false;
                if (resumeRecordingButton) resumeRecordingButton.disabled = true;
                if (stopRecordingButton) stopRecordingButton.disabled = false;

            } catch (error) {
                console.error("Microphone recording error:", error);
                releaseMicrophone();
                resetRecorderButtons();

                if (recordingStatus) {
                    recordingStatus.textContent = error.message;
                }

                alert(error.message);
            }
        });
    }

    if (pauseRecordingButton) {
        pauseRecordingButton.addEventListener("click", () => {
            if (!mediaRecorder || mediaRecorder.state !== "recording") return;

            elapsedBeforePause += Date.now() - recordingStartedAt;
            mediaRecorder.pause();
            stopRecordingTimer();

            pauseRecordingButton.disabled = true;
            if (resumeRecordingButton) resumeRecordingButton.disabled = false;

            if (recordingStatus) {
                recordingStatus.textContent = "Recording paused.";
            }
        });
    }

    if (resumeRecordingButton) {
        resumeRecordingButton.addEventListener("click", () => {
            if (!mediaRecorder || mediaRecorder.state !== "paused") return;

            mediaRecorder.resume();
            recordingStartedAt = Date.now();
            startRecordingTimer();

            resumeRecordingButton.disabled = true;
            if (pauseRecordingButton) pauseRecordingButton.disabled = false;

            if (recordingStatus) {
                recordingStatus.textContent = "Recording resumed.";
            }
        });
    }

    if (stopRecordingButton) {
        stopRecordingButton.addEventListener("click", () => {
            if (!mediaRecorder ||
                (mediaRecorder.state !== "recording" &&
                 mediaRecorder.state !== "paused")) {
                return;
            }

            if (recordingStatus) {
                recordingStatus.textContent = "Finishing recording...";
            }

            stopRecordingButton.disabled = true;
            mediaRecorder.stop();
        });
    }

    if (discardRecordingButton) {
        discardRecordingButton.addEventListener("click", () => {
            pendingRecordingBlob = null;
            recordingChunks = [];
            elapsedBeforePause = 0;

            if (recordingSaveArea) recordingSaveArea.hidden = true;
            if (recordingTimer) recordingTimer.textContent = "00:00";

            if (recordingStatus) {
                recordingStatus.textContent = "Recording discarded. Ready to record.";
            }

            resetRecorderButtons();
        });
    }
    // =====================================
    // SAVE MICROPHONE RECORDING TO BACKEND
    // =====================================

    if (saveRecordingButton) {
        saveRecordingButton.addEventListener("click", async () => {

            if (!pendingRecordingBlob || !pendingRecordingBlob.size) {
                alert("No completed recording is available to save.");
                return;
            }

            const displayName = recordingNameInput
                ? recordingNameInput.value.trim()
                : "";

            if (!displayName || displayName.length > 255) {
                alert("Please enter a valid recording name.");
                return;
            }

            if (pendingRecordingBlob.size > MAX_FILE_SIZE) {
                alert("Recording exceeds the 100 MB limit.");
                return;
            }

            const formData = new FormData();

            formData.append(
                "audio",
                pendingRecordingBlob,
                pendingRecordingBlob.recordingFilename || "laptop-recording.webm"
            );

            formData.append("display_name", displayName);

            saveRecordingButton.disabled = true;

            if (recordingStatus) {
                recordingStatus.textContent = "Saving recording to local storage...";
            }

            try {
                const response = await fetch(
                    `${API_BASE_URL}/api/audio/recordings`,
                    {
                        method: "POST",
                        body: formData
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.detail || "Unable to save recording."
                    );
                }

                pendingRecordingBlob = null;
                recordingChunks = [];
                elapsedBeforePause = 0;

                if (recordingSaveArea) {
                    recordingSaveArea.hidden = true;
                }

                if (recordingTimer) {
                    recordingTimer.textContent = "00:00";
                }

                if (recordingStatus) {
                    recordingStatus.textContent =
                        "Recording saved successfully to Parrot.ai.";
                }

                await loadSavedRecordings();

            } catch (error) {
                console.error("Save recording error:", error);

                if (recordingStatus) {
                    recordingStatus.textContent =
                        `Unable to save recording: ${error.message}`;
                }

                alert(error.message);

            } finally {
                saveRecordingButton.disabled = false;
            }
        });
    }
    function formatFileSize(bytes) {

        if (bytes < 1024) {
            return `${bytes} Bytes`;
        }

        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(2)} KB`;
        }

        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    // -------------------------------------
    // AUDIO FILE VALIDATION
    // -------------------------------------

    function validateAudioFile(file) {

        if (!file) return false;

        const extension = file.name
            .split(".")
            .pop()
            .toLowerCase();

        if (!allowedExtensions.includes(extension)) {

            alert(
                "Unsupported file format.\n\nPlease choose an MP3, WAV, M4A, OGG or WEBM file."
            );

            return false;
        }

        if (file.size === 0) {
            alert("This audio file is empty.");
            return false;
        }

        if (file.size > MAX_FILE_SIZE) {

            alert(
                "File is too large.\n\nPlease choose an audio file smaller than 100 MB."
            );

            return false;
        }

        return true;
    }

    // -------------------------------------
    // DISPLAY SELECTED AUDIO
    // -------------------------------------

    function displaySelectedFile(file) {

        if (!validateAudioFile(file)) return;

        selectedAudio = file;
        if (uploadSelectedFileButton) {
            uploadSelectedFileButton.disabled = false;
        }

        if (fileUploadStatus) {
            fileUploadStatus.textContent = "";
        }

        if (fileName) fileName.textContent = file.name;
        if (fileSize) fileSize.textContent = formatFileSize(file.size);
        if (selectedFile) selectedFile.hidden = false;

        if (uploadZone) {
            uploadZone.classList.remove("drag-over");
        }
    }

    // -------------------------------------
    // CHOOSE AUDIO FILE
    // -------------------------------------

    if (chooseFileButton && audioInput) {

        chooseFileButton.addEventListener("click", () => {
            audioInput.click();
        });

        audioInput.addEventListener("change", event => {

            const file = event.target.files[0];

            if (file) {
                displaySelectedFile(file);
            }

        });
    }

    // -------------------------------------
    // REMOVE SELECTED AUDIO
    // -------------------------------------

    if (removeFileButton) {

        removeFileButton.addEventListener("click", () => {

            selectedAudio = null;
            if (uploadSelectedFileButton) {
                uploadSelectedFileButton.disabled = true;
            }

            if (fileUploadStatus) {
                fileUploadStatus.textContent = "";
            }

            if (audioInput) audioInput.value = "";
            if (selectedFile) selectedFile.hidden = true;

        });
    }

    // -------------------------------------
    // -------------------------------------
    // UPLOAD SELECTED AUDIO TO LOCAL STORAGE
    // -------------------------------------

    if (uploadSelectedFileButton) {

        uploadSelectedFileButton.disabled = true;

        uploadSelectedFileButton.addEventListener("click", async () => {

            if (!selectedAudio) {
                if (fileUploadStatus) {
                    fileUploadStatus.textContent = "Please choose an audio file first.";
                }
                return;
            }

            if (!validateAudioFile(selectedAudio)) return;

            const displayName = recordingNameInput
                ? recordingNameInput.value.trim()
                : "";

            if (!displayName || displayName.length > 255) {
                if (fileUploadStatus) {
                    fileUploadStatus.textContent =
                        "Recording name must contain 1–255 characters.";
                }
                return;
            }

            const formData = new FormData();
            formData.append("audio", selectedAudio, selectedAudio.name);
            formData.append("display_name", displayName);

            uploadSelectedFileButton.disabled = true;

            if (fileUploadStatus) {
                fileUploadStatus.textContent = "Uploading audio to Parrot.ai...";
            }

            try {

                const response = await fetch(
                    `${API_BASE_URL}/api/audio/recordings`,
                    {
                        method: "POST",
                        body: formData
                    }
                );

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        data.detail || "Unable to upload audio."
                    );
                }

                selectedAudio = null;

                if (audioInput) {
                    audioInput.value = "";
                }

                if (fileUploadStatus) {
                    fileUploadStatus.textContent =
                        "Audio uploaded and saved successfully.";
                }

                await loadSavedRecordings();

            } catch (error) {

                console.error("Audio upload error:", error);

                if (fileUploadStatus) {
                    fileUploadStatus.textContent =
                        `Upload failed: ${error.message}`;
                }

                uploadSelectedFileButton.disabled = false;

            }

        });

    }
    // DRAG AND DROP
    // -------------------------------------

    if (uploadZone) {

        uploadZone.addEventListener("dragover", event => {

            event.preventDefault();
            uploadZone.classList.add("drag-over");

        });

        uploadZone.addEventListener("dragleave", event => {

            event.preventDefault();
            uploadZone.classList.remove("drag-over");

        });

        uploadZone.addEventListener("drop", event => {

            event.preventDefault();

            uploadZone.classList.remove("drag-over");

            const file = event.dataTransfer.files[0];

            if (file) {
                displaySelectedFile(file);
            }

        });
    }

    // -------------------------------------
    // MEETING LIST DISPLAY
    // -------------------------------------

    function createMeetingElement(meeting) {

        const item = document.createElement("div");
        item.className = "meeting-item";

        const icon = document.createElement("div");
        icon.className = "meeting-item-icon";
        icon.textContent = "â™«";

        const details = document.createElement("div");
        details.className = "meeting-item-details";

        const title = document.createElement("strong");
        title.textContent = meeting.name;

        const date = document.createElement("span");
        date.textContent = meeting.date;

        const status = document.createElement("span");
        status.className = "meeting-item-status";
        status.textContent = "Selected locally";

        details.appendChild(title);
        details.appendChild(date);

        item.appendChild(icon);
        item.appendChild(details);
        item.appendChild(status);

        return item;
    }

    // -------------------------------------
    // RENDER MEETING LISTS
    // -------------------------------------

    function renderMeetings() {

        if (recentMeetings) recentMeetings.innerHTML = "";
        if (allMeetings) allMeetings.innerHTML = "";

        if (meetingCount) {

            meetingCount.textContent =
                `${meetings.length} saved meeting${meetings.length === 1 ? "" : "s"}`;
        }

        if (dashboardEmpty) {
            dashboardEmpty.hidden = meetings.length > 0;
        }

        const meetingPageEmpty = document.querySelector(
            "#meetingsPage .empty-state"
        );

        if (meetingPageEmpty) {
            meetingPageEmpty.hidden = meetings.length > 0;
        }

        const recent = meetings.slice(-4).reverse();

        recent.forEach(meeting => {

            if (recentMeetings) {
                recentMeetings.appendChild(
                    createMeetingElement(meeting)
                );
            }

        });

        renderAllMeetings();
    }

    // -------------------------------------
    // SEARCH MEETINGS
    // -------------------------------------

    function renderAllMeetings() {

        const searchTerm = meetingSearch
            ? meetingSearch.value.trim().toLowerCase()
            : "";

        const filteredMeetings = meetings
            .filter(meeting =>
                meeting.name.toLowerCase().includes(searchTerm)
            )
            .reverse();

        if (allMeetings) allMeetings.innerHTML = "";

        filteredMeetings.forEach(meeting => {

            if (allMeetings) {
                allMeetings.appendChild(
                    createMeetingElement(meeting)
                );
            }

        });

        const emptyMessage = document.querySelector(
            "#meetingsPage .empty-state"
        );

        if (emptyMessage) {

            if (meetings.length === 0) {

                emptyMessage.hidden = false;

                const heading = emptyMessage.querySelector("h3");
                const paragraph = emptyMessage.querySelector("p");

                if (heading) heading.textContent = "No meetings yet";

                if (paragraph) {
                    paragraph.textContent =
                        "Your uploaded recordings will appear here.";
                }

            } else if (filteredMeetings.length === 0) {

                emptyMessage.hidden = false;

                const heading = emptyMessage.querySelector("h3");
                const paragraph = emptyMessage.querySelector("p");

                if (heading) {
                    heading.textContent = "No matching meetings";
                }

                if (paragraph) {
                    paragraph.textContent =
                        "Try searching with a different recording name.";
                }

            } else {

                emptyMessage.hidden = true;

            }
        }
    }

    if (meetingSearch) {

        meetingSearch.addEventListener("input", () => {
            renderAllMeetings();
        });
    }

    // =====================================
    // AI API COMMUNICATION
    // =====================================

    async function callAIEndpoint(endpoint) {

        if (!aiSourceText) return;

        const text = aiSourceText.value.trim();

        if (!text) {

            if (aiStatus) {
                aiStatus.textContent = "Please enter some text first.";
            }

            aiSourceText.focus();
            return;
        }

        const buttons = [
            summarizeButton,
            structuredButton
        ];

        buttons.forEach(button => {
            if (button) button.disabled = true;
        });

        if (aiLoader) {
            aiLoader.hidden = false;
        }

        if (aiStatus) {
            aiStatus.textContent =
                "Parrot.ai is thinking... Your data is being processed locally.";
        }

        if (aiResults) aiResults.hidden = true;
        if (aiResultActions) aiResultActions.hidden = true;

        try {

            const response = await fetch(
                `${API_BASE_URL}/api/ai/${endpoint}`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        text: text
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.detail ||
                    `Request failed with status ${response.status}`
                );
            }

            displayAIResults(data, endpoint);

            if (aiStatus) {
                aiStatus.textContent =
                    "AI processing completed successfully.";
            }

        } catch (error) {

            console.error("Parrot.ai AI API error:", error);

            if (aiStatus) {
                aiStatus.textContent =
                    `Unable to process your request: ${error.message}`;
            }

        } finally {

            buttons.forEach(button => {
                if (button) button.disabled = false;
            });

            if (aiLoader) {
                aiLoader.hidden = true;
            }
        }

    }

    // =====================================
    // DISPLAY AI RESULTS
    // =====================================

    function displayAIResults(data, endpoint) {

        if (aiResults) aiResults.hidden = false;
        if (aiResultActions) aiResultActions.hidden = false;

        const isStructured = endpoint === "structured-document";

        if (resultTitle) {
            resultTitle.textContent =
                data.title ||
                (isStructured ? "AI Documentation" : "AI Summary");
        }

        if (resultSummary) {
            resultSummary.textContent = data.summary || "";
        }

        if (resultKeyPoints) resultKeyPoints.innerHTML = "";
        if (resultImportantInfo) resultImportantInfo.innerHTML = "";
        if (resultActionItems) resultActionItems.innerHTML = "";

        const keyPoints = Array.isArray(data.key_points)
            ? data.key_points
            : [];

        const importantInformation =
            Array.isArray(data.important_information)
                ? data.important_information
                : [];

        const actionItems = Array.isArray(data.action_items)
            ? data.action_items
            : [];

        const keyPointsSection =
            resultKeyPoints?.closest(".ai-result-section");

        const importantSection =
            resultImportantInfo?.closest(".ai-result-section");

        const actionSection =
            resultActionItems?.closest(".ai-result-section");

        if (keyPointsSection) {
            keyPointsSection.hidden =
                !isStructured || keyPoints.length === 0;
        }

        if (importantSection) {
            importantSection.hidden =
                !isStructured || importantInformation.length === 0;
        }

        if (actionSection) {
            actionSection.hidden =
                !isStructured || actionItems.length === 0;
        }

        if (isStructured) {

            keyPoints.forEach(point => {

                const li = document.createElement("li");
                li.textContent = point;

                resultKeyPoints.appendChild(li);

            });

            importantInformation.forEach(info => {

                const li = document.createElement("li");
                li.textContent = info;

                resultImportantInfo.appendChild(li);

            });

            actionItems.forEach(action => {

                const item = document.createElement("div");
                item.className = "ai-action-item";

                const task = document.createElement("strong");
                task.textContent =
                    action.task || "Task not specified";

                const assigned = document.createElement("p");
                assigned.textContent =
                    `Assigned to: ${action.assigned_to || "Not specified"}`;

                const deadline = document.createElement("p");
                deadline.textContent =
                    `Deadline: ${action.deadline || "Not specified"}`;

                item.appendChild(task);
                item.appendChild(assigned);
                item.appendChild(deadline);

                resultActionItems.appendChild(item);

            });
        }
    }

    // =====================================
    // AI BUTTON EVENTS
    // =====================================

    if (summarizeButton) {

        summarizeButton.addEventListener("click", () => {
            callAIEndpoint("summarize");
        });
    }

    if (structuredButton) {

        structuredButton.addEventListener("click", () => {
            callAIEndpoint("structured-document");
        });
    }

    // -------------------------------------
    // COPY AI RESULT
    // -------------------------------------

    if (copyResultButton) {

        copyResultButton.addEventListener("click", async () => {

            const resultText = aiResults?.innerText.trim();

            if (!resultText) {
                if (aiStatus) {
                    aiStatus.textContent = "There is no result to copy.";
                }
                return;
            }

            try {

                await navigator.clipboard.writeText(resultText);

                if (aiStatus) {
                    aiStatus.textContent =
                        "AI result copied successfully!";
                }

            } catch (error) {

                if (aiStatus) {
                    aiStatus.textContent =
                        "Unable to copy. Please check clipboard permissions.";
                }

                console.error("Clipboard error:", error);
            }
        });
    }

    // -------------------------------------
    // DOWNLOAD AI RESULT AS PDF
if (downloadResultButton) {
    downloadResultButton.addEventListener("click", () => {
        const jsPDF = window.jspdf?.jsPDF;

        if (!jsPDF) {
            if (aiStatus) aiStatus.textContent = "PDF library is not loaded. Please refresh the page.";
            return;
        }

        const documentTitle = resultTitle?.textContent.trim() || "Parrot.ai Documentation";
        const summaryText = resultSummary?.textContent.trim() || "";

        const keyPoints = resultKeyPoints
            ? Array.from(resultKeyPoints.children)
                .map(item => item.textContent.trim())
                .filter(Boolean)
            : [];

        const importantInformation = resultImportantInfo
            ? Array.from(resultImportantInfo.children)
                .map(item => item.textContent.trim())
                .filter(Boolean)
            : [];

        if (!summaryText && !keyPoints.length && !importantInformation.length) {
            if (aiStatus) aiStatus.textContent = "There is no documentation to export.";
            return;
        }

        const safeFileName = documentTitle
            .replace(/[<>:"/\\|?*]/g, "")
            .replace(/\s+/g, "_")
            .substring(0, 100) || "Parrot_Documentation";

        downloadResultButton.disabled = true;

        if (aiStatus) aiStatus.textContent = "Generating your PDF...";

        try {
            const doc = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4"
            });

            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 20;
            const contentWidth = pageWidth - margin * 2;
            let y = 25;

            const checkPageSpace = (height) => {
                if (y + height > pageHeight - margin) {
                    doc.addPage();
                    y = 25;
                }
            };

            const addParagraph = (text, fontSize = 11) => {
                if (!text) return;

                doc.setFont("helvetica", "normal");
                doc.setFontSize(fontSize);

                const lines = doc.splitTextToSize(text, contentWidth);
                const lineHeight = fontSize * 0.48;

                checkPageSpace(lines.length * lineHeight + 4);

                doc.text(lines, margin, y);
                y += lines.length * lineHeight + 7;
            };

            const addSectionHeading = (heading) => {
                checkPageSpace(18);

                y += 4;
                doc.setFont("helvetica", "bold");
                doc.setFontSize(15);
                doc.setTextColor(24, 43, 58);
                doc.text(heading, margin, y);

                y += 9;
            };

            const addBulletList = (items) => {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(11);
                doc.setTextColor(38, 52, 66);

                items.forEach(item => {
                    const lines = doc.splitTextToSize(item, contentWidth - 7);
                    const lineHeight = 5.5;
                    const requiredHeight = lines.length * lineHeight + 4;

                    checkPageSpace(requiredHeight);

                    doc.text("\u2022", margin + 1, y);
                    doc.text(lines, margin + 7, y);

                    y += requiredHeight;
                });
            };

            // Document title
            doc.setFont("helvetica", "bold");
            doc.setFontSize(21);
            doc.setTextColor(24, 43, 58);

            const titleLines = doc.splitTextToSize(documentTitle, contentWidth);
            doc.text(titleLines, margin, y);

            y += titleLines.length * 9 + 5;

            // Teal divider
            doc.setDrawColor(49, 155, 135);
            doc.setLineWidth(1);
            doc.line(margin, y, pageWidth - margin, y);

            y += 12;

            // Summary
            addParagraph(summaryText);

            // Key points
            addSectionHeading("Key points");
            addBulletList(keyPoints);

            // Important information
            addSectionHeading("Important information");
            addBulletList(importantInformation);

            doc.save(`${safeFileName}.pdf`);

            if (aiStatus) aiStatus.textContent = "Your PDF has been downloaded successfully.";

        } catch (error) {
            console.error("PDF generation error:", error);

            if (aiStatus) {
                aiStatus.textContent = "PDF generation failed. Please try again.";
            }
        } finally {
            downloadResultButton.disabled = false;
        }
    });
}

// CLEAR AI TEXT AND RESULTS
    // -------------------------------------

    if (clearTextButton) {

        clearTextButton.addEventListener("click", () => {

            if (aiSourceText) {
                aiSourceText.value = "";
            }

            if (aiResults) aiResults.hidden = true;
            if (aiResultActions) aiResultActions.hidden = true;

            if (aiStatus) {
                aiStatus.textContent =
                    "Your text and previous results have been cleared.";
            }

            if (aiSourceText) aiSourceText.focus();
        });
    }

    // =====================================
    // SAVED AUDIO RECORDINGS
    // =====================================

    const recordingsList = document.getElementById("recordingsList");
    const recordingsCount = document.getElementById("recordingsCount");
    const recordingsStatus = document.getElementById("recordingsStatus");
    const recordingsEmpty = document.getElementById("recordingsEmpty");

    const refreshRecordingsButton = document.getElementById(
        "refreshRecordingsButton"
    );

    let savedRecordings = [];

    function formatRecordingDate(timestamp) {

        const date = new Date(timestamp * 1000);

        if (Number.isNaN(date.getTime())) {
            return "Unknown date";
        }

        return date.toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    // -------------------------------------
    // SEND TRANSCRIPT TO AI ASSISTANT
    // -------------------------------------

    function sendTranscriptToAssistant(text, recordingName, transcriptType) {

        if (!aiSourceText) {
            alert("AI Assistant text area was not found.");
            return;
        }

        if (!text || !text.trim()) {
            alert("No transcript is available to send.");
            return;
        }

        aiSourceText.value = text;

        if (aiStatus) {
            aiStatus.textContent =
                `${transcriptType} loaded from ${recordingName}.`;
        }

        if (aiResults) aiResults.hidden = true;
        if (aiResultActions) aiResultActions.hidden = true;

        showPage("assistant");
        aiSourceText.focus();
    }

    // -------------------------------------
    // CREATE TRANSCRIPT SECTION
    // -------------------------------------

    function createTranscriptSection(titleText, transcriptText) {

        const section = document.createElement("section");
        section.className = "transcript-result-section";

        const heading = document.createElement("h3");
        heading.textContent = titleText;

        const paragraph = document.createElement("p");
        paragraph.className = "transcript-text";
        paragraph.textContent =
            transcriptText || "No speech was detected.";

        section.append(heading, paragraph);

        return section;
    }

    // -------------------------------------
    // RENDER TRANSCRIPTION RESULTS
    // -------------------------------------

    function renderTranscriptionResults(
        transcriptArea,
        data,
        recording
    ) {

        transcriptArea.innerHTML = "";

        // Language information

        const language = document.createElement("p");
        language.className = "transcript-language";

        const confidence = Number(data.language_probability);

        language.textContent =
            `Detected language: ${data.language || "Unknown"} | ` +
            `Confidence: ${
                Number.isFinite(confidence)
                    ? (confidence * 100).toFixed(1) + "%"
                    : "Unavailable"
            }`;

        transcriptArea.appendChild(language);

        // Original transcript

        const originalSection = createTranscriptSection(
            "Original transcript",
            data.text
        );

        transcriptArea.appendChild(originalSection);

        // English translation

        const translationText = data.translated_text;

        if (translationText && translationText.trim()) {

            const translationSection = createTranscriptSection(
                "English translation",
                translationText
            );

            transcriptArea.appendChild(translationSection);

        } else {

            const unavailable = document.createElement("p");
            unavailable.className = "transcript-translation-status";
            unavailable.textContent =
                "English translation is not available for this recording.";

            transcriptArea.appendChild(unavailable);
        }

        // Send original transcript to AI

        const originalButton = document.createElement("button");
        originalButton.className = "secondary-button";
        originalButton.textContent = "Send original transcript to AI Assistant";

        originalButton.addEventListener("click", () => {

            sendTranscriptToAssistant(
                data.text,
                recording.filename,
                "Original transcript"
            );

        });

        transcriptArea.appendChild(originalButton);

        // Send English translation to AI

        if (translationText && translationText.trim()) {

            const translationButton = document.createElement("button");
            translationButton.className = "secondary-button";
            translationButton.textContent =
                "Send English translation to AI Assistant";

            translationButton.addEventListener("click", () => {

                sendTranscriptToAssistant(
                    translationText,
                    recording.filename,
                    "English translation"
                );

            });

            transcriptArea.appendChild(translationButton);
        }
    }

    // -------------------------------------
    // RENDER SAVED RECORDINGS
    // -------------------------------------

    function renderSavedRecordings() {

        if (!recordingsList) return;

        recordingsList.innerHTML = "";

        if (recordingsCount) {
            recordingsCount.textContent =
                `${savedRecordings.length} saved recording${savedRecordings.length === 1 ? "" : "s"}`;
        }

        if (recordingsEmpty) {
            recordingsEmpty.hidden = savedRecordings.length > 0;
        }

        savedRecordings.forEach(recording => {

            const card = document.createElement("article");
            card.className = "recording-card";

            const details = document.createElement("div");
            details.className = "recording-details";

            const title = document.createElement("strong");
            title.className = "recording-filename";
            title.textContent =
                recording.display_name || recording.filename;

            // RENAME SAVED RECORDING
            const renameButton = document.createElement("button");
            renameButton.className = "secondary-button";
            renameButton.textContent = "Rename";

            renameButton.addEventListener("click", async () => {
                const currentName =
                    recording.display_name || recording.filename;

                const requestedName = window.prompt(
                    "Enter a new name for this recording:",
                    currentName
                );

                if (requestedName === null) return;

                const newName = requestedName.trim();

                if (!newName || newName.length > 255) {
                    alert("Please enter a valid name (1â€“255 characters).");
                    return;
                }

                if (newName === currentName) return;

                const formData = new FormData();
                formData.append("display_name", newName);

                renameButton.disabled = true;
                renameButton.textContent = "Renaming...";

                try {
                    const response = await fetch(
                        `${API_BASE_URL}/api/audio/recordings/${encodeURIComponent(recording.filename)}`,
                        {
                            method: "PATCH",
                            body: formData
                        }
                    );

                    const data = await response.json().catch(() => ({}));

                    if (!response.ok) {
                        throw new Error(
                            data.detail || "Unable to rename recording."
                        );
                    }

                    recording.display_name = newName;
                    title.textContent = newName;
                    await loadDashboardAnalytics();

                    if (recordingsStatus) {
                        recordingsStatus.textContent =
                            "Recording renamed successfully.";
                    }

                } catch (error) {
                    console.error("Rename recording error:", error);
                    alert(error.message);

                } finally {
                    renameButton.disabled = false;
                    renameButton.textContent = "Rename";
                }
            });

            // DELETE SAVED RECORDING
            const deleteButton = document.createElement("button");
            deleteButton.className = "secondary-button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", async () => {
                const recordingName = recording.display_name || recording.filename;
                if (!window.confirm(`Permanently delete "${recordingName}"? This cannot be undone.`)) return;
                deleteButton.disabled = true;
                deleteButton.textContent = "Deleting...";
                try {
                    const response = await fetch(`${API_BASE_URL}/api/audio/recordings/${encodeURIComponent(recording.filename)}`, { method: "DELETE" });
                    const data = await response.json().catch(() => ({}));
                    if (!response.ok) throw new Error(data.detail || "Unable to delete recording.");
                    savedRecordings = savedRecordings.filter(item => item.filename !== recording.filename);
                    renderSavedRecordings();
                    await loadDashboardAnalytics();
                    if (recordingsStatus) recordingsStatus.textContent = "Recording deleted successfully.";
                } catch (error) {
                    console.error("Delete recording error:", error);
                    alert(error.message);
                    deleteButton.disabled = false;
                    deleteButton.textContent = "Delete";
                }
            });
            const metadata = document.createElement("div");
            metadata.className = "recording-metadata";

            const format = document.createElement("span");
            format.textContent = recording.format;

            const size = document.createElement("span");
            size.textContent = formatFileSize(recording.size_bytes);

            const date = document.createElement("span");
            date.textContent = formatRecordingDate(recording.modified_at);

            metadata.append(format, size, date);
            details.append(title, metadata);

            const transcribeButton = document.createElement("button");
            transcribeButton.className = "primary-button";
            transcribeButton.textContent = "Transcribe";

            const transcriptArea = document.createElement("div");
            transcriptArea.className = "transcript-area";
            transcriptArea.hidden = true;

            // ---------------------------------
            // TRANSCRIBE RECORDING
            // ---------------------------------

            transcribeButton.addEventListener("click", async () => {

                transcribeButton.disabled = true;
                transcribeButton.textContent = "Transcribing...";

                transcriptArea.hidden = false;
                transcriptArea.textContent =
                    "Transcribing locally with Whisper. Please wait...";

                try {

                    const response = await fetch(
                        `${API_BASE_URL}/api/audio/transcribe`,
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                filename: recording.filename
                            })
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            data.detail || "Transcription failed."
                        );
                    }

                    renderTranscriptionResults(
                        transcriptArea,
                        data,
                        recording
                    );

                    transcribeButton.textContent = "Transcribed";
                    await loadDashboardAnalytics();

                } catch (error) {

                    console.error("Transcription error:", error);

                    transcriptArea.textContent =
                        `Unable to transcribe recording: ${error.message}`;

                    transcribeButton.textContent = "Retry transcription";

                } finally {

                    transcribeButton.disabled = false;
                }
            });

            const recordingActions = document.createElement("div");
            recordingActions.className = "recording-actions";
            recordingActions.append(renameButton, deleteButton);

            card.append(
                details,
                recordingActions,
                transcribeButton,
                transcriptArea
            );

            recordingsList.appendChild(card);
        });
    }

    // -------------------------------------
    // LOAD SAVED RECORDINGS
    // -------------------------------------

    async function loadSavedRecordings() {

        if (!recordingsList) return;

        if (recordingsStatus) {
            recordingsStatus.textContent = "Loading saved recordings...";
        }

        if (refreshRecordingsButton) {
            refreshRecordingsButton.disabled = true;
        }

        try {

            const response = await fetch(
                `${API_BASE_URL}/api/audio/recordings`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail || "Unable to load recordings."
                );
            }

            savedRecordings = Array.isArray(data.recordings)
                ? data.recordings
                : [];

            renderSavedRecordings();
            await loadDashboardAnalytics();

            if (recordingsStatus) {
                recordingsStatus.textContent =
                    savedRecordings.length > 0
                        ? "Your recordings are stored locally."
                        : "No saved recordings are available yet.";
            }

        } catch (error) {

            console.error("Recording list error:", error);

            if (recordingsStatus) {
                recordingsStatus.textContent =
                    `Unable to load recordings: ${error.message}`;
            }

        } finally {

            if (refreshRecordingsButton) {
                refreshRecordingsButton.disabled = false;
            }
        }
    }

    if (refreshRecordingsButton) {

        refreshRecordingsButton.addEventListener(
            "click",
            loadSavedRecordings
        );
    }

    // =====================================
    // INITIALIZE APPLICATION
    // =====================================

    renderMeetings();

    loadSavedRecordings();
    loadDashboardAnalytics();

    setInterval(() => {
        if (!document.hidden) {
            loadDashboardAnalytics();
        }
    }, 30000);

    showPage("dashboard");

    console.log(
        "Parrot.ai frontend initialized successfully."
    );

});



