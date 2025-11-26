// API Configuration
// For local testing: http://localhost:3000/api
// For VM deployment: /api (nginx proxy)
// For Docker: /api
const API_URL = 'http://localhost:3000/api';

// DOM Elements
const registrationForm = document.getElementById('registrationForm');
const messageDiv = document.getElementById('message');
const studentListDiv = document.getElementById('studentList');

// Form submission handler
registrationForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('name').value.trim(),
        email: document.getElementById('email').value.trim(),
        rollNumber: document.getElementById('rollNumber').value.trim(),
        department: document.getElementById('department').value
    };
    
    try {
        const response = await fetch(`${API_URL}/students`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage('✅ Student registered successfully!', 'success');
            registrationForm.reset();
            loadStudents();
        } else {
            showMessage('❌ ' + (data.error || 'Registration failed'), 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('❌ Error connecting to server. Make sure backend is running!', 'error');
    }
});

// Load and display students
async function loadStudents() {
    try {
        const response = await fetch(`${API_URL}/students`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch students');
        }
        
        const students = await response.json();
        
        if (students.length === 0) {
            studentListDiv.innerHTML = '<p class="no-students">No students registered yet. Be the first!</p>';
            return;
        }
        
        studentListDiv.innerHTML = students.map(student => `
            <div class="student">
                <div class="student-name">${escapeHtml(student.name)}</div>
                <div class="student-details">
                    📧 ${escapeHtml(student.email)}<br>
                    🏢 ${escapeHtml(student.department)}
                </div>
                <span class="student-roll">${escapeHtml(student.roll_number)}</span>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error loading students:', error);
        studentListDiv.innerHTML = '<p class="loading">Error loading students. Check if backend server is running.</p>';
    }
}

// Show message to user
function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.style.display = 'block';
    
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}

// Prevent XSS attacks
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Load students when page loads
document.addEventListener('DOMContentLoaded', () => {
    loadStudents();
});