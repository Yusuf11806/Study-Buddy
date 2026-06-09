let currentAuthMode = 'login';
let loggedInUserEmail = null;
let profileSelectedSchedule = [];
let activeChatPeerEmail = null; 

const authGate = document.getElementById('authGate');
const profileSection = document.getElementById('profileSection');
const authForm = document.getElementById('authForm');
const profileForm = document.getElementById('profileForm');
const buddyList = document.getElementById('buddyList');
const filterSubject = document.getElementById('filterSubject');
const totalNodesElement = document.getElementById('totalNodes');
const authHeaderActions = document.getElementById('authHeaderActions');
const userGreetingName = document.getElementById('userGreetingName');
const currentMatchingEngine = document.getElementById('currentMatchingEngine');

const chatWidget = document.getElementById('chatWidget');
const chatWidgetBody = document.getElementById('chatWidgetBody');
const chatWidgetForm = document.getElementById('chatWidgetForm');
const chatWidgetInput = document.getElementById('chatWidgetInput');
const chatWidgetTargetName = document.getElementById('chatWidgetTargetName');

function getUsersDB() {
    const data = localStorage.getItem('sb_users_db');
    return data ? JSON.parse(data) : {};
}

function saveUsersDB(db) {
    localStorage.setItem('sb_users_db', JSON.stringify(db));
}

function getChatDB() {
    const data = localStorage.getItem('sb_chat_db');
    return data ? JSON.parse(data) : [];
}

function saveChatDB(db) {
    localStorage.setItem('sb_chat_db', JSON.stringify(db));
}

function checkSession() {
    const session = localStorage.getItem('sb_active_session');
    if (session) {
        loggedInUserEmail = session;
        showDashboard();
    } else {
        showAuthGate();
    }
}

function switchAuthMode(mode) {
    currentAuthMode = mode;
    const loginBtn = document.getElementById('tabLoginBtn');
    const regBtn = document.getElementById('tabRegisterBtn');
    const submitBtn = document.getElementById('authSubmitBtn');

    if (mode === 'login') {
        loginBtn.classList.add('active');
        regBtn.classList.remove('active');
        submitBtn.textContent = 'Access Dashboard';
    } else {
        loginBtn.classList.remove('active');
        regBtn.classList.add('active');
        submitBtn.textContent = 'Register Network Account';
    }
}

function toggleModeFields() {
    const studyMode = document.getElementById('profStudyMode').value;
    const onlineBlock = document.getElementById('onlineFieldBlock');
    const onsiteBlock = document.getElementById('onsiteFieldBlock');

    if (studyMode === 'Online') {
        onlineBlock.style.display = 'block';
        onsiteBlock.style.display = 'none';
    } else {
        onlineBlock.style.display = 'none';
        onsiteBlock.style.display = 'block';
    }
}


authForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('authEmail').value.trim().toLowerCase();
    const password = document.getElementById('authPassword').value;
    const db = getUsersDB();

    // 1. Password Complexity Rules (1 Uppercase, 1 Number)
    const hasUppercase = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);

    if (!hasUppercase || !hasNumber) {
        alert('Password Security Failure:\nYour password must contain at least one uppercase letter and at least one numeric digit.');
        return; // Halt form processing
    }

    if (currentAuthMode === 'login') {
        if (db[email] && db[email].password === password) {
            loggedInUserEmail = email;
            localStorage.setItem('sb_active_session', email);
            showDashboard();
        } else {
            alert('Invalid academic credentials.');
        }
    } else {
        if (db[email]) {
            alert('Account email is already registered.');
        } else {
            db[email] = {
                email: email,
                password: password,
                hasProfile: false,
                profile: null
            };
            saveUsersDB(db);
            loggedInUserEmail = email;
            localStorage.setItem('sb_active_session', email);
            showDashboard();
        }
    }
});

function showAuthGate() {
    authGate.style.display = 'block';
    profileSection.style.display = 'none';
    authHeaderActions.innerHTML = '';
    currentMatchingEngine.textContent = 'Static';
    closeChatWidget();
    renderBuddies();
    updateGlobalMetrics();
}

function showDashboard() {
    authGate.style.display = 'none';
    profileSection.style.display = 'block';
    authHeaderActions.innerHTML = `<button class="logout-btn" onclick="handleLogout()">Disconnect</button>`;
    
    const db = getUsersDB();
    const userAccount = db[loggedInUserEmail];
    
    if (userAccount && userAccount.hasProfile) {
        userGreetingName.textContent = userAccount.profile.name;
        document.getElementById('profName').value = userAccount.profile.name;
        document.getElementById('profMajor').value = userAccount.profile.major;
        document.getElementById('profSubject').value = userAccount.profile.subject;
        document.getElementById('profSkill').value = userAccount.profile.skillHave;
        document.getElementById('profStudyMode').value = userAccount.profile.studyMode || 'Online';
        document.getElementById('profRoomLink').value = userAccount.profile.roomLink || '';
        document.getElementById('profLocation').value = userAccount.profile.location || '';
        document.getElementById('profBio').value = userAccount.profile.bio;
        profileSelectedSchedule = userAccount.profile.schedule || [];
    } else {
        userGreetingName.textContent = "New Peer";
        profileForm.reset();
        profileSelectedSchedule = [];
    }
    
    toggleModeFields();
    updateMatrixUI();
    currentMatchingEngine.textContent = 'Algorithmic';
    renderBuddies();
    updateGlobalMetrics();
}

function handleLogout() {
    localStorage.removeItem('sb_active_session');
    loggedInUserEmail = null;
    showAuthGate();
}

document.querySelectorAll('.matrix-cell').forEach(cell => {
    cell.addEventListener('click', function() {
        if (!loggedInUserEmail) return;
        const day = this.getAttribute('data-day');
        const slot = this.getAttribute('data-slot');
        const key = `${day}-${slot}`;
        
        if (profileSelectedSchedule.includes(key)) {
            profileSelectedSchedule = profileSelectedSchedule.filter(item => item !== key);
            this.classList.remove('selected');
        } else {
            profileSelectedSchedule.push(key);
            this.classList.add('selected');
        }
    });
});

function updateMatrixUI() {
    document.querySelectorAll('.matrix-cell').forEach(cell => {
        const day = cell.getAttribute('data-day');
        const slot = cell.getAttribute('data-slot');
        const key = `${day}-${slot}`;
        if (profileSelectedSchedule.includes(key)) {
            cell.classList.add('selected');
        } else {
            cell.classList.remove('selected');
        }
    });
}

profileForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const db = getUsersDB();
    if (!db[loggedInUserEmail]) return;

    const studyMode = document.getElementById('profStudyMode').value;

    db[loggedInUserEmail].hasProfile = true;
    db[loggedInUserEmail].profile = {
        name: document.getElementById('profName').value,
        major: document.getElementById('profMajor').value,
        subject: document.getElementById('profSubject').value,
        skillHave: document.getElementById('profSkill').value,
        studyMode: studyMode,
        roomLink: studyMode === 'Online' ? document.getElementById('profRoomLink').value : '',
        location: studyMode === 'Onsite' ? document.getElementById('profLocation').value : '',
        bio: document.getElementById('profBio').value,
        schedule: profileSelectedSchedule
    };

    saveUsersDB(db);
    userGreetingName.textContent = db[loggedInUserEmail].profile.name;
    alert('Local profile updated.');
    renderBuddies();
});

function calculateMetrics(currentUser, targetUser) {
    if (!currentUser || !currentUser.hasProfile || !targetUser.hasProfile) {
        return { score: 0, overlaps: [] };
    }
    let baseScore = 10;
    const cProf = currentUser.profile;
    const tProf = targetUser.profile;

    if (cProf.subject === tProf.subject) baseScore += 30;
    if (cProf.major.toLowerCase().trim() === tProf.major.toLowerCase().trim()) baseScore += 20;
    if (cProf.studyMode === tProf.studyMode) baseScore += 20;

    const cSched = cProf.schedule || [];
    const tSched = tProf.schedule || [];
    const overlappingSlots = cSched.filter(slot => tSched.includes(slot));
    if (cSched.length > 0 && tSched.length > 0) {
        baseScore += Math.min(overlappingSlots.length * 10, 20);
    }
    return { score: Math.min(baseScore, 100), overlaps: overlappingSlots };
}

function updateGlobalMetrics() {
    const db = getUsersDB();
    let count = 0;
    for (let key in db) {
        if (db[key].hasProfile) count++;
    }
    if (totalNodesElement) totalNodesElement.textContent = count;
}

function renderBuddies() {
    buddyList.innerHTML = '';
    const db = getUsersDB();
    const filter = filterSubject.value;
    
    let activeProfiles = [];
    let currentAccount = db[loggedInUserEmail] || null;

    for (let key in db) {
        if (db[key].hasProfile && key !== loggedInUserEmail) {
            activeProfiles.push(db[key]);
        }
    }

    if (filter !== "All") {
        activeProfiles = activeProfiles.filter(u => u.profile.subject === filter);
    }

    let calculatedProfiles = activeProfiles.map(peer => {
        const metrics = calculateMetrics(currentAccount, peer);
        return { ...peer, matchScore: metrics.score, overlappingWindows: metrics.overlaps };
    });

    if (currentAccount && currentAccount.hasProfile) {
        calculatedProfiles.sort((a, b) => b.matchScore - a.matchScore);
    }

    if (calculatedProfiles.length === 0) {
        buddyList.innerHTML = `
            <div class="empty-state">
                <h3>No Available Peer Profiles</h3>
                <p style="margin-top:0.5rem; color: var(--text-secondary);">Register another mock account in this browser to simulate active chat functionality!</p>
            </div>`;
        return;
    }

    calculatedProfiles.forEach(peer => {
        const prof = peer.profile;
        const card = document.createElement('div');
        card.className = 'buddy-card';
        
        const matchBadgeHtml = (currentAccount && currentAccount.hasProfile)
            ? `<span class="match-badge">🔥 ${peer.matchScore}% Match</span>`
            : `<span class="match-badge" style="background:#e2e8f0; color:#64748b;">Sign in to Match</span>`;

        const isOnline = prof.studyMode !== 'Onsite';
        const modeBadgeHtml = `<span class="mode-tag ${isOnline?'online':'onsite'}">${prof.studyMode}</span>`;

        let actionAreaHtml = '';
        if (isOnline) {
            actionAreaHtml = prof.roomLink 
                ? `<a href="${escapeHTML(prof.roomLink)}" target="_blank" class="room-btn">Launch Space</a>`
                : `<div class="location-display-box" style="color:#64748b;">No link provided</div>`;
        } else {
            actionAreaHtml = `<div class="location-display-box"><strong>📍 Location:</strong><br>${escapeHTML(prof.location || 'Campus')}</div>`;
        }

        let scheduleHtml = '<div class="card-schedule-info">No explicit availability mapped.</div>';
        if (prof.schedule && prof.schedule.length > 0) {
            const tags = prof.schedule.map(slotKey => {
                const isOverlapping = peer.overlappingWindows && peer.overlappingWindows.includes(slotKey);
                return `<span class="sched-tag ${isOverlapping ? 'overlap' : ''}">${escapeHTML(slotKey.replace('-', ' '))}</span>`;
            }).join('');
            scheduleHtml = `<div class="card-schedule-info"><strong>Availability Matrix:</strong><div class="schedule-tag-container">${tags}</div></div>`;
        }

        const chatButtonHtml = loggedInUserEmail 
            ? `<button class="chat-btn" onclick="openChatWidget('${peer.email}', '${escapeHTML(prof.name)}')">Message</button>`
            : '';

        card.innerHTML = `
            <div class="buddy-profile-block">
                <div class="avatar-placeholder">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                </div>
                <div class="buddy-info">
                    <div style="display: flex; align-items: center; width: 100%; gap:0.5rem; flex-wrap:wrap;">
                        <h3>${escapeHTML(prof.name)}</h3>
                        ${modeBadgeHtml}
                        ${matchBadgeHtml}
                    </div>
                    <div class="buddy-meta-details">
                        <div class="buddy-major">${escapeHTML(prof.major)}</div>
                        <div class="meta-divider"></div>
                        <span class="tag">${escapeHTML(prof.subject)}</span>
                    </div>
                    <div class="skill-label"><span>Expertise:</span><span class="skill-val">${escapeHTML(prof.skillHave)}</span></div>
                    ${scheduleHtml}
                    <p class="buddy-bio">"${escapeHTML(prof.bio)}"</p>
                </div>
            </div>
            <div class="action-block">
                ${actionAreaHtml}
                ${chatButtonHtml}
            </div>
        `;
        buddyList.appendChild(card);
    });
}

function openChatWidget(peerEmail, peerName) {
    activeChatPeerEmail = peerEmail;
    chatWidgetTargetName.textContent = `Chat with ${peerName}`;
    chatWidget.style.display = 'flex';
    loadChatMessages();
}

function closeChatWidget() {
    activeChatPeerEmail = null;
    chatWidget.style.display = 'none';
}

function loadChatMessages() {
    if (!loggedInUserEmail || !activeChatPeerEmail) return;
    chatWidgetBody.innerHTML = '';
    
    const chats = getChatDB();
    const textLog = chats.filter(m => 
        (m.sender === loggedInUserEmail && m.receiver === activeChatPeerEmail) ||
        (m.sender === activeChatPeerEmail && m.receiver === loggedInUserEmail)
    );

    textLog.forEach(msg => {
        const bubble = document.createElement('div');
        const isMe = msg.sender === loggedInUserEmail;
        bubble.className = `chat-bubble ${isMe ? 'sent' : 'received'}`;
        bubble.textContent = msg.text;
        chatWidgetBody.appendChild(bubble);
    });
    
    chatWidgetBody.scrollTop = chatWidgetBody.scrollHeight;
}

chatWidgetForm.addEventListener('submit', function(e) {
    e.preventDefault();
    if (!loggedInUserEmail || !activeChatPeerEmail) return;

    const inputVal = chatWidgetInput.value.trim();
    if (!inputVal) return;

    const chats = getChatDB();
    chats.push({
        sender: loggedInUserEmail,
        receiver: activeChatPeerEmail,
        text: inputVal,
        timestamp: Date.now()
    });
    
    saveChatDB(chats);
    chatWidgetInput.value = '';
    loadChatMessages();
});

filterSubject.addEventListener('change', renderBuddies);

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
}

checkSession();