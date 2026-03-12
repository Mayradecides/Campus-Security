/**
 * Campus Security Demo App Scripts
 * 
 * This file contains the JavaScript logic for BOTH the Student Emergency Page
 * and the Security Dashboard. We check which page we are on by looking for 
 * specific elements in the DOM.
 */

// --- Global Configuration ---
// Unique key used to store our alerts inside the browser's localStorage
const STORAGE_KEY = 'campus_security_alerts';

/**
 * Generates a random simulated Student ID.
 * This is useful for demo purposes so each alert looks like it came from a different student.
 * @returns {string} e.g. "STU-8492"
 */
function generateStudentId() {
    const randomNum = Math.floor(1000 + Math.random() * 9000); // Generate 4-digit number
    return `STU-${randomNum}`;
}

// ==========================================
// 1. STUDENT EMERGENCY PAGE LOGIC
// ==========================================

// --- Selectors for Index Page ---
const emergencyBtn = document.getElementById('emergency-btn');
const backupBtn = document.getElementById('backup-btn');
const statusEl = document.getElementById('status-message');
const studentIdDisplay = document.getElementById('student-id-display');
const locationText = document.getElementById('location-text');
const recordCard = document.getElementById('record-card');
const recordStatus = document.getElementById('record-status');
const incidentForm = document.getElementById('incident-form');
const reportStatus = document.getElementById('report-status');

// A fixed student ID for this session (so it stays consistent on the portal)
let currentStudentId = localStorage.getItem('currentStudentId');
if (!currentStudentId) {
    currentStudentId = generateStudentId();
    localStorage.setItem('currentStudentId', currentStudentId);
}

// Global variable to keep track of the student's latest known location
let latestLocation = "Acquiring GPS signal...";

// If the emergency button exists, we are on the index.html (Student) page
if (emergencyBtn) {
    // 1. Display Student ID immediately
    if (studentIdDisplay) {
        studentIdDisplay.textContent = `ID: ${currentStudentId}`;
    }

    // 2. Start tracking live location
    startLocationTracking();

    // 3. Bind Emergency and Backup Buttons
    emergencyBtn.addEventListener('click', () => triggerAlert('EMERGENCY'));

    if (backupBtn) {
        backupBtn.addEventListener('click', () => triggerAlert('BACKUP NEEDED'));
    }

    // 4. Bind Audio Recording Simulation
    if (recordCard) {
        recordCard.addEventListener('click', toggleRecording);
    }

    // 5. Bind Incident Report Form
    if (incidentForm) {
        incidentForm.addEventListener('submit', handleIncidentReport);
    }
}

/**
 * Continuously watches the user's location and updates the UI
 */
function startLocationTracking() {
    if ("geolocation" in navigator) {
        navigator.geolocation.watchPosition(
            (position) => {
                latestLocation = `Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)}`;
                if (locationText) {
                    locationText.textContent = latestLocation;
                }
            },
            (error) => {
                console.warn("Location error:", error.message);
                latestLocation = "Location unavailable";
                if (locationText) {
                    locationText.textContent = latestLocation;
                }
            },
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
        );
    } else {
        latestLocation = "Location not supported";
        if (locationText) locationText.textContent = latestLocation;
    }
}

/**
 * Handles the process when a student clicks an Alert or Backup button.
 * @param {string} alertType - 'EMERGENCY' or 'BACKUP NEEDED'
 */
function triggerAlert(alertType) {
    // Disable primary button temporarily
    emergencyBtn.disabled = true;

    // Determine button text based on type
    const originalText = emergencyBtn.textContent;
    emergencyBtn.textContent = 'SENDING...';

    const currentTime = new Date().toLocaleString();

    // Construct data object
    const newAlert = {
        id: Date.now().toString(),
        studentId: currentStudentId,
        time: currentTime,
        location: latestLocation,
        type: alertType,
        status: 'ACTIVE'
    };

    saveAlertToStorage(newAlert);

    // Show success message
    statusEl.className = 'status-message status-success';
    statusEl.innerHTML = `<strong>${alertType} sent to campus security!</strong><br>Time Logged: ${currentTime}`;
    statusEl.classList.remove('hidden');

    // Reset UI
    setTimeout(() => {
        emergencyBtn.disabled = false;
        emergencyBtn.textContent = 'SEND ALERT';
    }, 5000);
}

/**
 * Saves a generic alert object to localStorage
 */
function saveAlertToStorage(alertObj) {
    const existingAlerts = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    existingAlerts.unshift(alertObj);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existingAlerts));
}

/**
 * Simulates an audio recording feature
 */
let isRecording = false;
let recordingInterval;
let recordingSeconds = 0;

function toggleRecording() {
    isRecording = !isRecording;

    if (isRecording) {
        recordCard.classList.add('recording');
        recordingSeconds = 0;
        recordStatus.textContent = "Recording: 00:00";

        // Start a timer to update the UI
        recordingInterval = setInterval(() => {
            recordingSeconds++;
            const mins = String(Math.floor(recordingSeconds / 60)).padStart(2, '0');
            const secs = String(recordingSeconds % 60).padStart(2, '0');
            recordStatus.textContent = `Recording: ${mins}:${secs}`;
        }, 1000);
    } else {
        // Stop recording
        recordCard.classList.remove('recording');
        clearInterval(recordingInterval);
        recordStatus.textContent = "Saved to secure vault.";

        // Save recording to local storage
        const currentTime = new Date().toLocaleString();
        const mins = String(Math.floor(recordingSeconds / 60)).padStart(2, '0');
        const secs = String(recordingSeconds % 60).padStart(2, '0');

        const newRecording = {
            id: Date.now().toString(),
            studentId: currentStudentId,
            time: currentTime,
            location: latestLocation,
            type: 'AUDIO RECORDING',
            duration: `${mins}:${secs}`,
            status: 'LOGGED'
        };

        saveAlertToStorage(newRecording);

        setTimeout(() => {
            recordStatus.textContent = "Tap to record";
        }, 3000);
    }
}

/**
 * Handles the submission of an incident report
 */
function handleIncidentReport(e) {
    e.preventDefault(); // Prevent page reload

    const type = document.getElementById('incident-type').value;
    const desc = document.getElementById('incident-desc').value;
    const currentTime = new Date().toLocaleString();

    const newReport = {
        id: Date.now().toString(),
        studentId: currentStudentId,
        time: currentTime,
        location: latestLocation,
        type: `REPORT: ${type}`,
        description: desc,
        status: 'LOGGED' // Different status from active emergency
    };

    saveAlertToStorage(newReport);

    // Show feedback
    reportStatus.className = 'status-message status-success';
    reportStatus.innerHTML = `<strong>Report submitted successfully.</strong>`;
    reportStatus.classList.remove('hidden');

    // Reset form
    incidentForm.reset();

    setTimeout(() => {
        reportStatus.classList.add('hidden');
    }, 4000);
}

// ==========================================
// 2. SECURITY DASHBOARD LOGIC
// ==========================================

// Attempt to find dashboard elements
const alertsContainer = document.getElementById('alerts-container');
const clearBtn = document.getElementById('clear-alerts-btn');
const recordingsContainer = document.getElementById('recordings-container');
const clearRecordingsBtn = document.getElementById('clear-recordings-btn');

// If the container exists, we are on the dashboard.html page
if (alertsContainer) {
    // Initial fetch and render of alerts on page load
    loadAlerts();

    // To make this a realistic demo, we want the dashboard to update automatically 
    // when a student sends an alert in another tab. We listen for localStorage changes!
    window.addEventListener('storage', (e) => {
        // Only trigger update if our specific key was modified
        if (e.key === STORAGE_KEY) {
            loadAlerts();
        }
    });

    // As a backup (in case the user is testing in the exact same tab somehow),
    // poll for new alerts every 2 seconds
    setInterval(loadAlerts, 2000);

    // Bind event for clearing dashboard log
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if (confirm("Are you sure you want to clear all campus alerts?")) {
                let items = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
                items = items.filter(item => item.type === 'AUDIO RECORDING');
                localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
                loadAlerts(); // Re-render (which will show the empty state)
            }
        });
    }

    // Bind event for clearing recordings log
    if (clearRecordingsBtn) {
        clearRecordingsBtn.addEventListener('click', () => {
            if (confirm("Are you sure you want to clear all campus recordings?")) {
                let items = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
                items = items.filter(item => item.type !== 'AUDIO RECORDING');
                localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
                loadAlerts(); // Re-render
            }
        });
    }
}

/**
 * Reads all alerts from localStorage and dynamically injects HTML cards into the dashboard
 */
function loadAlerts() {
    // Fetch data from storage
    const allItems = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    const alerts = allItems.filter(item => item.type !== 'AUDIO RECORDING');
    const recordings = allItems.filter(item => item.type === 'AUDIO RECORDING');

    // Wipe the containers clean before rebuilding
    alertsContainer.innerHTML = '';
    if (recordingsContainer) {
        recordingsContainer.innerHTML = '';
    }

    // --- Render Alerts ---
    if (alerts.length === 0) {
        alertsContainer.innerHTML = `
            <div class="no-alerts">
                <h2>No Active Alerts</h2>
                <p>Campus is currently secure. All clear.</p>
            </div>
        `;
    } else {
        // Loop through each alert and generate its HTML markup
        alerts.forEach(alert => {
            // Create an empty DIV for our card
            const card = document.createElement('div');
            card.className = 'alert-card';

            // Default to active emergency styling
            let borderColor = 'var(--accent-color)';
            let statusStyle = 'background-color: #fee2e2; color: var(--accent-color)';
            let displayType = alert.type || 'EMERGENCY';

            // Custom styling based on type and status
            if (alert.status === 'RESPONDING') {
                borderColor = '#0284c7'; // Blue
                statusStyle = 'background-color: #e0f2fe; color: #0284c7;';
            } else if (displayType === 'BACKUP NEEDED') {
                borderColor = '#f59e0b'; // Amber
                statusStyle = 'background-color: #fef3c7; color: #b45309;';
            } else if (displayType.startsWith('REPORT')) {
                borderColor = '#10b981'; // Green
                statusStyle = 'background-color: #d1fae5; color: #047857;';
            }

            card.style.borderLeft = `5px solid ${borderColor}`;

            // Build the HTML template string
            let contentHTML = `
                <div class="alert-header">
                    <span class="alert-id">${alert.studentId} - ${displayType}</span>
                    <span class="alert-status" style="${statusStyle}">${alert.status}</span>
                </div>
                <div class="alert-detail">
                    <strong>Time:</strong> ${alert.time}
                </div>
                <div class="alert-detail">
                    <strong>Location:</strong> ${alert.location || 'Unknown'}
                </div>
            `;

            // If it's a report, add the description
            if (alert.description) {
                contentHTML += `
                <div class="alert-detail" style="margin-top: 0.5rem; padding: 0.5rem; background: #f8fafc; border-radius: 4px;">
                    <strong>Details:</strong> ${alert.description}
                </div>`;
            }

            // Action Buttons
            contentHTML += `
                <div style="margin-top: 1.5rem; text-align: right;">
                    ${(alert.status === 'ACTIVE' || alert.status === 'LOGGED') ?
                    `<button class="secondary-button" style="background-color: ${borderColor};" onclick="updateAlertStatus('${alert.id}', 'RESPONDING')">Acknowledge</button>
                     <button class="secondary-button" style="background-color: #6b7280; margin-left: 0.5rem;" onclick="updateAlertStatus('${alert.id}', 'RESOLVED')">Resolve</button>`
                    :
                    alert.status === 'RESOLVED' ?
                        '<span style="color: #10b981; font-weight: 600;">Resolved</span>'
                        :
                        '<span style="color: #6b7280; font-weight: 600;">Security responding</span>'
                }
                </div>
            `;

            card.innerHTML = contentHTML;

            // Add the finished card to the container on the page
            alertsContainer.appendChild(card);
        });
    }

    // --- Render Recordings ---
    if (recordingsContainer) {
        if (recordings.length === 0) {
            recordingsContainer.innerHTML = `
                <div class="no-alerts">
                    <h2>No Saved Recordings</h2>
                    <p>No audio recordings found.</p>
                </div>
            `;
        } else {
            recordings.forEach(recording => {
                const card = document.createElement('div');
                card.className = 'alert-card';
                card.style.borderLeft = `5px solid #8b5cf6`; // Purple border for recordings

                let contentHTML = `
                    <div class="alert-header">
                        <span class="alert-id">${recording.studentId} - ${recording.type}</span>
                        <span class="alert-status" style="background-color: #ede9fe; color: #7c3aed;">${recording.status}</span>
                    </div>
                    <div class="alert-detail">
                        <strong>Time:</strong> ${recording.time}
                    </div>
                    <div class="alert-detail">
                        <strong>Location:</strong> ${recording.location || 'Unknown'}
                    </div>
                    <div class="alert-detail">
                        <strong>Duration:</strong> ${recording.duration}
                    </div>
                `;

                if (recording.transcript) {
                    contentHTML += `
                        <div class="transcript-box">
                            <strong>Transcript:</strong><br>
                            "${recording.transcript}"
                        </div>
                    `;
                }

                contentHTML += `
                    <div style="margin-top: 1.5rem; text-align: right; display: flex; justify-content: flex-end; gap: 0.5rem;">
                        ${!recording.transcript ? `<button class="secondary-button" style="background-color: #4b5563;" onclick="transcribeAudio('${recording.id}')">Transcribe</button>` : ''}
                        <button class="secondary-button" style="background-color: #8b5cf6;" onclick="alert('Playing audio recording...')">Play Audio</button>
                    </div>
                `;

                card.innerHTML = contentHTML;
                recordingsContainer.appendChild(card);
            });
        }
    }
}

/**
 * Simulates transcribing audio and returning a text block
 */
window.transcribeAudio = function (alertId) {
    // Generate a random mock transcript
    const transcripts = [
        "Please send help, there is a suspicious person near the library.",
        "I need an escort back to my dorm, it's very dark near the science building.",
        "Medical emergency! Someone slipped on the ice outside the cafeteria.",
        "Just testing the emergency system. All good here.",
        "I think someone is trying to break into the parking garage."
    ];
    const mockTranscript = transcripts[Math.floor(Math.random() * transcripts.length)];

    // Update the recording object in storage
    const alerts = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const updatedAlerts = alerts.map(alert => {
        if (alert.id === alertId) {
            return { ...alert, transcript: mockTranscript };
        }
        return alert;
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedAlerts));
    loadAlerts(); // Re-render the UI
};

/**
 * Globally scoped function allowing inline HTML buttons to trigger a status change.
 * This simulates security clicking "Respond" or "Resolve" on a specific alert.
 * 
 * @param {string} alertId - The unique ID of the alert being responded to
 * @param {string} newStatus - The new status to apply (e.g., 'RESPONDING', 'RESOLVED')
 */
window.updateAlertStatus = function (alertId, newStatus) {
    // Fetch existing array
    const alerts = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // Map over the array: if the ID matches the one clicked, update its status
    const updatedAlerts = alerts.map(alert => {
        if (alert.id === alertId) {
            return { ...alert, status: newStatus };
        }
        return alert; // Return unchanged
    });

    // Save modifications back to storage and re-render the UI
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedAlerts));
    loadAlerts();
};
