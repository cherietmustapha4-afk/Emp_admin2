// Admin credentials
let ADMIN_EMAIL = "admin@example.com";
let ADMIN_PASSWORD = "admin123";

// State
let currentAdminLoggedIn = false;
let chatWithEmployeeId = null;
let chatWithEmployeeName = null;
let chatMessagesListener = null;
let employeePhotos = [];

// DOM Elements
document.addEventListener('DOMContentLoaded', () => {
    initializeElements();
    loadDarkModePreference();
    setupEventListeners();
});

function initializeElements() {
    // Login elements
    document.getElementById('adminLoginBtn').addEventListener('click', adminLogin);
    document.getElementById('showEmployeeLoginBtn').addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = 'employee.html';
    });
    
    // Language buttons
    document.querySelectorAll('.language-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.language-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentLanguage = btn.dataset.lang;
            updateUIText();
        });
    });
}

function setupEventListeners() {
    // Dashboard buttons
    document.getElementById('toggleDarkModeBtn').addEventListener('click', toggleDarkMode);
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('changePasswordBtn').addEventListener('click', changeAdminPassword);
    document.getElementById('addDepartmentBtn').addEventListener('click', addDepartment);
    document.getElementById('addOrUpdateEmployeeBtn').addEventListener('click', addOrUpdateEmployee);
    
    // Filters
    document.getElementById('leaveStatusFilter').addEventListener('change', loadLeaveRequests);
    document.getElementById('employeeStatusFilter').addEventListener('change', loadEmployees);
    document.getElementById('searchEmployee').addEventListener('input', loadEmployees);
    
    // Chat
    document.getElementById('closeChatBtn').addEventListener('click', closeChat);
    document.getElementById('minimizeChatBtn').addEventListener('click', minimizeChat);
    document.getElementById('sendMessageBtn').addEventListener('click', sendMessage);
    document.getElementById('chatInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
    document.getElementById('attachFileBtn').addEventListener('click', () => {
        document.getElementById('chatFileInput').click();
    });
    document.getElementById('chatFileInput').addEventListener('change', handleFileSelect);
    document.getElementById('adminChatBtn').addEventListener('click', () => {
        alert(currentLanguage === 'en' ? 'Please select an employee from the list to chat with' : 'Veuillez sélectionner un employé dans la liste pour discuter');
    });
    
    // Photo upload
    document.getElementById('addPhotoBtn').addEventListener('click', () => {
        document.getElementById('photoInput').click();
    });
    
    document.getElementById('photoInput').addEventListener('change', handlePhotoSelect);
}

// Admin Login
function adminLogin() {
    const email = document.getElementById('adminEmail').value;
    const password = document.getElementById('adminPassword').value;
    const errorDiv = document.getElementById('adminLoginError');
    
    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
        currentAdminLoggedIn = true;
        document.getElementById('loginPage').classList.remove('active');
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('adminDashboard').classList.remove('hidden');
        loadInitialData();
    } else {
        errorDiv.style.display = 'block';
        errorDiv.textContent = currentLanguage === 'en' ? 'Invalid email or password' : 'Email ou mot de passe invalide';
    }
}

// Load initial data
function loadInitialData() {
    loadEmployees();
    loadLeaveRequests();
    loadDepartments();
    loadStatistics();
    loadDataRequests();
    loadAdminNotifications();
}

// Change admin password
function changeAdminPassword() {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const errorDiv = document.getElementById('passwordError');
    const successDiv = document.getElementById('passwordSuccess');
    
    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';
    
    if (!currentPassword || !newPassword) {
        showError(errorDiv, currentLanguage === 'en' ? 'Please fill all fields' : 'Veuillez remplir tous les champs');
        return;
    }
    
    if (currentPassword !== ADMIN_PASSWORD) {
        showError(errorDiv, currentLanguage === 'en' ? 'Current password is incorrect' : 'Mot de passe actuel incorrect');
        return;
    }
    
    if (newPassword.length < 6) {
        showError(errorDiv, currentLanguage === 'en' ? 'Password must be at least 6 characters' : 'Le mot de passe doit contenir au moins 6 caractères');
        return;
    }
    
    ADMIN_PASSWORD = newPassword;
    showSuccess(successDiv, currentLanguage === 'en' ? 'Password changed successfully' : 'Mot de passe modifié avec succès');
    document.getElementById('currentPassword').value = '';
    document.getElementById('newPassword').value = '';
}

// Load statistics
async function loadStatistics() {
    try {
        const employeeSnapshot = await firebase.database().ref('employees').once('value');
        const leaveSnapshot = await firebase.database().ref('leaveRequests').once('value');
        
        let totalEmployees = 0;
        let activeEmployees = 0;
        let todayAttendance = 0;
        let pendingLeaves = 0;
        
        const today = new Date().toDateString();
        
        if (employeeSnapshot.exists()) {
            employeeSnapshot.forEach(child => {
                const emp = child.val();
                totalEmployees++;
                if (emp.isActive) activeEmployees++;
                
                if (emp.attendance) {
                    emp.attendance.forEach(record => {
                        const recordDate = new Date(record.timestamp).toDateString();
                        if (record.type === 'check-in' && recordDate === today) {
                            todayAttendance++;
                        }
                    });
                }
            });
        }
        
        if (leaveSnapshot.exists()) {
            leaveSnapshot.forEach(child => {
                const leave = child.val();
                if (leave.status === 'pending') pendingLeaves++;
            });
        }
        
        document.getElementById('totalEmployeesStat').textContent = totalEmployees;
        document.getElementById('activeEmployeesStat').textContent = activeEmployees;
        document.getElementById('todayAttendanceStat').textContent = todayAttendance;
        document.getElementById('pendingLeavesStat').textContent = pendingLeaves;
        document.getElementById('employeeCount').textContent = totalEmployees;
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// Load departments
async function loadDepartments() {
    const departmentList = document.getElementById('departmentList');
    const positionSelect = document.getElementById('empPosition');
    positionSelect.innerHTML = `<option value="">${currentLanguage === 'en' ? 'Select Position' : 'Sélectionner un poste'}</option>`;
    
    try {
        const snapshot = await firebase.database().ref('departments').once('value');
        departmentList.innerHTML = '';
        
        if (snapshot.exists()) {
            snapshot.forEach(child => {
                const deptName = child.val().name;
                const deptId = child.key;
                
                const li = document.createElement('li');
                li.style.display = 'flex';
                li.style.justifyContent = 'space-between';
                li.style.alignItems = 'center';
                li.style.padding = '0.5rem';
                li.style.borderBottom = '1px solid var(--border-color)';
                li.innerHTML = `
                    <span>${deptName}</span>
                    <button class="btn btn-sm btn-danger" onclick="deleteDepartment('${deptId}')">${t('delete')}</button>
                `;
                departmentList.appendChild(li);
                
                const option = document.createElement('option');
                option.value = deptName;
                option.textContent = deptName;
                positionSelect.appendChild(option);
            });
        } else {
            departmentList.innerHTML = `<li>${currentLanguage === 'en' ? 'No positions' : 'Aucun poste'}</li>`;
        }
    } catch (error) {
        console.error('Error loading departments:', error);
    }
}

// Add department
async function addDepartment() {
    const deptName = document.getElementById('newDepartment').value;
    const errorDiv = document.getElementById('departmentError');
    const successDiv = document.getElementById('departmentSuccess');
    
    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';
    
    if (!deptName) {
        showError(errorDiv, currentLanguage === 'en' ? 'Please enter position name' : 'Veuillez entrer le nom du poste');
        return;
    }
    
    try {
        const snapshot = await firebase.database().ref('departments').once('value');
        let deptExists = false;
        
        if (snapshot.exists()) {
            snapshot.forEach(child => {
                if (child.val().name === deptName) deptExists = true;
            });
        }
        
        if (deptExists) {
            showError(errorDiv, currentLanguage === 'en' ? 'Position already exists' : 'Ce poste existe déjà');
            return;
        }
        
        const deptId = Date.now().toString();
        await firebase.database().ref(`departments/${deptId}`).set({ name: deptName });
        
        showSuccess(successDiv, currentLanguage === 'en' ? 'Position added successfully' : 'Poste ajouté avec succès');
        document.getElementById('newDepartment').value = '';
        loadDepartments();
    } catch (error) {
        console.error('Error adding department:', error);
        showError(errorDiv, currentLanguage === 'en' ? 'Error adding position' : 'Erreur lors de l\'ajout du poste');
    }
}

// Delete department
async function deleteDepartment(deptId) {
    if (!confirm(t('confirmDelete'))) return;
    
    try {
        await firebase.database().ref(`departments/${deptId}`).remove();
        loadDepartments();
    } catch (error) {
        console.error('Error deleting department:', error);
        alert(currentLanguage === 'en' ? 'Error deleting position' : 'Erreur lors de la suppression du poste');
    }
}

// Handle photo selection
function handlePhotoSelect(event) {
    const files = Array.from(event.target.files);
    
    if (files.length + employeePhotos.length > 4) {
        alert(currentLanguage === 'en' ? 'Maximum 4 photos allowed' : 'Maximum 4 photos autorisées');
        return;
    }
    
    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            employeePhotos.push({
                file: file,
                preview: e.target.result,
                uploaded: false
            });
            updatePhotoGrid();
        };
        reader.readAsDataURL(file);
    });
}

// Update photo grid
function updatePhotoGrid() {
    const grid = document.getElementById('photoGrid');
    grid.innerHTML = '';
    
    employeePhotos.forEach((photo, index) => {
        const photoItem = document.createElement('div');
        photoItem.className = 'employee-photo-item';
        photoItem.innerHTML = `
            <img src="${photo.preview}" alt="Employee photo">
            <button class="remove-photo" onclick="removePhoto(${index})">&times;</button>
        `;
        grid.appendChild(photoItem);
    });
    
    if (employeePhotos.length < 4) {
        const addBtn = document.createElement('div');
        addBtn.className = 'add-photo-btn';
        addBtn.id = 'addPhotoBtn';
        addBtn.innerHTML = '<span>+</span>';
        addBtn.addEventListener('click', () => document.getElementById('photoInput').click());
        grid.appendChild(addBtn);
    }
}

// Remove photo
function removePhoto(index) {
    employeePhotos.splice(index, 1);
    updatePhotoGrid();
}

// Upload photos to ImgBB
async function uploadPhotos() {
    const urls = [];
    const progressBar = document.getElementById('photoUploadProgressBar');
    const progressDiv = document.getElementById('photoUploadProgress');
    
    progressDiv.style.display = 'block';
    
    for (let i = 0; i < employeePhotos.length; i++) {
        const photo = employeePhotos[i];
        if (photo.uploaded) {
            urls.push(photo.url);
            continue;
        }
        
        const formData = new FormData();
        formData.append('image', photo.file);
        
        try {
            const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            
            if (data.success) {
                photo.uploaded = true;
                photo.url = data.data.url;
                urls.push(data.data.url);
            }
            
            progressBar.style.width = `${((i + 1) / employeePhotos.length) * 100}%`;
        } catch (error) {
            console.error('Error uploading photo:', error);
        }
    }
    
    setTimeout(() => {
        progressDiv.style.display = 'none';
        progressBar.style.width = '0%';
    }, 1000);
    
    return urls;
}

// Add or update employee
async function addOrUpdateEmployee() {
    const empId = document.getElementById('empId').value;
    const name = document.getElementById('empName').value;
    const email = document.getElementById('empEmail').value;
    const password = document.getElementById('empPassword').value;
    const position = document.getElementById('empPosition').value;
    const phone = document.getElementById('empPhone').value;
    const leaveLimit = parseInt(document.getElementById('empLeaveLimit').value) || 21;
    const errorDiv = document.getElementById('formError');
    const successDiv = document.getElementById('formSuccess');
    
    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';
    
    if (!name || !email || !password || !position || !phone) {
        showError(errorDiv, currentLanguage === 'en' ? 'Please fill all fields' : 'Veuillez remplir tous les champs');
        return;
    }
    
    try {
        // Check if email exists
        if (!empId) {
            const snapshot = await firebase.database().ref('employees').once('value');
            let emailExists = false;
            
            if (snapshot.exists()) {
                snapshot.forEach(child => {
                    if (child.val().email === email) emailExists = true;
                });
            }
            
            if (emailExists) {
                showError(errorDiv, currentLanguage === 'en' ? 'Email already exists' : 'Cet email existe déjà');
                return;
            }
        }
        
        // Upload photos
        const photoURLs = await uploadPhotos();
        
        const employeeId = empId || Date.now().toString();
        const employeeData = {
            name,
            email,
            password,
            position,
            phone,
            isActive: true,
            attendance: [],
            leaveLimit,
            usedLeaves: 0,
            photos: photoURLs,
            createdAt: new Date().toISOString()
        };
        
        // If updating, preserve existing data
        if (empId) {
            const snapshot = await firebase.database().ref(`employees/${empId}`).once('value');
            if (snapshot.exists()) {
                const existing = snapshot.val();
                employeeData.attendance = existing.attendance || [];
                employeeData.usedLeaves = existing.usedLeaves || 0;
                employeeData.photos = [...(existing.photos || []), ...photoURLs].slice(0, 4);
            }
        }
        
        await firebase.database().ref('employees/' + employeeId).set(employeeData);
        
        showSuccess(successDiv, empId ? 
            (currentLanguage === 'en' ? 'Employee updated successfully' : 'Employé mis à jour avec succès') :
            (currentLanguage === 'en' ? 'Employee added successfully' : 'Employé ajouté avec succès')
        );
        
        clearForm();
        loadEmployees();
        loadStatistics();
        employeePhotos = [];
        updatePhotoGrid();
    } catch (error) {
        console.error('Error saving employee:', error);
        showError(errorDiv, currentLanguage === 'en' ? 'Error saving employee' : 'Erreur lors de l\'enregistrement');
    }
}

// Edit employee
async function editEmployee(empId) {
    try {
        const snapshot = await firebase.database().ref(`employees/${empId}`).once('value');
        if (snapshot.exists()) {
            const emp = snapshot.val();
            
            document.getElementById('empId').value = empId;
            document.getElementById('empName').value = emp.name;
            document.getElementById('empEmail').value = emp.email;
            document.getElementById('empPassword').value = emp.password;
            document.getElementById('empPosition').value = emp.position;
            document.getElementById('empPhone').value = emp.phone;
            document.getElementById('empLeaveLimit').value = emp.leaveLimit || 21;
            
            // Load photos
            if (emp.photos) {
                employeePhotos = emp.photos.map(url => ({
                    url,
                    preview: url,
                    uploaded: true
                }));
                updatePhotoGrid();
            }
        }
    } catch (error) {
        console.error('Error editing employee:', error);
        alert(currentLanguage === 'en' ? 'Error loading employee data' : 'Erreur lors du chargement des données');
    }
}

// Delete employee
async function deleteEmployee(empId) {
    if (!confirm(t('confirmDelete'))) return;
    
    try {
        await firebase.database().ref(`employees/${empId}`).remove();
        loadEmployees();
        loadStatistics();
    } catch (error) {
        console.error('Error deleting employee:', error);
        alert(currentLanguage === 'en' ? 'Error deleting employee' : 'Erreur lors de la suppression');
    }
}

// Toggle employee status
async function toggleEmployeeStatus(empId, isActive) {
    try {
        await firebase.database().ref(`employees/${empId}`).update({ isActive: !isActive });
        loadEmployees();
        loadStatistics();
    } catch (error) {
        console.error('Error toggling status:', error);
        alert(currentLanguage === 'en' ? 'Error updating status' : 'Erreur lors de la mise à jour');
    }
}

// Load employees
async function loadEmployees() {
    const employeeList = document.getElementById('employeeList');
    employeeList.innerHTML = '<div class="loading" style="margin: 2rem auto;"></div>';
    
    try {
        const snapshot = await firebase.database().ref('employees').once('value');
        const filter = document.getElementById('employeeStatusFilter').value;
        const searchQuery = document.getElementById('searchEmployee').value.toLowerCase();
        
        employeeList.innerHTML = '';
        let count = 0;
        
        if (snapshot.exists()) {
            snapshot.forEach(child => {
                const emp = child.val();
                const empId = child.key;
                
                if ((filter === 'all' || (filter === 'active' && emp.isActive) || (filter === 'inactive' && !emp.isActive)) &&
                    (emp.name.toLowerCase().includes(searchQuery) || emp.email.toLowerCase().includes(searchQuery))) {
                    count++;
                    
                    const card = document.createElement('div');
                    card.className = 'employee-card';
                    
                    const mainPhoto = emp.photos && emp.photos.length > 0 ? emp.photos[0] : 'https://via.placeholder.com/60';
                    
                    card.innerHTML = `
                        <img src="${mainPhoto}" alt="${emp.name}" class="employee-avatar">
                        <div class="employee-info">
                            <h4>${emp.name}</h4>
                            <p>${emp.position}</p>
                            <p>${emp.email}</p>
                            <p>${t('status')}: ${emp.isActive ? t('active') : t('inactive')}</p>
                            <p>${t('photos')}: ${emp.photos ? emp.photos.length : 0}/4</p>
                        </div>
                        <div class="employee-actions">
                            <button class="btn btn-sm btn-warning" onclick="editEmployee('${empId}')">${t('edit')}</button>
                            <button class="btn btn-sm btn-danger" onclick="deleteEmployee('${empId}')">${t('delete')}</button>
                            <button class="btn btn-sm ${emp.isActive ? 'btn-danger' : 'btn-success'}" 
                                    onclick="toggleEmployeeStatus('${empId}', ${emp.isActive})">
                                ${emp.isActive ? t('inactive') : t('active')}
                            </button>
                            <button class="btn btn-sm btn-primary" onclick="showReport('${empId}')">${t('report')}</button>
                            <button class="btn btn-sm btn-primary" onclick="openChat('${empId}', '${emp.name}')">💬</button>
                        </div>
                    `;
                    
                    employeeList.appendChild(card);
                }
            });
        }
        
        if (count === 0) {
            employeeList.innerHTML = `<p class="text-center">${currentLanguage === 'en' ? 'No employees found' : 'Aucun employé trouvé'}</p>`;
        }
    } catch (error) {
        console.error('Error loading employees:', error);
        employeeList.innerHTML = `<p class="alert alert-error">${t('error')}</p>`;
    }
}

// Load leave requests
async function loadLeaveRequests() {
    const leaveRequestsList = document.getElementById('leaveRequestsList');
    leaveRequestsList.innerHTML = '<div class="loading" style="margin: 2rem auto;"></div>';
    
    try {
        const snapshot = await firebase.database().ref('leaveRequests').once('value');
        const filter = document.getElementById('leaveStatusFilter').value;
        
        leaveRequestsList.innerHTML = '';
        let hasLeaves = false;
        
        if (snapshot.exists()) {
            snapshot.forEach(child => {
                const leave = child.val();
                const leaveId = child.key;
                
                if (filter === 'all' || leave.status === filter) {
                    hasLeaves = true;
                    
                    const card = document.createElement('div');
                    card.className = 'leave-card';
                    
                    let statusClass = '';
                    let statusText = '';
                    
                    if (leave.status === 'pending') {
                        statusClass = 'status-pending';
                        statusText = t('pending');
                    } else if (leave.status === 'approved') {
                        statusClass = 'status-approved';
                        statusText = t('approved');
                    } else {
                        statusClass = 'status-rejected';
                        statusText = t('rejected');
                    }
                    
                    card.innerHTML = `
                        <div class="leave-header">
                            <h4>${leave.employeeName}</h4>
                            <span class="leave-status ${statusClass}">${statusText}</span>
                        </div>
                        <p><strong>${t('leaveType')}:</strong> ${t(leave.type)}</p>
                        <p><strong>${t('leaveStart')}:</strong> ${new Date(leave.startDate).toLocaleDateString()}</p>
                        <p><strong>${t('leaveEnd')}:</strong> ${new Date(leave.endDate).toLocaleDateString()}</p>
                        <p><strong>${t('leaveDays')}:</strong> ${leave.days}</p>
                        <p><strong>${t('leaveReason')}:</strong> ${leave.reason}</p>
                    `;
                    
                    if (leave.medicalDocs && leave.medicalDocs.length > 0) {
                        card.innerHTML += `
                            <p><strong>${t('medicalDocs')}:</strong></p>
                            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                                ${leave.medicalDocs.map(doc => `
                                    <a href="${doc}" target="_blank" class="btn btn-sm btn-primary">📄 ${t('view')}</a>
                                `).join('')}
                            </div>
                        `;
                    }
                    
                    if (leave.status === 'pending') {
                        const actionsDiv = document.createElement('div');
                        actionsDiv.style.display = 'flex';
                        actionsDiv.style.gap = '0.5rem';
                        actionsDiv.style.marginTop = '1rem';
                        
                        const approveBtn = document.createElement('button');
                        approveBtn.className = 'btn btn-success';
                        approveBtn.textContent = t('approve');
                        approveBtn.onclick = () => updateLeaveStatus(leaveId, 'approved', leave);
                        
                        const rejectBtn = document.createElement('button');
                        rejectBtn.className = 'btn btn-danger';
                        rejectBtn.textContent = t('reject');
                        rejectBtn.onclick = () => updateLeaveStatus(leaveId, 'rejected', leave);
                        
                        actionsDiv.appendChild(approveBtn);
                        actionsDiv.appendChild(rejectBtn);
                        card.appendChild(actionsDiv);
                    }
                    
                    leaveRequestsList.appendChild(card);
                }
            });
        }
        
        if (!hasLeaves) {
            leaveRequestsList.innerHTML = `<p class="text-center">${currentLanguage === 'en' ? 'No leave requests' : 'Aucune demande de congé'}</p>`;
        }
    } catch (error) {
        console.error('Error loading leave requests:', error);
        leaveRequestsList.innerHTML = `<p class="alert alert-error">${t('error')}</p>`;
    }
}

// Update leave status
async function updateLeaveStatus(leaveId, status, leave) {
    const note = prompt(currentLanguage === 'en' ? 
        `Enter note for ${status === 'approved' ? 'approval' : 'rejection'} (optional):` :
        `Entrez une note pour ${status === 'approved' ? 'l\'approbation' : 'le refus'} (optionnelle):`
    );
    
    try {
        const updateData = { status };
        if (note) updateData.note = note;
        
        await firebase.database().ref(`leaveRequests/${leaveId}`).update(updateData);
        
        // Update used leaves if approved
        if (status === 'approved' && leave.type === 'annual') {
            const snapshot = await firebase.database().ref(`employees/${leave.employeeId}`).once('value');
            if (snapshot.exists()) {
                const employee = snapshot.val();
                const usedLeaves = (employee.usedLeaves || 0) + leave.days;
                await firebase.database().ref(`employees/${leave.employeeId}`).update({ usedLeaves });
            }
        }
        
        // Send notification
        const notificationId = Date.now().toString();
        await firebase.database().ref(`notifications/${leave.employeeId}/${notificationId}`).set({
            message: currentLanguage === 'en' ?
                `Your leave request has been ${status}${note ? ': ' + note : ''}` :
                `Votre demande de congé a été ${status === 'approved' ? 'approuvée' : 'refusée'}${note ? ': ' + note : ''}`,
            read: false,
            createdAt: new Date().toISOString()
        });
        
        loadLeaveRequests();
        loadStatistics();
    } catch (error) {
        console.error('Error updating leave status:', error);
        alert(t('error'));
    }
}

// Load data modification requests
async function loadDataRequests() {
    const dataRequestsList = document.getElementById('dataRequestsList');
    dataRequestsList.innerHTML = '<div class="loading" style="margin: 2rem auto;"></div>';
    
    try {
        const snapshot = await firebase.database().ref('dataRequests').once('value');
        dataRequestsList.innerHTML = '';
        let hasRequests = false;
        
        if (snapshot.exists()) {
            snapshot.forEach(child => {
                const request = child.val();
                const requestId = child.key;
                
                if (request.status === 'pending') {
                    hasRequests = true;
                    
                    const card = document.createElement('div');
                    card.className = 'leave-card';
                    
                    card.innerHTML = `
                        <h4>${request.employeeName}</h4>
                        ${request.newEmail ? `
                            <p><strong>${t('email')}:</strong> ${request.currentEmail} → ${request.newEmail}</p>
                        ` : ''}
                        ${request.newPosition ? `
                            <p><strong>${t('employeePosition')}:</strong> ${request.currentPosition} → ${request.newPosition}</p>
                        ` : ''}
                        <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                            <button class="btn btn-success" onclick="approveDataRequest('${requestId}', ${JSON.stringify(request).replace(/'/g, "&apos;")})">
                                ${t('approve')}
                            </button>
                            <button class="btn btn-danger" onclick="rejectDataRequest('${requestId}')">
                                ${t('reject')}
                            </button>
                        </div>
                    `;
                    
                    dataRequestsList.appendChild(card);
                }
            });
        }
        
        if (!hasRequests) {
            dataRequestsList.innerHTML = `<p class="text-center">${currentLanguage === 'en' ? 'No pending requests' : 'Aucune demande en attente'}</p>`;
        }
    } catch (error) {
        console.error('Error loading data requests:', error);
        dataRequestsList.innerHTML = `<p class="alert alert-error">${t('error')}</p>`;
    }
}

// Approve data request
async function approveDataRequest(requestId, request) {
    try {
        const snapshot = await firebase.database().ref(`employees/${request.employeeId}`).once('value');
        if (snapshot.exists()) {
            const employee = snapshot.val();
            const updatedData = { ...employee };
            if (request.newEmail) updatedData.email = request.newEmail;
            if (request.newPosition) updatedData.position = request.newPosition;
            await firebase.database().ref(`employees/${request.employeeId}`).set(updatedData);
        }
        
        await firebase.database().ref(`dataRequests/${requestId}`).update({ status: 'approved' });
        loadDataRequests();
        loadEmployees();
    } catch (error) {
        console.error('Error approving request:', error);
        alert(t('error'));
    }
}

// Reject data request
async function rejectDataRequest(requestId) {
    try {
        await firebase.database().ref(`dataRequests/${requestId}`).update({ status: 'rejected' });
        loadDataRequests();
    } catch (error) {
        console.error('Error rejecting request:', error);
        alert(t('error'));
    }
}

// Show employee report
async function showReport(empId) {
    try {
        const modal = document.getElementById('reportModal');
        const reportContent = document.getElementById('reportContent');
        
        const empSnapshot = await firebase.database().ref(`employees/${empId}`).once('value');
        const leaveSnapshot = await firebase.database().ref('leaveRequests').once('value');
        
        if (empSnapshot.exists()) {
            const emp = empSnapshot.val();
            
            let attendanceHTML = '<h4>' + t('attendanceHistory') + ':</h4><ul>';
            if (emp.attendance && emp.attendance.length > 0) {
                emp.attendance.forEach(record => {
                    const date = new Date(record.timestamp);
                    attendanceHTML += `<li>${record.type === 'check-in' ? '✓' : '✗'} ${date.toLocaleString()}</li>`;
                });
            } else {
                attendanceHTML += `<li>${t('noRecords')}</li>`;
            }
            attendanceHTML += '</ul>';
            
            let leaveHTML = '<h4>' + t('leaveRequests') + ':</h4><ul>';
            if (leaveSnapshot.exists()) {
                leaveSnapshot.forEach(child => {
                    const leave = child.val();
                    if (leave.employeeId === empId) {
                        leaveHTML += `<li>${leave.startDate} - ${leave.endDate}: ${t(leave.status)}</li>`;
                    }
                });
            } else {
                leaveHTML += `<li>${t('noRecords')}</li>`;
            }
            leaveHTML += '</ul>';
            
            reportContent.innerHTML = `
                <h3>${emp.name}</h3>
                <p><strong>${t('employeePosition')}:</strong> ${emp.position}</p>
                <p><strong>${t('employeeEmail')}:</strong> ${emp.email}</p>
                <p><strong>${t('employeePhone')}:</strong> ${emp.phone}</p>
                <p><strong>${t('status')}:</strong> ${emp.isActive ? t('active') : t('inactive')}</p>
                <p><strong>${t('remainingLeaves')}:</strong> ${(emp.leaveLimit || 21) - (emp.usedLeaves || 0)} ${t('days')}</p>
                ${attendanceHTML}
                ${leaveHTML}
                <button class="btn btn-primary mt-3" onclick="exportReportToPDF('${empId}')">📄 ${t('exportPDF')}</button>
            `;
            
            modal.classList.add('active');
        }
    } catch (error) {
        console.error('Error showing report:', error);
        alert(t('error'));
    }
}

// Export report to PDF
async function exportReportToPDF(empId) {
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        const empSnapshot = await firebase.database().ref(`employees/${empId}`).once('value');
        if (!empSnapshot.exists()) return;
        
        const emp = empSnapshot.val();
        
        doc.setFont('helvetica');
        doc.setFontSize(20);
        doc.text(emp.name, 105, 20, { align: 'center' });
        
        doc.setFontSize(12);
        let y = 40;
        
        doc.text(`${t('employeePosition')}: ${emp.position}`, 20, y);
        y += 10;
        doc.text(`${t('employeeEmail')}: ${emp.email}`, 20, y);
        y += 10;
        doc.text(`${t('employeePhone')}: ${emp.phone}`, 20, y);
        y += 10;
        doc.text(`${t('status')}: ${emp.isActive ? t('active') : t('inactive')}`, 20, y);
        y += 10;
        doc.text(`${t('remainingLeaves')}: ${(emp.leaveLimit || 21) - (emp.usedLeaves || 0)} ${t('days')}`, 20, y);
        y += 20;
        
        doc.setFontSize(14);
        doc.text(t('attendanceHistory'), 20, y);
        y += 10;
        doc.setFontSize(10);
        
        if (emp.attendance && emp.attendance.length > 0) {
            emp.attendance.slice(-10).forEach(record => {
                const date = new Date(record.timestamp);
                doc.text(`${date.toLocaleDateString()} - ${record.type === 'check-in' ? '✓' : '✗'}`, 30, y);
                y += 7;
            });
        } else {
            doc.text(t('noRecords'), 30, y);
        }
        
        doc.save(`${emp.name}_${t('report')}.pdf`);
    } catch (error) {
        console.error('Error exporting PDF:', error);
        alert(t('error'));
    }
}

// Admin notifications
async function loadAdminNotifications() {
    const notificationBar = document.getElementById('adminNotificationBar');
    
    try {
        const snapshot = await firebase.database().ref('leaveRequests').once('value');
        let pendingCount = 0;
        
        if (snapshot.exists()) {
            snapshot.forEach(child => {
                if (child.val().status === 'pending') pendingCount++;
            });
        }
        
        if (pendingCount > 0) {
            notificationBar.style.display = 'flex';
            notificationBar.innerHTML = `
                <span>${currentLanguage === 'en' ? `You have ${pendingCount} pending leave request${pendingCount > 1 ? 's' : ''}` : 
                    `Vous avez ${pendingCount} demande${pendingCount > 1 ? 's' : ''} de congé en attente`}</span>
                <button class="btn btn-sm" onclick="document.getElementById('leaveStatusFilter').value='pending'; loadLeaveRequests();">
                    ${t('view')}
                </button>
            `;
        } else {
            notificationBar.style.display = 'none';
        }
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
}

// Chat functions
function openChat(employeeId, employeeName) {
    chatWithEmployeeId = employeeId;
    chatWithEmployeeName = employeeName;
    document.getElementById('chatTitle').textContent = `${t('chat')} - ${employeeName}`;
    document.getElementById('chatContainer').classList.add('active');
    loadChatMessages();
}

function closeChat() {
    document.getElementById('chatContainer').classList.remove('active');
    chatWithEmployeeId = null;
    chatWithEmployeeName = null;
    document.getElementById('chatBody').innerHTML = '';
    document.getElementById('chatInput').value = '';
    
    if (chatMessagesListener) {
        chatMessagesListener();
        chatMessagesListener = null;
    }
}

function minimizeChat() {
    const body = document.getElementById('chatBody');
    body.style.display = body.style.display === 'none' ? 'block' : 'none';
}

function loadChatMessages() {
    const chatBody = document.getElementById('chatBody');
    chatBody.innerHTML = '';
    
    if (chatMessagesListener) chatMessagesListener();
    
    const chatRef = firebase.database().ref(`chats/${chatWithEmployeeId}_admin`);
    chatMessagesListener = chatRef.on('value', (snapshot) => {
        chatBody.innerHTML = '';
        if (snapshot.exists()) {
            const messages = snapshot.val();
            Object.keys(messages).sort().forEach(key => {
                const message = messages[key];
                const messageDiv = document.createElement('div');
                messageDiv.className = `chat-message ${message.sender === 'admin' ? 'sent' : 'received'}`;
                
                if (message.type === 'text') {
                    messageDiv.textContent = message.content;
                } else if (message.type === 'image') {
                    messageDiv.innerHTML = `<img src="${message.content}" class="chat-image" style="max-width: 200px;">`;
                }
                
                chatBody.appendChild(messageDiv);
            });
            chatBody.scrollTop = chatBody.scrollHeight;
        }
    });
}

async function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message && !document.getElementById('chatFileInput').files.length) return;
    if (!chatWithEmployeeId) return;
    
    const messageId = Date.now().toString();
    const chatRef = firebase.database().ref(`chats/${chatWithEmployeeId}_admin/${messageId}`);
    
    try {
        if (document.getElementById('chatFileInput').files.length) {
            const file = document.getElementById('chatFileInput').files[0];
            const formData = new FormData();
            formData.append('image', file);
            
            const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            
            if (data.success) {
                await chatRef.set({
                    type: 'image',
                    content: data.data.url,
                    sender: 'admin',
                    timestamp: new Date().toISOString()
                });
            }
        } else {
            await chatRef.set({
                type: 'text',
                content: message,
                sender: 'admin',
                timestamp: new Date().toISOString()
            });
        }
        
        input.value = '';
        document.getElementById('chatFileInput').value = '';
    } catch (error) {
        console.error('Error sending message:', error);
        alert(t('error'));
    }
}

function handleFileSelect() {
    const file = document.getElementById('chatFileInput').files[0];
    if (file) {
        document.getElementById('chatInput').placeholder = `${t('sending')}: ${file.name}`;
    }
}

// Clear form
function clearForm() {
    document.getElementById('empId').value = '';
    document.getElementById('empName').value = '';
    document.getElementById('empEmail').value = '';
    document.getElementById('empPassword').value = '';
    document.getElementById('empPosition').value = '';
    document.getElementById('empPhone').value = '';
    document.getElementById('empLeaveLimit').value = '21';
    document.getElementById('photoInput').value = '';
    employeePhotos = [];
    updatePhotoGrid();
}

// Show error message
function showError(element, message) {
    element.style.display = 'block';
    element.textContent = message;
    setTimeout(() => element.style.display = 'none', 3000);
}

// Show success message
function showSuccess(element, message) {
    element.style.display = 'block';
    element.textContent = message;
    setTimeout(() => element.style.display = 'none', 3000);
}

// Close modal
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Logout
function logout() {
    currentAdminLoggedIn = false;
    document.getElementById('loginPage').classList.add('active');
    document.getElementById('loginPage').style.display = 'block';
    document.getElementById('adminDashboard').classList.add('hidden');
    closeChat();
}

// Toggle dark mode
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
}

// Load dark mode preference
function loadDarkModePreference() {
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
    }
}

// Make functions global for onclick events
window.editEmployee = editEmployee;
window.deleteEmployee = deleteEmployee;
window.toggleEmployeeStatus = toggleEmployeeStatus;
window.deleteDepartment = deleteDepartment;
window.showReport = showReport;
window.openChat = openChat;
window.closeChat = closeChat;
window.closeModal = closeModal;
window.approveDataRequest = approveDataRequest;
window.rejectDataRequest = rejectDataRequest;
window.removePhoto = removePhoto;