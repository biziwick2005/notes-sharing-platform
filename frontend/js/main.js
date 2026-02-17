// frontend/js/main.js
const API_URL = '/api';
let currentUser = null;

document.addEventListener('DOMContentLoaded', function() {
    console.log('App initializing...');
    checkAuth();
    loadPage('home');
    setupNavigation();
    setupEventListeners();
    document.addEventListener('click', handleGlobalClick);
});

// Global click handler for ALL dynamic buttons
function handleGlobalClick(e) {
    console.log('Click detected:', e.target);
    
    // View note button
    const viewNoteBtn = e.target.closest('[data-view-note]');
    if (viewNoteBtn) {
        e.preventDefault();
        e.stopPropagation();
        const noteId = viewNoteBtn.getAttribute('data-view-note');
        console.log('View note clicked:', noteId);
        if (noteId) viewNote(noteId);
        return;
    }
    
    // Download note button
    const downloadNoteBtn = e.target.closest('[data-download-note]');
    if (downloadNoteBtn) {
        e.preventDefault();
        e.stopPropagation();
        const noteId = downloadNoteBtn.getAttribute('data-download-note');
        console.log('Download note clicked:', noteId);
        if (noteId) downloadNote(noteId);
        return;
    }
    
    // Bookmark note button
    const bookmarkNoteBtn = e.target.closest('[data-bookmark-note]');
    if (bookmarkNoteBtn) {
        e.preventDefault();
        e.stopPropagation();
        const noteId = bookmarkNoteBtn.getAttribute('data-bookmark-note');
        console.log('Bookmark note clicked:', noteId);
        if (noteId) bookmarkNote(noteId);
        return;
    }
    
    // Rate note button
    const rateNoteBtn = e.target.closest('[data-rate-note]');
    if (rateNoteBtn) {
        e.preventDefault();
        e.stopPropagation();
        const noteId = rateNoteBtn.getAttribute('data-rate-note');
        console.log('Rate note clicked:', noteId);
        if (noteId) showRatingModal(noteId);
        return;
    }
    
    // Pagination link
    const pageLink = e.target.closest('[data-page]');
    if (pageLink) {
        e.preventDefault();
        e.stopPropagation();
        const page = pageLink.getAttribute('data-page');
        console.log('Page link clicked:', page);
        if (page) loadNotes(parseInt(page));
        return;
    }
    
    // Rating star
    const ratingStar = e.target.closest('.star-rating');
    if (ratingStar) {
        e.preventDefault();
        e.stopPropagation();
        const rating = ratingStar.getAttribute('data-rating');
        console.log('Rating star clicked:', rating);
        if (rating) setRating(parseInt(rating));
        return;
    }
    
    // Submit rating button
    const submitRatingBtn = e.target.closest('#submitRatingBtn');
    if (submitRatingBtn) {
        e.preventDefault();
        e.stopPropagation();
        const noteId = submitRatingBtn.getAttribute('data-note-id');
        console.log('Submit rating clicked for note:', noteId);
        if (noteId) submitRating(noteId);
        return;
    }
    
    // Post comment button
    const postCommentBtn = e.target.closest('#postCommentBtn');
    if (postCommentBtn) {
        e.preventDefault();
        e.stopPropagation();
        const noteId = postCommentBtn.getAttribute('data-note-id');
        console.log('Post comment clicked for note:', noteId);
        if (noteId) addComment(noteId);
        return;
    }
}

// Navigation setup
function setupNavigation() {
    // Main navigation
    document.getElementById('homeLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('home');
    });
    
    document.getElementById('navHome')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('home');
    });
    
    document.getElementById('navBrowse')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('browse');
    });
    
    document.getElementById('navUpload')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('upload');
    });
    
    // Auth buttons
    document.getElementById('loginBtn')?.addEventListener('click', (e) => {
        e.preventDefault();
        showLoginModal();
    });
    
    document.getElementById('registerBtn')?.addEventListener('click', (e) => {
        e.preventDefault();
        showRegisterModal();
    });
    
    // User menu
    document.getElementById('profileLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('profile');
    });
    
    document.getElementById('bookmarksLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('bookmarks');
    });
    
    document.getElementById('myNotesLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('myNotes');
    });
    
    document.getElementById('logoutLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        logout();
    });
    
    // Footer navigation
    document.getElementById('footerHome')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('home');
    });
    
    document.getElementById('footerBrowse')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('browse');
    });
    
    document.getElementById('footerUpload')?.addEventListener('click', (e) => {
        e.preventDefault();
        loadPage('upload');
    });
    
    document.getElementById('footerAbout')?.addEventListener('click', (e) => {
        e.preventDefault();
        showNotification('About Us page coming soon!', 'info');
    });
    
    document.getElementById('footerContact')?.addEventListener('click', (e) => {
        e.preventDefault();
        showNotification('Contact page coming soon!', 'info');
    });
    
    document.getElementById('footerHelp')?.addEventListener('click', (e) => {
        e.preventDefault();
        showNotification('Help Center coming soon!', 'info');
    });
    
    document.getElementById('footerFAQ')?.addEventListener('click', (e) => {
        e.preventDefault();
        showNotification('FAQ page coming soon!', 'info');
    });
    
    document.getElementById('footerPrivacy')?.addEventListener('click', (e) => {
        e.preventDefault();
        showNotification('Privacy Policy coming soon!', 'info');
    });
    
    document.getElementById('footerTerms')?.addEventListener('click', (e) => {
        e.preventDefault();
        showNotification('Terms of Service coming soon!', 'info');
    });
    
    document.getElementById('footerReport')?.addEventListener('click', (e) => {
        e.preventDefault();
        if (currentUser) {
            showNotification('Please use the report button on individual notes', 'info');
        } else {
            showLoginModal();
        }
    });
    
    // Newsletter subscription
    document.getElementById('subscribeBtn')?.addEventListener('click', (e) => {
        e.preventDefault();
        const email = document.getElementById('newsletterEmail')?.value;
        if (email && email.includes('@')) {
            showNotification('Thank you for subscribing!', 'success');
            document.getElementById('newsletterEmail').value = '';
        } else {
            showNotification('Please enter a valid email address', 'warning');
        }
    });
}

// Form event listeners
function setupEventListeners() {
    document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
    document.getElementById('registerForm')?.addEventListener('submit', handleRegister);
}

// Check authentication
async function checkAuth() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const response = await fetch(`${API_URL}/auth/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                currentUser = await response.json();
                updateUIForAuth();
                console.log('User authenticated:', currentUser.username);
            } else {
                localStorage.removeItem('token');
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            localStorage.removeItem('token');
        }
    }
}

// Update UI for authenticated user
function updateUIForAuth() {
    const authButtons = document.getElementById('authButtons');
    const userMenu = document.getElementById('userMenu');
    const userName = document.getElementById('userName');
    
    if (authButtons) authButtons.classList.add('d-none');
    if (userMenu) userMenu.classList.remove('d-none');
    if (userName) userName.textContent = currentUser?.full_name || currentUser?.username || 'User';
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail')?.value;
    const password = document.getElementById('loginPassword')?.value;
    
    if (!email || !password) {
        showNotification('Please enter email and password', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateUIForAuth();
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
            if (modal) modal.hide();
            
            document.getElementById('loginForm').reset();
            showNotification('Login successful!', 'success');
            loadPage('home');
        } else {
            showNotification(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showNotification('Network error - please check connection', 'error');
    }
}

// Handle registration
async function handleRegister(e) {
    e.preventDefault();
    
    const userData = {
        username: document.getElementById('regUsername')?.value,
        email: document.getElementById('regEmail')?.value,
        password: document.getElementById('regPassword')?.value,
        full_name: document.getElementById('regFullName')?.value,
        college: document.getElementById('regCollege')?.value,
        course: document.getElementById('regCourse')?.value,
        year: document.getElementById('regYear')?.value
    };
    
    if (!userData.username || !userData.email || !userData.password) {
        showNotification('Username, email and password are required', 'error');
        return;
    }
    
    if (userData.password.length < 6) {
        showNotification('Password must be at least 6 characters', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateUIForAuth();
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('registerModal'));
            if (modal) modal.hide();
            
            document.getElementById('registerForm').reset();
            showNotification('Registration successful!', 'success');
            loadPage('home');
        } else {
            showNotification(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showNotification('Network error - please check connection', 'error');
    }
}

// Logout
function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    document.getElementById('authButtons')?.classList.remove('d-none');
    document.getElementById('userMenu')?.classList.add('d-none');
    showNotification('Logged out successfully', 'success');
    loadPage('home');
}

// Show modals
function showLoginModal() {
    const modal = new bootstrap.Modal(document.getElementById('loginModal'));
    modal.show();
}

function showRegisterModal() {
    const modal = new bootstrap.Modal(document.getElementById('registerModal'));
    modal.show();
}

// Show notification
function showNotification(message, type = 'info') {
    const toastEl = document.getElementById('notificationToast');
    if (!toastEl) return;
    
    const toast = new bootstrap.Toast(toastEl);
    const toastBody = toastEl.querySelector('.toast-body');
    if (toastBody) {
        toastBody.textContent = message;
        toastBody.className = `toast-body text-${type === 'error' ? 'danger' : type}`;
    }
    toast.show();
}

// Load page
async function loadPage(page) {
    const mainContent = document.getElementById('mainContent');
    if (!mainContent) return;
    
    mainContent.innerHTML = '<div class="text-center py-5"><div class="spinner-border text-primary" role="status"></div><p class="mt-2">Loading...</p></div>';
    
    try {
        switch(page) {
            case 'home': await loadHomePage(mainContent); break;
            case 'browse': await loadBrowsePage(mainContent); break;
            case 'upload': await loadUploadPage(mainContent); break;
            case 'profile': await loadProfilePage(mainContent); break;
            case 'bookmarks': await loadBookmarksPage(mainContent); break;
            case 'myNotes': await loadMyNotesPage(mainContent); break;
            default: await loadHomePage(mainContent);
        }
    } catch (error) {
        console.error('Error loading page:', error);
        mainContent.innerHTML = '<div class="alert alert-danger">Error loading page. Please refresh.</div>';
    }
}

// Load home page
async function loadHomePage(container) {
    container.innerHTML = `
        <div class="row">
            <div class="col-12 text-center mb-5">
                <h1 class="display-4">Welcome to NotesShare</h1>
                <p class="lead">Share and discover study materials from students worldwide</p>
                ${!currentUser ? '<button class="btn btn-primary btn-lg" id="getStartedBtn">Get Started</button>' : ''}
            </div>
        </div>
        
        <div class="row mb-4">
            <div class="col-md-4">
                <div class="card text-center h-100">
                    <div class="card-body">
                        <i class="fas fa-upload fa-3x text-primary mb-3"></i>
                        <h5 class="card-title">Upload Notes</h5>
                        <p class="card-text">Share your study materials with fellow students</p>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card text-center h-100">
                    <div class="card-body">
                        <i class="fas fa-search fa-3x text-primary mb-3"></i>
                        <h5 class="card-title">Discover Content</h5>
                        <p class="card-text">Find notes for your courses and subjects</p>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card text-center h-100">
                    <div class="card-body">
                        <i class="fas fa-star fa-3x text-primary mb-3"></i>
                        <h5 class="card-title">Rate & Review</h5>
                        <p class="card-text">Help others find quality study materials</p>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="row mt-5">
            <div class="col-12">
                <h3>Recent Notes</h3>
                <div id="recentNotes" class="row"><div class="col-12 text-center"><div class="spinner-border text-primary"></div></div></div>
            </div>
        </div>
    `;
    
    document.getElementById('getStartedBtn')?.addEventListener('click', showRegisterModal);
    await loadRecentNotes();
}

// Load recent notes
async function loadRecentNotes() {
    const recentNotesDiv = document.getElementById('recentNotes');
    if (!recentNotesDiv) return;
    
    try {
        const response = await fetch(`${API_URL}/notes?page=1&limit=3`);
        const data = await response.json();
        
        if (data.success && data.notes?.length) {
            recentNotesDiv.innerHTML = data.notes.map(note => `
                <div class="col-md-4 mb-4">
                    <div class="card h-100">
                        <div class="card-body">
                            <h5 class="card-title">${escapeHtml(note.title)}</h5>
                            <p class="card-text">${escapeHtml(note.description) || 'No description'}</p>
                            <p class="card-text">
                                <small>
                                    <i class="fas fa-user"></i> ${escapeHtml(note.full_name || note.username)}<br>
                                    <i class="fas fa-book"></i> ${escapeHtml(note.subject_name)}<br>
                                    <i class="fas fa-download"></i> ${note.download_count} downloads
                                </small>
                            </p>
                        </div>
                        <div class="card-footer">
                            <button class="btn btn-primary btn-sm w-100 view-note-btn" data-view-note="${note.id}">
                                <i class="fas fa-eye"></i> View Note
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            recentNotesDiv.innerHTML = '<div class="col-12 text-center">No notes available</div>';
        }
    } catch (error) {
        console.error('Failed to load recent notes:', error);
        recentNotesDiv.innerHTML = '<div class="col-12 text-center text-danger">Failed to load notes</div>';
    }
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Load browse page
async function loadBrowsePage(container) {
    container.innerHTML = `
        <div class="row">
            <div class="col-md-3">
                <div class="card">
                    <div class="card-body">
                        <h5 class="card-title">Filters</h5>
                        <form id="filterForm">
                            <div class="mb-3">
                                <label class="form-label">Subject</label>
                                <select class="form-control" id="filterSubject">
                                    <option value="">All Subjects</option>
                                </select>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">College</label>
                                <input type="text" class="form-control" id="filterCollege" placeholder="Enter college name">
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Sort By</label>
                                <select class="form-control" id="filterSort">
                                    <option value="recent">Most Recent</option>
                                    <option value="popular">Most Downloaded</option>
                                    <option value="rated">Highest Rated</option>
                                </select>
                            </div>
                            <button type="submit" class="btn btn-primary w-100">Apply Filters</button>
                        </form>
                    </div>
                </div>
            </div>
            
            <div class="col-md-9">
                <div class="row mb-3">
                    <div class="col">
                        <input type="text" class="form-control" id="searchInput" placeholder="Search notes...">
                    </div>
                </div>
                <div id="notesList" class="row">
                    <div class="col-12 text-center">
                        <div class="spinner-border text-primary"></div>
                    </div>
                </div>
                <div id="pagination" class="d-flex justify-content-center mt-4"></div>
            </div>
        </div>
    `;
    
    await loadSubjects();
    setupBrowseListeners();
    await loadNotes();
}

// Load subjects
async function loadSubjects() {
    try {
        const response = await fetch(`${API_URL}/subjects`);
        const subjects = await response.json();
        
        // Populate filter subject dropdown
        const filterSubject = document.getElementById('filterSubject');
        if (filterSubject) {
            subjects.forEach(subject => {
                const option = document.createElement('option');
                option.value = subject.id;
                option.textContent = subject.name;
                filterSubject.appendChild(option);
            });
        }
        
        // Populate upload subject dropdown
        const uploadSubject = document.getElementById('noteSubject');
        if (uploadSubject) {
            subjects.forEach(subject => {
                const option = document.createElement('option');
                option.value = subject.id;
                option.textContent = subject.name;
                uploadSubject.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Failed to load subjects:', error);
    }
}

// Setup browse listeners
function setupBrowseListeners() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(() => loadNotes(), 500));
    }
    
    const filterForm = document.getElementById('filterForm');
    if (filterForm) {
        filterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            loadNotes();
        });
    }
}

// Load notes
async function loadNotes(page = 1) {
    const notesList = document.getElementById('notesList');
    if (!notesList) return;
    
    const search = document.getElementById('searchInput')?.value;
    const subject = document.getElementById('filterSubject')?.value;
    const college = document.getElementById('filterCollege')?.value;
    const sort = document.getElementById('filterSort')?.value;
    
    let url = `${API_URL}/notes?page=${page}&limit=9`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (subject) url += `&subject_id=${subject}`;
    if (college) url += `&college=${encodeURIComponent(college)}`;
    if (sort) url += `&sort=${sort}`;
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            displayNotes(data.notes);
            displayPagination(data.pagination, page);
        } else {
            notesList.innerHTML = '<div class="col-12 text-center text-danger">Failed to load notes</div>';
        }
    } catch (error) {
        console.error('Failed to load notes:', error);
        notesList.innerHTML = '<div class="col-12 text-center text-danger">Failed to load notes</div>';
    }
}

// Display notes
function displayNotes(notes) {
    const notesList = document.getElementById('notesList');
    if (!notesList) return;
    
    if (!notes?.length) {
        notesList.innerHTML = '<div class="col-12 text-center">No notes found</div>';
        return;
    }
    
    notesList.innerHTML = notes.map(note => `
        <div class="col-md-4 mb-4">
            <div class="card h-100">
                <div class="card-body">
                    <h5 class="card-title">${escapeHtml(note.title)}</h5>
                    <p class="card-text">${escapeHtml(note.description) || 'No description'}</p>
                    <p class="card-text">
                        <small>
                            <i class="fas fa-user"></i> ${escapeHtml(note.full_name || note.username)}<br>
                            <i class="fas fa-book"></i> ${escapeHtml(note.subject_name)}<br>
                            <i class="fas fa-download"></i> ${note.download_count} downloads<br>
                            <i class="fas fa-star text-warning"></i> ${note.avg_rating || '0'}/5
                        </small>
                    </p>
                </div>
                <div class="card-footer">
                    <button class="btn btn-primary btn-sm w-100 view-note-btn" data-view-note="${note.id}">
                        <i class="fas fa-eye"></i> View Note
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Display pagination
function displayPagination(pagination, currentPage) {
    const paginationDiv = document.getElementById('pagination');
    if (!paginationDiv) return;
    
    if (!pagination || pagination.totalPages <= 1) {
        paginationDiv.innerHTML = '';
        return;
    }
    
    let html = '<ul class="pagination">';
    
    if (currentPage > 1) {
        html += `<li class="page-item">
            <a class="page-link" href="#" data-page="${currentPage - 1}">
                <i class="fas fa-chevron-left"></i> Previous
            </a>
        </li>`;
    }
    
    for (let i = 1; i <= pagination.totalPages; i++) {
        if (i === currentPage) {
            html += `<li class="page-item active"><span class="page-link">${i}</span></li>`;
        } else {
            html += `<li class="page-item">
                <a class="page-link" href="#" data-page="${i}">${i}</a>
            </li>`;
        }
    }
    
    if (currentPage < pagination.totalPages) {
        html += `<li class="page-item">
            <a class="page-link" href="#" data-page="${currentPage + 1}">
                Next <i class="fas fa-chevron-right"></i>
            </a>
        </li>`;
    }
    
    html += '</ul>';
    paginationDiv.innerHTML = html;
}

// View note
async function viewNote(noteId) {
    console.log('Viewing note:', noteId);
    
    try {
        const response = await fetch(`${API_URL}/notes/${noteId}`);
        const data = await response.json();
        
        if (data.success) {
            showNoteModal(data.note);
        } else {
            showNotification('Failed to load note details', 'error');
        }
    } catch (error) {
        console.error('Failed to load note details:', error);
        showNotification('Failed to load note details', 'error');
    }
}

// Show note modal
function showNoteModal(note) {
    console.log('Showing note modal:', note);
    
    // Remove existing modal if any
    const existingModal = document.getElementById('noteModal');
    if (existingModal) existingModal.remove();
    
    const modalHtml = `
        <div class="modal fade" id="noteModal" tabindex="-1" aria-hidden="true">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">${escapeHtml(note.title)}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <div class="row">
                            <div class="col-12">
                                <p><strong>Description:</strong> ${escapeHtml(note.description) || 'No description'}</p>
                                <p><strong>Subject:</strong> ${escapeHtml(note.subject_name)}</p>
                                <p><strong>Chapter:</strong> ${escapeHtml(note.chapter) || 'N/A'}</p>
                                <p><strong>Semester:</strong> ${note.semester || 'N/A'}</p>
                                <p><strong>Uploaded by:</strong> ${escapeHtml(note.full_name || note.username)}</p>
                                <p><strong>College:</strong> ${escapeHtml(note.college) || 'N/A'}</p>
                                <p><strong>Downloads:</strong> ${note.download_count}</p>
                                <p><strong>Views:</strong> ${note.view_count}</p>
                                <div class="rating mb-3">
                                    <strong>Rating:</strong> 
                                    ${generateStars(note.avg_rating)} 
                                    (${note.rating_count || 0} ratings)
                                </div>
                            </div>
                        </div>
                        
                        <hr>
                        
                        <div class="action-buttons mb-3">
                            <h6>Quick Actions</h6>
                            <div class="d-flex gap-2 flex-wrap">
                                <button class="btn btn-primary" data-download-note="${note.id}">
                                    <i class="fas fa-download"></i> Download
                                </button>
                                ${currentUser ? `
                                    <button class="btn btn-outline-primary" data-bookmark-note="${note.id}">
                                        <i class="fas fa-bookmark"></i> Bookmark
                                    </button>
                                    <button class="btn btn-outline-warning" data-rate-note="${note.id}">
                                        <i class="fas fa-star"></i> Rate
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                        
                        <hr>
                        
                        <h6>Comments</h6>
                        <div id="commentsSection" class="mb-3">
                            ${note.comments?.length ? note.comments.map(c => `
                                <div class="comment">
                                    <strong>${escapeHtml(c.full_name || c.username)}</strong>
                                    <p class="mb-1">${escapeHtml(c.comment)}</p>
                                    <small class="text-muted">${new Date(c.created_at).toLocaleString()}</small>
                                </div>
                            `).join('') : '<p class="text-muted">No comments yet</p>'}
                        </div>
                        
                        ${currentUser ? `
                            <div class="mt-3">
                                <textarea class="form-control" id="commentText" rows="2" placeholder="Add a comment..."></textarea>
                                <button class="btn btn-primary mt-2" id="postCommentBtn" data-note-id="${note.id}">
                                    <i class="fas fa-paper-plane"></i> Post Comment
                                </button>
                            </div>
                        ` : '<p class="text-muted"><a href="#" onclick="showLoginModal(); return false;">Login</a> to add comments</p>'}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    const modal = new bootstrap.Modal(document.getElementById('noteModal'));
    modal.show();
}

// Generate stars
function generateStars(rating) {
    if (!rating) return 'Not rated';
    const num = parseFloat(rating);
    let stars = '';
    for (let i = 0; i < Math.floor(num); i++) stars += '<i class="fas fa-star text-warning"></i>';
    if (num % 1 >= 0.5) stars += '<i class="fas fa-star-half-alt text-warning"></i>';
    return stars || 'No ratings';
}

// Download note
function downloadNote(noteId) {
    console.log('Downloading note:', noteId);
    window.location.href = `${API_URL}/notes/${noteId}/download`;
}

// Bookmark note
async function bookmarkNote(noteId) {
    console.log('Bookmarking note:', noteId);
    
    if (!currentUser) {
        showLoginModal();
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/notes/${noteId}/bookmark`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('Note bookmarked successfully!', 'success');
        } else {
            showNotification(data.message || 'Failed to bookmark note', 'error');
        }
    } catch (error) {
        console.error('Bookmark error:', error);
        showNotification('Failed to bookmark note', 'error');
    }
}

// Add comment
async function addComment(noteId) {
    console.log('Adding comment to note:', noteId);
    
    const comment = document.getElementById('commentText')?.value;
    if (!comment?.trim()) {
        showNotification('Please enter a comment', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/notes/${noteId}/comments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ comment })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('Comment added successfully!', 'success');
            document.getElementById('commentText').value = '';
            // Refresh note to show new comment
            viewNote(noteId);
        } else {
            showNotification(data.message || 'Failed to add comment', 'error');
        }
    } catch (error) {
        console.error('Comment error:', error);
        showNotification('Failed to add comment', 'error');
    }
}

// Show rating modal
function showRatingModal(noteId) {
    console.log('Showing rating modal for note:', noteId);
    
    if (!currentUser) {
        showLoginModal();
        return;
    }
    
    // Remove existing modal if any
    const existingModal = document.getElementById('ratingModal');
    if (existingModal) existingModal.remove();
    
    const modalHtml = `
        <div class="modal fade" id="ratingModal" tabindex="-1" aria-hidden="true">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Rate this Note</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body">
                        <form id="ratingForm">
                            <div class="mb-3">
                                <label class="form-label">Rating</label>
                                <div class="rating-stars">
                                    ${[1,2,3,4,5].map(i => 
                                        `<i class="far fa-star star-rating" data-rating="${i}" style="cursor: pointer; font-size: 24px; margin-right: 5px;"></i>`
                                    ).join('')}
                                </div>
                                <input type="hidden" id="selectedRating" value="0">
                            </div>
                            <div class="mb-3">
                                <label for="reviewText" class="form-label">Review (Optional)</label>
                                <textarea class="form-control" id="reviewText" rows="3"></textarea>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" id="submitRatingBtn" data-note-id="${noteId}">
                            <i class="fas fa-star"></i> Submit Rating
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    new bootstrap.Modal(document.getElementById('ratingModal')).show();
}

// Set rating
function setRating(rating) {
    console.log('Setting rating:', rating);
    
    const selectedRating = document.getElementById('selectedRating');
    if (selectedRating) selectedRating.value = rating;
    
    document.querySelectorAll('.star-rating').forEach((star, index) => {
        if (index < rating) {
            star.className = 'fas fa-star text-warning star-rating';
        } else {
            star.className = 'far fa-star star-rating';
        }
    });
}

// Submit rating
async function submitRating(noteId) {
    console.log('Submitting rating for note:', noteId);
    
    const rating = document.getElementById('selectedRating')?.value;
    const review = document.getElementById('reviewText')?.value;
    
    if (!rating || rating === '0') {
        showNotification('Please select a rating', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/notes/${noteId}/rate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ rating: parseInt(rating), review })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showNotification('Rating submitted successfully!', 'success');
            bootstrap.Modal.getInstance(document.getElementById('ratingModal')).hide();
            // Refresh note to show new rating
            viewNote(noteId);
        } else {
            showNotification(data.message || 'Failed to submit rating', 'error');
        }
    } catch (error) {
        console.error('Rating submission error:', error);
        showNotification('Failed to submit rating', 'error');
    }
}

// Load upload page
async function loadUploadPage(container) {
    if (!currentUser) {
        showNotification('Please login to upload notes', 'warning');
        loadPage('home');
        return;
    }
    
    container.innerHTML = `
        <div class="row justify-content-center">
            <div class="col-md-8">
                <div class="card">
                    <div class="card-header">
                        <h4 class="mb-0">Upload Notes</h4>
                    </div>
                    <div class="card-body">
                        <form id="uploadForm" enctype="multipart/form-data">
                            <div class="mb-3">
                                <label for="noteTitle" class="form-label">Title *</label>
                                <input type="text" class="form-control" id="noteTitle" required>
                            </div>
                            <div class="mb-3">
                                <label for="noteDescription" class="form-label">Description</label>
                                <textarea class="form-control" id="noteDescription" rows="3"></textarea>
                            </div>
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label for="noteSubject" class="form-label">Subject *</label>
                                    <select class="form-control" id="noteSubject" required>
                                        <option value="">Select Subject</option>
                                    </select>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label for="noteChapter" class="form-label">Chapter/Unit</label>
                                    <input type="text" class="form-control" id="noteChapter">
                                </div>
                            </div>
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label for="noteSemester" class="form-label">Semester/Year</label>
                                    <select class="form-control" id="noteSemester">
                                        <option value="">Select</option>
                                        <option value="1">Semester 1</option>
                                        <option value="2">Semester 2</option>
                                        <option value="3">Semester 3</option>
                                        <option value="4">Semester 4</option>
                                        <option value="5">Semester 5</option>
                                        <option value="6">Semester 6</option>
                                        <option value="7">Semester 7</option>
                                        <option value="8">Semester 8</option>
                                    </select>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label for="noteTags" class="form-label">Tags (comma separated)</label>
                                    <input type="text" class="form-control" id="noteTags" placeholder="e.g., DBMS, OS, Exam-Prep">
                                </div>
                            </div>
                            <div class="mb-3">
                                <label for="noteFile" class="form-label">File * (PDF, DOCX, PPT, Images)</label>
                                <input type="file" class="form-control" id="noteFile" accept=".pdf,.docx,.ppt,.pptx,.jpg,.jpeg,.png" required>
                                <small class="text-muted">Max file size: 50MB</small>
                            </div>
                            <div class="mb-3">
                                <div class="form-check">
                                    <input class="form-check-input" type="checkbox" id="agreeTerms" required>
                                    <label class="form-check-label" for="agreeTerms">
                                        I confirm that this content is my own work
                                    </label>
                                </div>
                            </div>
                            <button type="submit" class="btn btn-primary w-100">
                                <i class="fas fa-upload"></i> Upload Notes
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    await loadSubjects();
    document.getElementById('uploadForm')?.addEventListener('submit', handleUpload);
}

// Handle upload
async function handleUpload(e) {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('title', document.getElementById('noteTitle').value);
    formData.append('description', document.getElementById('noteDescription').value);
    formData.append('subject_id', document.getElementById('noteSubject').value);
    formData.append('chapter', document.getElementById('noteChapter').value);
    formData.append('semester', document.getElementById('noteSemester').value);
    formData.append('tags', document.getElementById('noteTags').value);
    formData.append('file', document.getElementById('noteFile').files[0]);
    
    try {
        const response = await fetch(`${API_URL}/notes`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('Notes uploaded successfully!', 'success');
            document.getElementById('uploadForm').reset();
            loadPage('myNotes');
        } else {
            showNotification(data.message || 'Upload failed', 'error');
        }
    } catch (error) {
        console.error('Upload failed:', error);
        showNotification('Upload failed. Please try again.', 'error');
    }
}

// Load profile page
async function loadProfilePage(container) {
    if (!currentUser) {
        loadPage('home');
        return;
    }
    
    container.innerHTML = `
        <div class="row">
            <div class="col-md-4">
                <div class="card">
                    <div class="card-body text-center">
                        <i class="fas fa-user-circle fa-5x text-primary mb-3"></i>
                        <h4>${escapeHtml(currentUser.full_name) || 'Not set'}</h4>
                        <p class="text-muted">@${escapeHtml(currentUser.username)}</p>
                        <p>${escapeHtml(currentUser.college) || 'College not set'}</p>
                        <p>${currentUser.course ? `${escapeHtml(currentUser.course)} - Year ${currentUser.year}` : 'Course not set'}</p>
                    </div>
                </div>
            </div>
            <div class="col-md-8">
                <div class="card">
                    <div class="card-header">
                        <h5 class="mb-0">Edit Profile</h5>
                    </div>
                    <div class="card-body">
                        <form id="profileForm">
                            <div class="mb-3">
                                <label for="editFullName" class="form-label">Full Name</label>
                                <input type="text" class="form-control" id="editFullName" value="${escapeHtml(currentUser.full_name) || ''}">
                            </div>
                            <div class="mb-3">
                                <label for="editCollege" class="form-label">College/University</label>
                                <input type="text" class="form-control" id="editCollege" value="${escapeHtml(currentUser.college) || ''}">
                            </div>
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label for="editCourse" class="form-label">Course</label>
                                    <input type="text" class="form-control" id="editCourse" value="${escapeHtml(currentUser.course) || ''}">
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label for="editYear" class="form-label">Year</label>
                                    <select class="form-control" id="editYear">
                                        <option value="1" ${currentUser.year == 1 ? 'selected' : ''}>1st Year</option>
                                        <option value="2" ${currentUser.year == 2 ? 'selected' : ''}>2nd Year</option>
                                        <option value="3" ${currentUser.year == 3 ? 'selected' : ''}>3rd Year</option>
                                        <option value="4" ${currentUser.year == 4 ? 'selected' : ''}>4th Year</option>
                                    </select>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label for="editBio" class="form-label">Bio</label>
                                <textarea class="form-control" id="editBio" rows="3">${escapeHtml(currentUser.bio) || ''}</textarea>
                            </div>
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save"></i> Update Profile
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('profileForm')?.addEventListener('submit', updateProfile);
}

// Update profile
async function updateProfile(e) {
    e.preventDefault();
    
    const profileData = {
        full_name: document.getElementById('editFullName')?.value,
        college: document.getElementById('editCollege')?.value,
        course: document.getElementById('editCourse')?.value,
        year: document.getElementById('editYear')?.value,
        bio: document.getElementById('editBio')?.value
    };
    
    try {
        const response = await fetch(`${API_URL}/auth/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(profileData)
        });
        
        if (response.ok) {
            showNotification('Profile updated successfully!', 'success');
            currentUser = { ...currentUser, ...profileData };
            loadPage('profile');
        } else {
            const data = await response.json();
            showNotification(data.message || 'Failed to update profile', 'error');
        }
    } catch (error) {
        console.error('Profile update error:', error);
        showNotification('Failed to update profile', 'error');
    }
}

// Load bookmarks page
async function loadBookmarksPage(container) {
    if (!currentUser) {
        loadPage('home');
        return;
    }
    
    container.innerHTML = `
        <h3 class="mb-4">My Bookmarks</h3>
        <div id="bookmarksList" class="row">
            <div class="col-12 text-center">
                <div class="spinner-border text-primary"></div>
            </div>
        </div>
    `;
    
    await fetchBookmarks();
}

// Fetch bookmarks
async function fetchBookmarks() {
    const bookmarksList = document.getElementById('bookmarksList');
    if (!bookmarksList) return;
    
    try {
        const response = await fetch(`${API_URL}/notes/bookmarks/all`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const bookmarks = data.bookmarks;
            if (!bookmarks?.length) {
                bookmarksList.innerHTML = '<div class="col-12 text-center">No bookmarks yet</div>';
                return;
            }
            
            bookmarksList.innerHTML = bookmarks.map(note => `
                <div class="col-md-4 mb-4">
                    <div class="card">
                        <div class="card-body">
                            <h5 class="card-title">${escapeHtml(note.title)}</h5>
                            <p class="card-text">${escapeHtml(note.subject_name)}</p>
                            <p class="card-text">
                                <small>
                                    <i class="fas fa-user"></i> ${escapeHtml(note.full_name)}<br>
                                    <i class="fas fa-download"></i> ${note.download_count} downloads
                                </small>
                            </p>
                        </div>
                        <div class="card-footer">
                            <button class="btn btn-primary btn-sm w-100 view-note-btn" data-view-note="${note.id}">
                                <i class="fas fa-eye"></i> View Note
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Failed to load bookmarks:', error);
        bookmarksList.innerHTML = '<div class="col-12 text-center text-danger">Failed to load bookmarks</div>';
    }
}

// Load my notes page
async function loadMyNotesPage(container) {
    if (!currentUser) {
        loadPage('home');
        return;
    }
    
    container.innerHTML = `
        <h3 class="mb-4">My Notes</h3>
        <div id="myNotesList" class="row">
            <div class="col-12 text-center">
                <div class="spinner-border text-primary"></div>
            </div>
        </div>
    `;
    
    await fetchMyNotes();
}

// Fetch my notes
async function fetchMyNotes() {
    const myNotesList = document.getElementById('myNotesList');
    if (!myNotesList) return;
    
    try {
        const response = await fetch(`${API_URL}/notes?user_id=${currentUser.id}`);
        const data = await response.json();
        
        if (data.success) {
            const notes = data.notes;
            if (!notes?.length) {
                myNotesList.innerHTML = `
                    <div class="col-12 text-center">
                        <p class="mb-3">You haven't uploaded any notes yet.</p>
                        <button class="btn btn-primary" onclick="loadPage('upload')">
                            <i class="fas fa-upload"></i> Upload Your First Note
                        </button>
                    </div>
                `;
                return;
            }
            
            myNotesList.innerHTML = notes.map(note => `
                <div class="col-md-4 mb-4">
                    <div class="card">
                        <div class="card-body">
                            <h5 class="card-title">${escapeHtml(note.title)}</h5>
                            <p class="card-text">${escapeHtml(note.subject_name)}</p>
                            <p class="card-text">
                                <small>
                                    <i class="fas fa-download"></i> ${note.download_count} downloads<br>
                                    <i class="fas fa-star"></i> ${note.avg_rating || '0'}/5<br>
                                    <i class="fas fa-eye"></i> ${note.view_count} views
                                </small>
                            </p>
                            <span class="badge ${note.is_verified ? 'bg-success' : 'bg-warning'}">
                                ${note.is_verified ? 'Verified' : 'Pending'}
                            </span>
                        </div>
                        <div class="card-footer">
                            <button class="btn btn-primary btn-sm w-100 view-note-btn" data-view-note="${note.id}">
                                <i class="fas fa-eye"></i> View Details
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Failed to load my notes:', error);
        myNotesList.innerHTML = '<div class="col-12 text-center text-danger">Failed to load your notes</div>';
    }
}

// Debounce
function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
}

// Global functions
window.showRatingModal = showRatingModal;
window.setRating = setRating;
window.submitRating = submitRating;
window.addComment = addComment;
window.loadPage = loadPage;
window.showLoginModal = showLoginModal;
window.showRegisterModal = showRegisterModal;
window.logout = logout;
window.viewNote = viewNote;
window.downloadNote = downloadNote;
window.bookmarkNote = bookmarkNote;




// Load PWA functionality
const pwaScript = document.createElement('script');
pwaScript.src = '/js/pwa.js';
document.body.appendChild(pwaScript);