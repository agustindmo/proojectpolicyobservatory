import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth';
import { getDatabase, ref as dbRef, onValue } from 'firebase/database'; 
import { LogOut, Globe, Loader2 } from 'lucide-react'; 

// Import services and components
import { getDbPaths } from './services/firebase.js'; 
import LoginScreen from './LoginScreen.jsx';
import Sidebar from './components/Sidebar.jsx';
import AdminDashboard from './components/dashboards/AdminDashboard.jsx';
import UserDashboardDisplay from './components/dashboards/UserDashboard.jsx';
import DirectorDashboardDisplay from './components/dashboards/DirectorDashboard.jsx';
import AgendaDashboard from './components/dashboards/AgendaDashboard.jsx';
import ObjectivesDashboard from './components/dashboards/ObjectivesDashboard.jsx';
import ActivityLogDashboard from './components/dashboards/ActivityLogDashboard.jsx';
import StakeholderMapDashboard from './components/dashboards/StakeholderMapDashboard.jsx';
import { TranslationProvider, useTranslation } from './context/TranslationContext.jsx'; 
import UserAdminDashboard from './components/dashboards/UserAdminDashboard.jsx'; 

// Placeholder views 
const SectorDashboard = () => <div className="ml-64 p-8 text-center text-gray-600">Sector e Institución View (Placeholder)</div>;
const PilarDashboard = () => <div className="ml-64 p-8 text-center text-gray-600">Pilar y Agenda View (Placeholder)</div>;
const CondicionDashboard = () => <div className="ml-64 p-8 text-center text-gray-600">Condición e Instrumento View (Placeholder)</div>;


// --- 1. CONFIGURATION FALLBACK ---

const HARDCODED_FALLBACK_CONFIG = {
    apiKey: "AIzaSyBC8dNvx1YFTrwJN74wuYWL7AzZg18cLso", 
    authDomain: "policyapp-e5b9e.firebaseapp.com",
    projectId: "policyapp-e5b9e", 
    storageBucket: "policyapp-e5b9e.firebasestorage.app",
    messagingSenderId: "87174025679",
    appId: "1:87174025679:web:8c8ef3781274356c8542ba",
    databaseURL: "https://policyapp-e5b9e-default-rtdb.firebaseio.com/",
    measurementId: "G-66W843QQY2"
};

const getFirebaseConfig = () => {
    const envConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
    
    if (envConfig.projectId && envConfig.projectId !== 'missing-project-id-fallback') {
        return envConfig; 
    }
    
    return HARDCODED_FALLBACK_CONFIG;
};

// --------------------------------------------------------

function AppContent() {
    const { t, toggleLanguage, language } = useTranslation();
    const [dbInstance, setDbInstance] = useState(null);
    const [authInstance, setAuthInstance] = useState(null);
    const [userId, setUserId] = useState(null);
    const [role, setRole] = useState(null); 
    const [isAppInitialized, setIsAppInitialized] = useState(false); 
    const [activeView, setActiveView] = useState('resumen'); 

    // Combine check: true once Auth AND DB instances are set up.
    const isReady = !!dbInstance && !!authInstance && isAppInitialized;


    // 1. Firebase Initialization and Auth Setup (CENTRALIZED)
    useEffect(() => {
        let auth, db;
        const config = getFirebaseConfig(); 
        let unsubscribeAuth = () => {};
        let unsubscribeRole = () => {};

        // --- PHASE 1: Initialize Services ---
        if (!config.projectId) {
            console.error("CRITICAL: Configuration check failed. Cannot initialize Firebase.");
            setIsAppInitialized(true); 
            return;
        }

        try {
            const app = initializeApp(config);
            db = getDatabase(app); 
            auth = getAuth(app);
            
            setDbInstance(db); 
            setAuthInstance(auth);
            setIsAppInitialized(true); // App is initialized!
            console.log(`Firebase services initialized for project: ${config.projectId}`);
        } catch (error) {
            console.error("CRITICAL: Firebase initialization failed:", error);
            setIsAppInitialized(true); 
            return;
        }

        // --- PHASE 2: Authentication Listener and Role Lookup ---
        unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setUserId(user.uid);
                
                // Start listening for role updates upon sign-in
                const rolePath = getDbPaths().userRoles;
                const roleRef = dbRef(db, `${rolePath}/${user.uid}/role`);

                // Ensure previous subscription is cleaned up if it exists
                if (unsubscribeRole) unsubscribeRole(); 
                
                unsubscribeRole = onValue(roleRef, (snapshot) => {
                    const assignedRole = snapshot.val() || 'pending'; 
                    setRole(assignedRole);
                    
                    // Set initial view based on role
                    if (assignedRole === 'admin') setActiveView('user_admin'); 
                    else if (assignedRole === 'director' || assignedRole === 'user') setActiveView('resumen'); 
                    else setRole('pending'); // User signed in, but role is pending/unassigned
                });
            } else {
                // User signed out
                setUserId(null);
                setRole(null);
                if (unsubscribeRole) unsubscribeRole(); // Stop listening for the role
            }
        });

        // 3. Cleanup
        return () => {
            unsubscribeAuth();
            if (unsubscribeRole) unsubscribeRole();
        };
    }, []);

    // Effect to handle navigation when role changes (CORREGIDO para Director/User)
    useEffect(() => {
        const adminViews = ['user_admin', 'policy_data', 'activity_log', 'resumen', 'logros', 'objectivos', 'stakeholder_map', 'agenda_view'];
        const directorViews = ['resumen', 'logros', 'objectivos', 'stakeholder_map', 'agenda_view'];
        const userViews = ['resumen', 'logros'];
        
        // Admin: Redirect only if on a non-allowed view (like a placeholder view)
        if (role === 'admin' && !adminViews.includes(activeView)) {
            setActiveView('user_admin'); 
        } 
        // Director: Redirect only if on a view outside their list (e.g., admin-only views)
        else if (role === 'director' && !directorViews.includes(activeView)) {
            setActiveView('resumen');
        } 
        // User: Redirect if trying to access any view other than resumen or logros.
        else if (role === 'user' && !userViews.includes(activeView)) {
            setActiveView('resumen');
        }
    }, [role, activeView]);
    
    // Function to handle logout
    const handleLogout = async () => {
        if (authInstance) {
            try {
                await signOut(authInstance);
            } catch (e) {
                console.error("Error signing out:", e);
            }
        }
        // State updates handled by onAuthStateChanged listener
    };

    // 2. Conditional Rendering/Routing
    const renderDashboardView = () => {
        // If app hasn't initialized yet, show loading screen
        if (!isReady) {
            return (
                <div className="flex justify-center items-center h-screen bg-[#FAFAFA]">
                    {/* Updated text-amber-600 to text-sky-600 */}
                    <Loader2 className="w-8 h-8 text-sky-600 animate-spin" />
                    <p className="ml-3 text-gray-600">Initializing Firebase services...</p>
                 </div>
            );
        }

        // Show pending screen if user is signed in but role is pending/null
        if (!!userId && (!role || role === 'pending')) {
             return (
                <div className="p-8 text-center bg-yellow-50 rounded-xl m-8 min-h-screen">
                    <h2 className="text-2xl font-bold text-amber-700 mb-4">Access Pending Approval</h2>
                    <p className="text-gray-600">
                        Your account is currently awaiting review and role assignment by an administrator.
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                        Email: {authInstance?.currentUser?.email || 'N/A'}
                    </p>
                    <button
                        onClick={handleLogout}
                        className="mt-6 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                    >
                        {t('button.logout')}
                    </button>
                </div>
            );
        }
        
        // --- Render Authorized Dashboard (Correct Routing Logic) ---
        // Mapped to client's requirements:
        // user_admin -> UserAdminDashboard
        // policy_data -> AdminDashboard
        // activity_log -> ActivityLogDashboard
        // resumen -> DirectorDashboardDisplay (Director View)
        // logros -> UserDashboardDisplay (User View)
        // objectivos -> ObjectivesDashboard
        // stakeholder_map -> StakeholderMapDashboard
        // agenda_view -> AgendaDashboard
        switch (activeView) {
            case 'user_admin':
                return <UserAdminDashboard userId={userId} db={dbInstance} />;
            case 'policy_data':
                return <AdminDashboard userId={userId} db={dbInstance} />;
            case 'activity_log': 
                return <ActivityLogDashboard userId={userId} db={dbInstance} />;
            case 'resumen':
                return <DirectorDashboardDisplay db={dbInstance} />;
            case 'logros':
                return <UserDashboardDisplay db={dbInstance} />;
            case 'objectivos':
                return <ObjectivesDashboard db={dbInstance} />;
            case 'stakeholder_map': 
                return <StakeholderMapDashboard db={dbInstance} />;
            case 'agenda_view': 
                return <AgendaDashboard db={dbInstance} />;

            // Placeholder Views
            case 'sector':
                return <SectorDashboard />;
            case 'pilar':
                return <PilarDashboard />;
            case 'condicion':
                return <CondicionDashboard />;
            default:
                return <p className="p-8 text-center text-gray-600">View not found.</p>;
        }
    };

    const renderContent = () => {
        const isUserAuthenticated = !!authInstance?.currentUser;

        // 1. Show Login Screen if NOT authenticated and the app is ready
        if (!isUserAuthenticated && isReady) {
            return <LoginScreen isReady={isReady} db={dbInstance} auth={authInstance} />; 
        }
        
        // 2. Show Initialization/Loading Screen if app is not ready
        if (!isReady) {
             return (
                <div className="flex justify-center items-center h-screen bg-[#FAFAFA]">
                    {/* Updated text-amber-600 to text-sky-600 */}
                    <Loader2 className="w-8 h-8 text-sky-600 animate-spin" />
                    <p className="ml-3 text-gray-600">Initializing system components...</p>
                 </div>
            );
        }
        
        // 3. Show Dashboard/Admin panel (User is authenticated and system is ready)
        const showSidebar = role === 'admin' || role === 'director' || role === 'user';
        const contentPadding = showSidebar ? 'pl-64' : 'px-4'; 

        return (
            <div className="flex min-h-screen">
                {/* Sidebar */}
                {showSidebar && (
                    <Sidebar 
                        activeView={activeView} 
                        setActiveView={setActiveView}
                        isDashboard={true} 
                        role={role} 
                    />
                )}

                {/* Main Content Area */}
                <main className={`w-full ${contentPadding} transition-all duration-300`}>
                    {renderDashboardView()}
                </main>
            </div>
        );
    };

    return (
        // Set base background color to #FAFAFA
        <div className="font-sans min-h-screen bg-[#FAFAFA]">
            {/* Language Toggle Button */}
            <button
                onClick={toggleLanguage}
                className={`fixed top-4 ${authInstance?.currentUser ? 'right-28' : 'right-4'} z-50 p-2 bg-gray-800 text-white rounded-full shadow-lg hover:bg-gray-600 transition duration-300 flex items-center text-sm`}
                title={language === 'es' ? 'Change to English' : 'Cambiar a Español'}
            >
                <Globe className="w-4 h-4 mr-1" />
                {language === 'es' ? 'EN' : 'ES'}
            </button>
            
            {/* Logout Button (Only visible if a user is authenticated) */}
            {authInstance?.currentUser && (
                <button
                    onClick={handleLogout}
                    className="fixed top-4 right-4 z-50 p-2 bg-gray-800 text-white rounded-full shadow-lg hover:bg-gray-600 transition duration-300 flex items-center text-sm"
                    title={t('button.logout')}
                >
                    <LogOut className="w-4 h-4 mr-1" />
                    {t('button.logout')}
                </button>
            )}
            {renderContent()}
        </div>
    );
}


export default function App() {
    return (
        <TranslationProvider>
            <AppContent />
        </TranslationProvider>
    );
}