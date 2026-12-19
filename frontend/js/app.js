
/* =========================================
   PARROT.AI — FRONTEND APPLICATION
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

    const dashboardEmpty = document.getElementById("dashboardEmpty");
    const recentMeetings = document.getElementById("recentMeetings");
    const allMeetings = document.getElementById("allMeetings");

    const meetingCount = document.getElementById("meetingCount");
    const totalMeetings = document.getElementById("totalMeetings");
    const meetingSearch = document.getElementById("meetingSearch");

    // -------------------------------------
    // AI ASSISTANT ELEMENTS
    // -------------------------------------

    const API_BASE_URL =
        `${window.location.protocol}//${window.location.hostname}:8000`;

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

    const MAX_FILE_SIZE = 100 * 1024 * 1024;

    const allowedExtensions = [
        "mp3",
        "wav",
        "m4a",
        "ogg",
        "webm"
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
            upload: "Upload recording",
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

            if (audioInput) audioInput.value = "";
            if (selectedFile) selectedFile.hidden = true;

        });
    }

    // -------------------------------------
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
        icon.textContent = "♫";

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

        if (totalMeetings) {
            totalMeetings.textContent = meetings.length;
        }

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
    // DOWNLOAD AI RESULT AS TXT
    // -------------------------------------

    if (downloadResultButton) {

        downloadResultButton.addEventListener("click", () => {

            const resultText = aiResults?.innerText.trim();

            if (!resultText) {
                if (aiStatus) {
                    aiStatus.textContent = "There is no result to download.";
                }
                return;
            }

            const blob = new Blob(
                [resultText],
                { type: "text/plain;charset=utf-8" }
            );

            const downloadURL = URL.createObjectURL(blob);

            const link = document.createElement("a");

            const documentTitle =
                resultTitle?.textContent.trim() || "Parrot_AI_Result";

            const safeFileName = documentTitle
                .replace(/[<>:"/\\|?*]/g, "")
                .replace(/\s+/g, "_");

            link.href = downloadURL;
            link.download = `${safeFileName}.txt`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(downloadURL);

            if (aiStatus) {
                aiStatus.textContent =
                    "Your AI result has been downloaded successfully.";
            }
        });
    }

    // -------------------------------------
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
            title.textContent = recording.filename;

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

                } catch (error) {

                    console.error("Transcription error:", error);

                    transcriptArea.textContent =
                        `Unable to transcribe recording: ${error.message}`;

                    transcribeButton.textContent = "Retry transcription";

                } finally {

                    transcribeButton.disabled = false;
                }
            });

            card.append(
                details,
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

    showPage("dashboard");

    console.log(
        "Parrot.ai frontend initialized successfully."
    );

});
