// DOM Elements
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const typingIndicator = document.getElementById('typing-indicator');

// State
let userAttempts = 0;
let lastIssueCategory = null;

// User Data Simulation
const userData = {
    name: "Student",
    id: "STU2026",
    type: "Student"
};

// Auto-scroll to bottom
function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Add User Message to Chat
function addUserMessage(text) {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const msgHTML = `
        <div class="message user-message">
            <div class="message-content">
                <p>${escapeHTML(text)}</p>
            </div>
            <div class="message-timestamp">${time}</div>
        </div>
    `;
    chatMessages.insertAdjacentHTML('beforeend', msgHTML);
    scrollToBottom();
}

// Format the Bot Response strictly based on the prompt's formatting requirements
function formatBotResponse(issue, steps, docs, time, escalate) {
    let html = '<div class="structured-response">';
    
    if (issue) html += `<div class="sr-section issue"><div class="sr-title">🔍 Issue Understanding</div><div class="sr-content">${issue}</div></div>`;
    if (steps) html += `<div class="sr-section solution"><div class="sr-title">✅ Solution Steps</div><div class="sr-content">${steps}</div></div>`;
    if (docs) html += `<div class="sr-section docs"><div class="sr-title">📄 Required Documents</div><div class="sr-content">${docs}</div></div>`;
    if (time) html += `<div class="sr-section time"><div class="sr-title">⏱️ Expected Time</div><div class="sr-content">${time}</div></div>`;
    if (escalate) html += `<div class="sr-section escalate"><div class="sr-title">🚨 Escalation</div><div class="sr-content">${escalate}</div></div>`;
    
    html += '</div>';
    return html;
}

// Add Bot Message to Chat
function addBotMessage(htmlContent) {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const msgHTML = `
        <div class="message bot-message">
            <div class="message-avatar">
                <img src="https://api.dicebear.com/7.x/bottts/svg?seed=AdminBot&backgroundColor=6366f1" alt="AI">
            </div>
            <div class="message-content">
                ${htmlContent}
            </div>
            <div class="message-timestamp">${time}</div>
        </div>
    `;
    chatMessages.insertAdjacentHTML('beforeend', msgHTML);
    scrollToBottom();
}

// Handle quick action chips
window.handleChipClick = function(text) {
    userInput.value = text;
    chatForm.dispatchEvent(new Event('submit'));
};

// Simple utility to escape HTML and prevent XSS
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Simulate AI Processing Logic
function processQuery(query) {
    const lowerQuery = query.toLowerCase();
    
    // Check if user is frustrated
    const frustratedKeywords = ['angry', 'frustrated', 'stupid', 'not working', 'terrible', 'worst', 'help me now'];
    const isFrustrated = frustratedKeywords.some(keyword => lowerQuery.includes(keyword));

    // Escalation Logic Check
    if (isFrustrated || userAttempts >= 2) {
        userAttempts = 0; // Reset
        return formatBotResponse(
            "High Priority / Unresolved Issue Detected",
            "It seems we need human intervention to resolve this effectively. I am escalating this immediately.",
            "None",
            "A representative will contact you within 2 hours.",
            "Please contact the Main Admin Office at <strong>admin@institution.edu</strong> or call <strong>+1-800-ADMIN-00</strong>. Mention code: ESC-8829."
        );
    }

    // Logic Branches
    if (lowerQuery.includes('result') || lowerQuery.includes('exam') || lowerQuery.includes('marks')) {
        lastIssueCategory = 'exam';
        userAttempts++;
        return formatBotResponse(
            "Exam/Result Issue - You are inquiring about your academic results or exam portal access.",
            `<ul>
                <li>Log in to the Student Portal (portal.institution.edu).</li>
                <li>Navigate to "Academics" > "Examinations".</li>
                <li>Click on "View Results" and select the current semester.</li>
                <li>If the page is blank, clear your browser cache and try again.</li>
             </ul>`,
            "Enrollment Number / Student ID",
            "Immediate via portal. If missing, 24-48 hours for DB sync.",
            "If results are still not visible after 48 hours, contact the Exam Cell at <em>examcell@institution.edu</em>."
        );
    } 
    else if (lowerQuery.includes('fee') || lowerQuery.includes('pay') || lowerQuery.includes('refund')) {
        lastIssueCategory = 'finance';
        userAttempts = 0; // Successful match
        return formatBotResponse(
            "Finance Issue - Query regarding fee payments, receipts, or refund process.",
            `<ul>
                <li>For payments: Go to "Finance" > "Pay Fees" on the portal.</li>
                <li>For refunds: Download the 'Refund Request Form' from the resources section.</li>
                <li>Fill it completely and submit it to the Accounts department online.</li>
             </ul>`,
            "Fee Receipt, ID Card, Bank Details (for refund)",
            "Payment update: 2 hours. Refund processing: 7-10 business days.",
            "For payment failures with deducted amount, email <em>accounts@institution.edu</em> with the transaction ID."
        );
    }
    else if (lowerQuery.includes('id card') || lowerQuery.includes('id') || lowerQuery.includes('badge')) {
        lastIssueCategory = 'admin';
        userAttempts = 0;
        return formatBotResponse(
            "Document Issue - Request for a new or replacement ID card.",
            `<ul>
                <li>File an FIR online if the card is lost (mandatory for replacements).</li>
                <li>Fill out the 'ID Card Replacement Form' on the admin portal.</li>
                <li>Pay the replacement fee of $15 via the payment gateway.</li>
                <li>Collect the new card from the Admin Block, Desk 4.</li>
             </ul>`,
            "Copy of FIR (if lost), Digital Passport Photo, Payment Receipt",
            "3-5 working days after form submission.",
            "None needed unless urgent exam access is required. In that case, visit Admin Block directly for a temporary slip."
        );
    }
    else if (lowerQuery.includes('hostel') || lowerQuery.includes('room') || lowerQuery.includes('mess')) {
        lastIssueCategory = 'hostel';
        userAttempts = 0;
        return formatBotResponse(
            "Accommodation Issue - Query regarding hostel allocation or room change.",
            `<ul>
                <li>Submit a formal 'Room Change Request' through the Hostel Management System.</li>
                <li>Select your preferred block and provide a valid reason.</li>
                <li>Wait for the Warden's approval notification.</li>
             </ul>`,
            "Current Allotment Letter",
            "Subject to availability, typically processed within 1 week.",
            "If urgent (e.g., medical reasons), visit the Chief Warden's office directly during working hours."
        );
    }
    else {
        userAttempts++;
        // Generic / Unknown Fallback
        return formatBotResponse(
            "Unclassified Query - I need more specific details to categorize your issue.",
            "Could you please specify if this is related to Exams, Fees, Hostel, or Documents?",
            "N/A",
            "N/A",
            "Please confirm with the admin office directly if I am unable to understand your request."
        );
    }
}

// Handle Form Submission
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = userInput.value.trim();
    
    if (!text) return;
    
    // Add user message
    addUserMessage(text);
    
    // Clear input
    userInput.value = '';
    
    // Show typing indicator
    typingIndicator.style.display = 'block';
    scrollToBottom();
    
    // Simulate network delay based on text length
    const delay = Math.min(1000 + Math.random() * 1000, 2500);
    
    setTimeout(() => {
        // Hide typing indicator
        typingIndicator.style.display = 'none';
        
        // Process and show bot response
        const responseHTML = processQuery(text);
        addBotMessage(responseHTML);
        
    }, delay);
});

// Initialize with input focus
window.addEventListener('DOMContentLoaded', () => {
    userInput.focus();
});
