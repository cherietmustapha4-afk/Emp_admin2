// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyD5tmETYWxAmg_BQP7V9pGOud7Uz1OnQs8",
    authDomain: "mozaidz-7b948.firebaseapp.com",
    databaseURL: "https://mozaidz-7b948-default-rtdb.firebaseio.com",
    projectId: "mozaidz-7b948",
    storageBucket: "mozaidz-7b948.appspot.com",
    messagingSenderId: "947722749130",
    appId: "1:947722749130:web:009072fc3ab380d7a82033",
    measurementId: "G-GT87KJTT9B"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const storage = firebase.storage();

// ImgBB API Key for image uploads
const IMGBB_API_KEY = "7c793ceb7dc2ee94889a8023d2d99564";

// Language translations
const translations = {
    en: {
        // General
        loading: "Loading...",
        save: "Save",
        cancel: "Cancel",
        delete: "Delete",
        edit: "Edit",
        add: "Add",
        search: "Search",
        filter: "Filter",
        status: "Status",
        actions: "Actions",
        
        // Navigation
        dashboard: "Dashboard",
        employees: "Employees",
        leaveRequests: "Leave Requests",
        attendance: "Attendance",
        profile: "Profile",
        settings: "Settings",
        logout: "Logout",
        
        // Messages
        success: "Success!",
        error: "Error!",
        warning: "Warning!",
        confirmDelete: "Are you sure you want to delete this item?",
        operationSuccess: "Operation completed successfully",
        operationFailed: "Operation failed",
        
        // Employee
        employeeName: "Employee Name",
        employeeEmail: "Email",
        employeePhone: "Phone Number",
        employeePosition: "Position",
        employeeStatus: "Status",
        active: "Active",
        inactive: "Inactive",
        hireDate: "Hire Date",
        photos: "Photos",
        
        // Leave
        leaveStart: "Start Date",
        leaveEnd: "End Date",
        leaveType: "Leave Type",
        leaveReason: "Reason",
        leaveDays: "Days",
        remainingLeaves: "Remaining Leaves",
        annualLeave: "Annual Leave",
        sickLeave: "Sick Leave",
        emergencyLeave: "Emergency Leave",
        pending: "Pending",
        approved: "Approved",
        rejected: "Rejected",
        
        // Attendance
        checkIn: "Check In",
        checkOut: "Check Out",
        checkInTime: "Check In Time",
        checkOutTime: "Check Out Time",
        attendanceHistory: "Attendance History",
        
        // Stats
        totalEmployees: "Total Employees",
        activeEmployees: "Active Employees",
        presentToday: "Present Today",
        pendingRequests: "Pending Requests"
    },
    fr: {
        // General
        loading: "Chargement...",
        save: "Enregistrer",
        cancel: "Annuler",
        delete: "Supprimer",
        edit: "Modifier",
        add: "Ajouter",
        search: "Rechercher",
        filter: "Filtrer",
        status: "Statut",
        actions: "Actions",
        
        // Navigation
        dashboard: "Tableau de bord",
        employees: "Employés",
        leaveRequests: "Demandes de congé",
        attendance: "Présence",
        profile: "Profil",
        settings: "Paramètres",
        logout: "Déconnexion",
        
        // Messages
        success: "Succès !",
        error: "Erreur !",
        warning: "Attention !",
        confirmDelete: "Êtes-vous sûr de vouloir supprimer cet élément ?",
        operationSuccess: "Opération réussie",
        operationFailed: "Échec de l'opération",
        
        // Employee
        employeeName: "Nom de l'employé",
        employeeEmail: "Email",
        employeePhone: "Numéro de téléphone",
        employeePosition: "Poste",
        employeeStatus: "Statut",
        active: "Actif",
        inactive: "Inactif",
        hireDate: "Date d'embauche",
        photos: "Photos",
        
        // Leave
        leaveStart: "Date de début",
        leaveEnd: "Date de fin",
        leaveType: "Type de congé",
        leaveReason: "Motif",
        leaveDays: "Jours",
        remainingLeaves: "Congés restants",
        annualLeave: "Congé annuel",
        sickLeave: "Congé maladie",
        emergencyLeave: "Congé d'urgence",
        pending: "En attente",
        approved: "Approuvé",
        rejected: "Refusé",
        
        // Attendance
        checkIn: "Arrivée",
        checkOut: "Départ",
        checkInTime: "Heure d'arrivée",
        checkOutTime: "Heure de départ",
        attendanceHistory: "Historique de présence",
        
        // Stats
        totalEmployees: "Total employés",
        activeEmployees: "Employés actifs",
        presentToday: "Présents aujourd'hui",
        pendingRequests: "Demandes en attente"
    }
};

// Language state
let currentLanguage = 'en';

// Function to get translation
function t(key) {
    return translations[currentLanguage][key] || key;
}

// Function to toggle language
function toggleLanguage() {
    currentLanguage = currentLanguage === 'en' ? 'fr' : 'en';
    updateUIText();
    return currentLanguage;
}

// Function to update UI text based on current language
function updateUIText() {
    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.getAttribute('data-i18n');
        element.textContent = t(key);
    });
    
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
        const key = element.getAttribute('data-i18n-placeholder');
        element.placeholder = t(key);
    });
}