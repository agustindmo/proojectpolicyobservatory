import React, { useState } from 'react';
import { LogIn, UserPlus, Database } from 'lucide-react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth'; 
import { ref, set, serverTimestamp } from 'firebase/database'; 
import { getDbPaths } from './services/firebase.js'; 
import InputField from './components/ui/InputField.jsx'; // **Checking this path explicitly**

const LOGO_URL = '/logo.svg'; 

// LoginScreen now accepts 'auth' and 'db' as props
const LoginScreen = ({ isReady, db, auth }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [mode, setMode] = useState('login'); // 'login' or 'register'
    const [successMessage, setSuccessMessage] = useState('');

    const isDbReady = !!db;
    
    // Handler to submit a role request after successful registration
    const submitRoleRequest = async (uid, email) => {
        if (!isDbReady) {
            console.error("DB not ready for role request.");
            return;
        }
        
        try {
            const requestRef = ref(db, `${getDbPaths().userRequests}/${uid}`);
            await set(requestRef, {
                uid: uid,
                email: email,
                requestedRole: 'user', // Default role request
                status: 'pending',
                timestamp: serverTimestamp(),
            });
            setSuccessMessage("Registration successful! Your request for access has been submitted for admin approval.");
        } catch (e) {
            console.error("Failed to submit role request:", e);
            setSuccessMessage("Registration successful, but failed to submit role request. Contact admin manually.");
        }
    };


    const handleAuth = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');
        
        // Use the combined readiness check for interaction
        if (!isReady || isLoading) return; 
        
        setIsLoading(true);

        try {
            if (mode === 'login') {
                await signInWithEmailAndPassword(auth, email, password);
                // AuthStateChanged in App.jsx handles setting the user role and navigation
            } else { // Register Mode
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                
                // On successful registration, prompt for admin approval for a role
                await submitRoleRequest(userCredential.user.uid, userCredential.user.email);

                // Switch back to login mode
                setMode('login');
            }
        } catch (err) {
            console.error("Auth error:", err);
            let errorMessage = "An unknown error occurred.";
            if (err.code === 'auth/invalid-email') {
                errorMessage = "Invalid email format.";
            } else if (err.code === 'auth/user-disabled') {
                errorMessage = "This user has been disabled.";
            } else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
                errorMessage = "Invalid login credentials.";
            } else if (err.code === 'auth/email-already-in-use') {
                 errorMessage = "This email is already registered. Try logging in.";
                 setMode('login'); 
            } else if (err.code === 'auth/weak-password') {
                errorMessage = "Password should be at least 6 characters.";
            } else {
                 errorMessage = err.message || "Login failed.";
            }
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const isLoginMode = mode === 'login';
    const AuthIcon = isLoginMode ? LogIn : UserPlus;

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
            <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-2xl border border-gray-100">
                
                <div className="flex justify-center mb-8">
                    <img 
                        src={LOGO_URL} 
                        alt="Project Observatory Logo" 
                        className="h-28 w-auto" 
                        onError={(e) => { e.target.onerror = null; e.target.src="/newlogo.svg"; }} 
                    />
                </div>
                
                <p className="text-center text-sm text-gray-500 mb-6">
                    {isLoginMode ? "Enter your credentials to access the dashboard." : "Create an account to request access."}
                </p>

                <form onSubmit={handleAuth} className="space-y-6">
                    <InputField 
                        label="Email"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <InputField 
                        label="Password"
                        name="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <button
                        type="submit"
                        // Rely solely on 'isReady' prop for UI state, which combines auth and db
                        disabled={isLoading || !isReady}
                        className={`w-full flex justify-center items-center py-3 px-4 border border-transparent text-lg font-semibold rounded-xl text-white shadow-md transition duration-300 ease-in-out ${
                            isLoading || !isReady
                                ? 'bg-amber-400 cursor-not-allowed'
                                : 'bg-amber-600 hover:bg-amber-700 hover:shadow-lg'
                        }`}
                    >
                        {isReady ? (isLoginMode ? "Sign In" : "Register & Request Access") : "Initializing..."}
                    </button>
                    
                    {error && (
                         <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded-lg text-sm text-center">
                            {error}
                         </div>
                    )}
                    {successMessage && (
                         <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded-lg text-sm text-center">
                            {successMessage}
                         </div>
                    )}
                </form>

                {/* Switch Mode Link */}
                <div className="mt-6 text-center">
                    <button
                        onClick={() => {
                            setMode(isLoginMode ? 'register' : 'login');
                            setError('');
                            setSuccessMessage('');
                        }}
                        className="text-sm text-sky-600 hover:text-sky-800 font-medium"
                    >
                        {isLoginMode ? "Need an account? Register Here" : "Already have an account? Sign In"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LoginScreen;