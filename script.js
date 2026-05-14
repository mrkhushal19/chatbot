// ===== DOM ELEMENTS =====
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const typingIndicator = document.getElementById('typing-indicator');
const sidebar = document.getElementById('complaint-sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');
const sidebarBody = document.getElementById('sidebar-body');
const sidebarEmpty = document.getElementById('sidebar-empty');
const complaintModal = document.getElementById('complaint-modal');
const complaintBadge = document.getElementById('complaint-badge');

// ===== STATE =====
let state = { step: 'idle', category: null, context: {}, history: [] };
let complaints = JSON.parse(localStorage.getItem('campusComplaints') || '[]');
let complaintCounter = complaints.length;

// ===== CATEGORY KEYWORDS (English + Hindi) =====
const CATEGORIES = {
    fees: { 
        keywords: ['fee','fees','pay','payment','refund','deduct','transaction','challan','receipt','paisa','paise','bhara','nahi bhara','fee problem','rupees','amount'],
        label: 'Fees / Payment', icon: '💰'
    },
    exams: {
        keywords: ['exam','result','marks','mark','hall ticket','backlog','recheck','revaluation','grade','cgpa','sgpa','paper','answer sheet','galat marks','result galat','marksheet'],
        label: 'Exams / Results', icon: '📝'
    },
    idcard: {
        keywords: ['id card','id kho','identity card','badge','lost id','id lost','college id','kho gaya','card lost','i card'],
        label: 'ID Card', icon: '🪪'
    },
    login: {
        keywords: ['login','log in','password','portal','access','can\'t log','cannot login','forgot password','otp','sign in','signin','locked','account lock','nahi khul'],
        label: 'Login / Portal', icon: '💻'
    },
    hostel: {
        keywords: ['hostel','room','mess','warden','accommodation','transport','bus','bus pass','route','roommate','allotment','hostel change'],
        label: 'Hostel / Transport', icon: '🏠'
    },
    certificates: {
        keywords: ['certificate','bonafide','tc','transfer certificate','migration','provisional','degree','convocation','document','verification'],
        label: 'Certificates', icon: '📜'
    },
    attendance: {
        keywords: ['attendance','absent','shortage','condonation','proxy','short attendance','kam attendance','75%','detained'],
        label: 'Attendance', icon: '📅'
    },
    grievance: {
        keywords: ['grievance','complaint','ragging','harassment','bully','discrimination','unfair','serious','mental health'],
        label: 'Grievance', icon: '🛡️'
    },
    scholarship: {
        keywords: ['scholarship','financial aid','stipend','freeship','fee waiver','merit scholarship'],
        label: 'Scholarship', icon: '🎓'
    }
};

const URGENCY_WORDS = ['urgent','emergency','tomorrow','deadline','last date','jaldi','abhi','immediately','asap','critical','today'];
const FRUSTRATION_WORDS = ['angry','frustrated','stupid','terrible','worst','useless','kuch nahi','not working','help me now','pathetic','waste'];
const GREETINGS = ['hi','hello','hey','good morning','good afternoon','good evening','namaste','hii','hiii'];
const THANKS = ['thanks','thank you','thankyou','shukriya','dhanyawad','appreciate','awesome','great job'];
const YES_WORDS = ['yes','yep','sure','please','yeah','ok','okay','ha','haan','ji','ji ha','proceed','kar do'];
const NO_WORDS = ['no','nope','nahi','cancel','not now','later','bas','ruko'];

// ===== COMPLEX ISSUE PATTERNS =====
const COMPLEX_PATTERNS = [
    /deducted.*not.*updated/i, /payment.*fail/i, /paid.*not.*reflect/i,
    /wrong.*marks/i, /wrong.*result/i, /galat.*marks/i, /galat.*result/i,
    /scholarship.*not.*received/i, /stipend.*not.*received/i,
    /system.*error/i, /bug/i, /server.*down/i, /portal.*error/i,
    /harassment/i, /ragging/i, /threat/i, /bully/i,
    /48.*hour/i, /one.*week/i, /many.*days/i, /bahut.*din/i
];

// ===== HELPERS =====
function escapeHTML(s) {
    return s.replace(/[&<>'"]/g, t => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[t]||t));
}
function getTime() { return new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}); }
function scrollToBottom() { chatMessages.scrollTop = chatMessages.scrollHeight; }

function classifyCategory(text) {
    const lower = text.toLowerCase();
    let best = null, bestScore = 0;
    for (const [cat, data] of Object.entries(CATEGORIES)) {
        let score = 0;
        for (const kw of data.keywords) {
            if (lower.includes(kw)) score += kw.split(' ').length;
        }
        if (score > bestScore) { bestScore = score; best = cat; }
    }
    return best;
}

function isUrgent(text) { return URGENCY_WORDS.some(w => text.toLowerCase().includes(w)); }
function isFrustrated(text) { return FRUSTRATION_WORDS.some(w => text.toLowerCase().includes(w)); }
function isGreeting(text) { return GREETINGS.includes(text.toLowerCase().trim()); }
function isThanks(text) { return THANKS.some(w => text.toLowerCase().includes(w)); }
function isYes(text) { return YES_WORDS.some(w => text.toLowerCase().trim() === w || text.toLowerCase().includes(w)); }
function isNo(text) { return NO_WORDS.some(w => text.toLowerCase().trim() === w); }
function isComplex(text) { return COMPLEX_PATTERNS.some(p => p.test(text)); }

function genComplaintId() {
    complaintCounter++;
    const d = new Date();
    const date = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
    return `CA-${date}-${String(complaintCounter).padStart(4,'0')}`;
}

function determinePriority(text) {
    if (isFrustrated(text) || /harassment|ragging|threat/i.test(text)) return 'high';
    if (isUrgent(text) || isComplex(text)) return 'medium';
    return 'low';
}

// ===== MESSAGE RENDERING =====
function addUserMessage(text) {
    chatMessages.insertAdjacentHTML('beforeend', `
        <div class="message user-message fade-in">
            <div class="message-content"><p>${escapeHTML(text)}</p></div>
            <div class="message-timestamp">${getTime()}</div>
        </div>`);
    scrollToBottom();
}

function addBotMessage(html, extraClass) {
    chatMessages.insertAdjacentHTML('beforeend', `
        <div class="message bot-message fade-in ${extraClass||''}">
            <div class="message-content">${html}</div>
            <div class="message-timestamp">${getTime()}</div>
        </div>`);
    scrollToBottom();
}

function showTyping() { typingIndicator.style.display = 'block'; scrollToBottom(); }
function hideTyping() { typingIndicator.style.display = 'none'; }

// ===== CHIP / BUTTON HANDLERS =====
window.handleChipClick = function(text) { userInput.value = text; chatForm.dispatchEvent(new Event('submit')); };
window.openComplaintModal = function(cat) {
    if (cat) document.getElementById('modal-category').value = cat;
    if (state.context.problemDesc) document.getElementById('modal-desc').value = state.context.problemDesc;
    complaintModal.classList.add('active');
};
window.solvedAction = function() {
    addUserMessage("Yes, it's solved!");
    showTypingThenRespond(`<p>That's great to hear! 🎉 Glad I could help.</p>
        <p>If you ever need assistance again, just message me. Have an awesome day on campus! 😊</p>`);
    state.step = 'idle';
};
window.trackComplaints = function() { openSidebar(); };

// ===== COMPLAINT SYSTEM =====
function saveComplaint(complaint) {
    complaints.push(complaint);
    localStorage.setItem('campusComplaints', JSON.stringify(complaints));
    updateBadge();
}

function updateBadge() {
    const count = complaints.length;
    if (count > 0) { complaintBadge.textContent = count; complaintBadge.style.display = 'flex'; }
    else { complaintBadge.style.display = 'none'; }
}

function openSidebar() {
    renderSidebar();
    sidebar.classList.add('active');
    sidebarOverlay.classList.add('active');
}
function closeSidebar() {
    sidebar.classList.remove('active');
    sidebarOverlay.classList.remove('active');
}

function renderSidebar() {
    if (complaints.length === 0) {
        sidebarEmpty.style.display = 'flex';
        return;
    }
    sidebarEmpty.style.display = 'none';
    const html = complaints.slice().reverse().map(c => `
        <div class="sidebar-complaint ${c.priority}">
            <div class="sc-top">
                <span class="sc-id">${c.id}</span>
                <span class="sc-time">${c.timestamp}</span>
            </div>
            <div class="sc-desc">${escapeHTML(c.issue.substring(0,80))}${c.issue.length>80?'...':''}</div>
            <span class="sc-status">${c.status}</span>
        </div>`).join('');
    sidebarBody.innerHTML = html;
}

function submitComplaintFromModal() {
    const roll = document.getElementById('modal-roll').value.trim();
    const dept = document.getElementById('modal-dept').value.trim();
    const desc = document.getElementById('modal-desc').value.trim();
    const name = document.getElementById('modal-name').value.trim();
    const cat = document.getElementById('modal-category').value;

    if (!roll || !dept || !desc) {
        alert('Please fill in Roll Number, Department, and Problem Description.');
        return;
    }

    const complaint = {
        id: genComplaintId(),
        name: name || 'Anonymous',
        roll, dept,
        category: CATEGORIES[cat]?.label || cat,
        issue: desc,
        priority: determinePriority(desc),
        status: 'Submitted',
        timestamp: new Date().toLocaleString()
    };
    saveComplaint(complaint);
    complaintModal.classList.remove('active');
    // Clear form
    document.getElementById('modal-name').value = '';
    document.getElementById('modal-roll').value = '';
    document.getElementById('modal-dept').value = '';
    document.getElementById('modal-desc').value = '';

    // Show confirmation in chat
    const prClass = `priority-${complaint.priority}`;
    const prBadge = `<span class="priority-badge ${complaint.priority}">${complaint.priority}</span>`;
    addBotMessage(`
        <p>✅ Your complaint has been successfully submitted!</p>
        <div class="complaint-card ${prClass}">
            <div class="cc-header">
                <span class="cc-id">${complaint.id}</span>
                ${prBadge}
            </div>
            <div class="cc-row"><span class="cc-label">Category:</span><span class="cc-value">${complaint.category}</span></div>
            <div class="cc-row"><span class="cc-label">Student:</span><span class="cc-value">${complaint.name} (${complaint.roll})</span></div>
            <div class="cc-row"><span class="cc-label">Dept:</span><span class="cc-value">${complaint.dept}</span></div>
            <div class="cc-row"><span class="cc-label">Issue:</span><span class="cc-value">${escapeHTML(complaint.issue)}</span></div>
            <div class="cc-row"><span class="cc-label">Time:</span><span class="cc-value">${complaint.timestamp}</span></div>
        </div>
        <p>📧 Your complaint has been sent to the admin department. You will receive an update within <strong>24–48 hours</strong>.</p>
        <div class="inline-actions">
            <button class="inline-btn" onclick="trackComplaints()"><i class="fas fa-search"></i> Track Complaints</button>
        </div>`);
    state.step = 'idle';
    state.context = {};
}

// ===== SOLUTION TEMPLATES =====
const SOLUTIONS = {
    fees: {
        simple: `<p>Don't worry, fee issues are common and usually easy to fix! 🙂</p>
            <ul>
                <li><strong>Step 1:</strong> Log in to the college fee portal and check your transaction status.</li>
                <li><strong>Step 2:</strong> If it shows "Failed", wait 24–48 hours — the amount is auto-refunded to your bank.</li>
                <li><strong>Step 3:</strong> To download your fee receipt, go to <strong>Fee Portal → Payment History → Download</strong>.</li>
            </ul>
            <p><strong>Required:</strong> Payment screenshot, Bank statement (if needed).</p>`,
        suggestion: 'You may also need your fee receipt — want help downloading it?'
    },
    exams: {
        simple: `<p>Let me help you with your exam query! 📚</p>
            <ul>
                <li><strong>Step 1:</strong> Log in to the Student Portal → "Examinations" section.</li>
                <li><strong>Step 2:</strong> Select your semester to view results or download your hall ticket.</li>
                <li><strong>Step 3:</strong> For re-evaluation, fill the "Re-evaluation Form" within 7 days of result declaration.</li>
                <li><strong>Step 4:</strong> Pay the ₹500 re-evaluation fee online.</li>
            </ul>
            <p><strong>Contact:</strong> Exam Cell — examcell@college.edu | Block C</p>`,
        suggestion: 'Need help checking your attendance too?'
    },
    idcard: {
        simple: `<p>Lost your ID card? No worries — getting a replacement is quick! 👍</p>
            <ul>
                <li><strong>Step 1:</strong> Visit Admin Office portal → "ID Card Reissue" form.</li>
                <li><strong>Step 2:</strong> Upload a passport-size photo.</li>
                <li><strong>Step 3:</strong> Pay ₹200 replacement fee online.</li>
                <li><strong>Step 4:</strong> Collect your new card from Desk 4, Admin Block (3–5 working days).</li>
            </ul>
            <p><strong>Required:</strong> FIR copy (if stolen), passport photo.</p>`,
        suggestion: 'You may also want to update your library access — need help?'
    },
    login: {
        simple: `<p>Login issues? Let's fix that quickly! 💻</p>
            <ul>
                <li><strong>Step 1:</strong> Go to Portal Login → click "Forgot Password".</li>
                <li><strong>Step 2:</strong> Enter your registered college email to get a reset link.</li>
                <li><strong>Step 3:</strong> Try clearing browser cache or use a different browser.</li>
                <li><strong>Step 4:</strong> If account is locked, email <strong>it.support@college.edu</strong> with your Roll Number.</li>
            </ul>
            <p><strong>IT Helpdesk:</strong> Library basement, Mon–Sat 9AM–5PM</p>`,
        suggestion: null
    },
    hostel: {
        simple: `<p>Let me help with your accommodation/transport query! 🏠</p>
            <ul>
                <li><strong>Hostel:</strong> Log in to Hostel Management System → submit "Room Change Request" or "Complaint Ticket".</li>
                <li><strong>Bus Pass:</strong> Apply/renew via Transport Portal → print receipt → show to Coordinator (Block D).</li>
                <li><strong>Mess:</strong> Mess menu and complaints can be filed through the Hostel Portal.</li>
            </ul>
            <p><strong>Warden:</strong> warden@college.edu | Hostel Block A</p>`,
        suggestion: null
    },
    certificates: {
        simple: `<p>Getting certificates is straightforward! 📜</p>
            <ul>
                <li><strong>Step 1:</strong> Download the certificate request form from the college website.</li>
                <li><strong>Step 2:</strong> Get it signed by your HOD.</li>
                <li><strong>Step 3:</strong> Submit to Main Admin Office (Desk 2).</li>
            </ul>
            <p><strong>Timeframe:</strong> Usually issued within 48 hours.</p>
            <p><strong>Available:</strong> Bonafide, TC, Migration, Provisional Degree.</p>`,
        suggestion: null
    },
    attendance: {
        simple: `<p>Here's how to handle attendance issues! 📅</p>
            <ul>
                <li><strong>Step 1:</strong> Check your exact percentage on the Student Portal.</li>
                <li><strong>Step 2:</strong> If below 75%, download the "Condonation Form" from the portal.</li>
                <li><strong>Step 3:</strong> Get it signed by your HOD and Faculty Advisor.</li>
                <li><strong>Step 4:</strong> Submit with supporting documents (medical certificates etc.) to Academic Cell.</li>
            </ul>
            <p><strong>Academic Cell:</strong> examcell@college.edu | Block C, ext. 405</p>`,
        suggestion: 'Want to check your exam schedule too?'
    },
    grievance: {
        simple: `<p>We take grievances very seriously. Your identity will be kept <strong>strictly confidential</strong>. 🛡️</p>
            <ul>
                <li><strong>Step 1:</strong> Visit the official Anti-Ragging / Grievance Portal.</li>
                <li><strong>Step 2:</strong> Fill out the secure complaint form.</li>
                <li><strong>Alternative:</strong> Email <strong>grievance@college.edu</strong> directly.</li>
            </ul>
            <p>⚠️ <strong>Emergency?</strong> Call campus security at <strong>ext 100</strong> immediately.</p>`,
        suggestion: null
    },
    scholarship: {
        simple: `<p>Here's how to apply for scholarships! 🎓</p>
            <ul>
                <li><strong>Step 1:</strong> Check eligibility in Student Portal → "Scholarships" section.</li>
                <li><strong>Step 2:</strong> Prepare Income Certificate + previous semester marksheets.</li>
                <li><strong>Step 3:</strong> Submit application online before the deadline.</li>
            </ul>
            <p><strong>Financial Aid Office:</strong> Block B | Mon–Fri 10AM–4PM</p>`,
        suggestion: 'Need help downloading your fee receipt for the application?'
    }
};

// ===== MAIN AI LOGIC =====
function showTypingThenRespond(html, extraClass, delay) {
    showTyping();
    setTimeout(() => { hideTyping(); addBotMessage(html, extraClass); }, delay || (700 + Math.random()*800));
}

function processQuery(text) {
    const lower = text.toLowerCase().trim();
    state.history.push({ role: 'user', text, time: getTime() });

    // --- Handle multi-step states first ---
    if (state.step === 'asked_solve_or_escalate') {
        if (isYes(lower) || /solve|solved|haan/i.test(lower)) {
            state.step = 'idle';
            return `<p>That's great to hear! 🎉 Glad I could help. If you need anything else, just ask. Have a wonderful day! 😊</p>`;
        } else {
            state.step = 'idle';
            state.context.problemDesc = state.context.lastIssueText || '';
            const cat = state.category || 'other';
            setTimeout(() => openComplaintModal(cat), 500);
            return `<p>No worries! I'll open the complaint form for you right away. Just fill in your details and I'll raise it with admin. 🙂</p>`;
        }
    }

    if (state.step === 'follow_up_yes_no') {
        state.step = 'idle';
        if (isYes(lower)) {
            const cat = state.category;
            if (cat === 'fees') return `<p>You can reach the Accounts Office at <strong>accounts@college.edu</strong> or visit Block B, Ground Floor (10AM–4PM). 😊</p>`;
            if (cat === 'exams' || cat === 'attendance') return `<p>Contact the Exam Cell at <strong>examcell@college.edu</strong> or call ext. 405 (Block C). 😊</p>`;
            if (cat === 'hostel') return `<p>Chief Warden's office: Hostel Block A. Email: <strong>warden@college.edu</strong>. 😊</p>`;
            return `<p>Main helpdesk: <strong>helpdesk@college.edu</strong>. Let me know if you need anything else! 😊</p>`;
        }
        return `<p>Alright! Feel free to ask if you have any other questions. Have a great day! 😊</p>`;
    }

    // --- Greetings ---
    if (isGreeting(lower)) {
        return `<p>Hello there! 👋 How can I assist you with your campus needs today?</p>
            <p>You can ask me about fees, exams, ID cards, hostel, certificates, and more!</p>`;
    }

    // --- Thanks ---
    if (isThanks(lower)) {
        return `<p>You're very welcome! 😊 If you need help with anything else, just let me know. Have a great day on campus!</p>`;
    }

    // --- Frustration Detection ---
    if (isFrustrated(lower)) {
        const cat = classifyCategory(lower);
        state.category = cat;
        state.context.lastIssueText = text;
        state.context.problemDesc = text;
        return `<p>I'm really sorry you're going through this. I completely understand your frustration. 🙏</p>
            <p>Let me help you right away. I can <strong>raise a complaint</strong> to get admin support immediately.</p>
            <div class="inline-actions">
                <button class="inline-btn danger" onclick="openComplaintModal('${cat||'other'}')"><i class="fas fa-exclamation-circle"></i> Raise Complaint Now</button>
                <button class="inline-btn" onclick="handleChipClick('Tell me the steps instead')"><i class="fas fa-list"></i> Show Steps</button>
            </div>`;
    }

    // --- Classify Category ---
    const category = classifyCategory(lower);

    // --- Complex Issue Detection ---
    if (isComplex(lower)) {
        state.category = category || 'other';
        state.context.lastIssueText = text;
        state.context.problemDesc = text;
        const urgentClass = isUrgent(lower) ? 'urgent-pulse' : '';
        return `<p>I understand this is a serious issue that needs admin support. 🚨</p>
            <p>This doesn't seem like something that can be solved with simple steps — I recommend raising a formal complaint so the admin team can investigate.</p>
            <div class="inline-actions">
                <button class="inline-btn danger" onclick="openComplaintModal('${state.category}')"><i class="fas fa-file-alt"></i> Raise Complaint</button>
            </div>`;
    }

    // --- Simple Issue with Solution ---
    if (category && SOLUTIONS[category]) {
        state.category = category;
        state.context.lastIssueText = text;
        const sol = SOLUTIONS[category];
        const urgent = isUrgent(lower);
        let urgentNote = urgent ? `<p>⚡ <strong>I see this is urgent!</strong> I've prioritized my response for you.</p>` : '';
        let suggestionHtml = sol.suggestion ? `<p style="font-size:0.82rem;color:#94a3b8;margin-top:8px;">💡 ${sol.suggestion}</p>` : '';
        state.step = 'asked_solve_or_escalate';

        return `${urgentNote}${sol.simple}${suggestionHtml}
            <div class="inline-actions" style="margin-top:12px;">
                <button class="inline-btn success" onclick="solvedAction()"><i class="fas fa-check"></i> This solved it</button>
                <button class="inline-btn danger" onclick="openComplaintModal('${category}')"><i class="fas fa-exclamation-triangle"></i> Raise Complaint</button>
            </div>`;
    }

    // --- Vague / Unknown ---
    state.step = 'idle';
    return `<p>I'd love to help! 🤔 Could you tell me a bit more about your issue?</p>
        <p>I can assist with:</p>
        <ul class="chips-list">
            <li class="chip" onclick="handleChipClick('My fee payment failed')">💰 Fees</li>
            <li class="chip" onclick="handleChipClick('I lost my ID card')">🪪 ID Card</li>
            <li class="chip" onclick="handleChipClick('Check my exam result')">📝 Exams</li>
            <li class="chip" onclick="handleChipClick('Login not working')">💻 Login</li>
            <li class="chip" onclick="handleChipClick('Hostel room issue')">🏠 Hostel</li>
            <li class="chip" onclick="handleChipClick('Need bonafide certificate')">📜 Certificates</li>
            <li class="chip" onclick="handleChipClick('Attendance shortage')">📅 Attendance</li>
            <li class="chip" onclick="handleChipClick('Scholarship info')">🎓 Scholarship</li>
        </ul>
        <p class="small-text">Just type or tap what you need help with!</p>`;
}

// ===== EVENT LISTENERS =====
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = userInput.value.trim();
    if (!text) return;
    addUserMessage(text);
    userInput.value = '';
    showTyping();
    const delay = Math.min(700 + Math.random() * 900, 1800);
    setTimeout(() => {
        hideTyping();
        const response = processQuery(text);
        addBotMessage(response, isUrgent(text) ? 'urgent-pulse' : '');
    }, delay);
});

// Sidebar controls
document.getElementById('track-btn').addEventListener('click', openSidebar);
document.getElementById('close-sidebar-btn').addEventListener('click', closeSidebar);
sidebarOverlay.addEventListener('click', closeSidebar);

// Modal controls
document.getElementById('modal-cancel-btn').addEventListener('click', () => complaintModal.classList.remove('active'));
document.getElementById('modal-submit-btn').addEventListener('click', submitComplaintFromModal);
complaintModal.addEventListener('click', (e) => { if (e.target === complaintModal) complaintModal.classList.remove('active'); });

// Clear chat
document.getElementById('clear-btn').addEventListener('click', () => {
    state = { step: 'idle', category: null, context: {}, history: [] };
    chatMessages.innerHTML = '';
    showWelcome();
});

// ===== WELCOME MESSAGE =====
function showWelcome() {
    addBotMessage(`
        <p>Hello there! 👋 I'm <strong>CampusAssist AI</strong>, your friendly campus assistant.</p>
        <p>I can help you with administrative issues — just describe your problem, even in short phrases or Hinglish!</p>
        <ul class="chips-list">
            <li class="chip" onclick="handleChipClick('My fee payment failed')">💰 Fee Issues</li>
            <li class="chip" onclick="handleChipClick('I lost my ID card')">🪪 ID Card</li>
            <li class="chip" onclick="handleChipClick('Result discrepancy')">📝 Exam Results</li>
            <li class="chip" onclick="handleChipClick('Need bonafide certificate')">📜 Certificates</li>
            <li class="chip" onclick="handleChipClick('Login not working')">💻 Portal Login</li>
            <li class="chip" onclick="handleChipClick('Hostel room issue')">🏠 Hostel</li>
        </ul>
        <p class="small-text">How can I assist you today? 🙂</p>
    `);
}

// ===== INIT =====
window.addEventListener('DOMContentLoaded', () => {
    showWelcome();
    updateBadge();
    userInput.focus();
});
