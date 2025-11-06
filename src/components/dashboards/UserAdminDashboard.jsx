import React, { useState, useEffect, useMemo } from 'react';
import { Users, Loader2, CheckCheck, XCircle, Settings, UserPlus, UserCheck } from 'lucide-react';
import { ref, onValue, update, remove, set, serverTimestamp } from 'firebase/database';
import { getDbPaths } from '../../services/firebase.js';
import CardTitle from '../ui/CardTitle.jsx';

const ROLE_OPTIONS = ['user', 'director', 'admin'];

const snapshotToRequestsArray = (snapshot) => {
    if (!snapshot.exists()) return [];
    const val = snapshot.val();
    return Object.keys(val).map(key => ({
        id: key,
        ...val[key],
    })).filter(item => item.status === 'pending'); // Only show pending requests
};

const UserAdminDashboard = ({ db, userId }) => {
    const [pendingRequests, setPendingRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    // 1. Fetch pending user requests
    useEffect(() => {
        if (!db) return;
        
        // This component should only be reachable if the role is 'admin' (handled by App.jsx), 
        // but we subscribe anyway and rely on Firebase rules to prevent unauthorized data.

        const requestsRef = ref(db, getDbPaths().userRequests);

        const unsubscribe = onValue(requestsRef, (snapshot) => {
            try {
                const requests = snapshotToRequestsArray(snapshot);
                setPendingRequests(requests);
                setIsLoading(false);
                setError(null); // Clear error if successful
            } catch (e) {
                // This catch handles JS processing errors, not permission errors
                console.error("Error processing user requests snapshot:", e);
                setError("Failed to process user requests.");
                setIsLoading(false);
            }
        }, (err) => {
            // This callback handles permission_denied errors from Firebase
            console.error("User requests subscription error:", err);
            // Check if the user is unauthorized (most common reason for this error in this path)
            if (err.message.includes('permission_denied')) {
                setError("Permission Denied: You must have the 'admin' role to view pending requests.");
            } else {
                 setError("Failed to connect to user requests data.");
            }
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [db]);

    // 2. Handle role assignment/rejection
    const handleAssignRole = async (request) => {
        const newRole = prompt(`Assign role for ${request.email}: (user, director, admin)`);

        if (!newRole || !ROLE_OPTIONS.includes(newRole.toLowerCase())) {
            alert("Invalid role selected or cancelled.");
            return;
        }

        const roleToAssign = newRole.toLowerCase();

        try {
            // 1. Assign role in the userRoles path (Admin write permission required)
            const userRoleRef = ref(db, `${getDbPaths().userRoles}/${request.uid}`);
            await set(userRoleRef, {
                email: request.email,
                role: roleToAssign,
                assignedBy: userId,
                assignedAt: serverTimestamp(),
            });
    
            // 2. Remove request from pending list (Admin write permission required)
            const requestRef = ref(db, `${getDbPaths().userRequests}/${request.uid}`);
            await remove(requestRef); 
        } catch (e) {
            console.error("Error assigning role/deleting request:", e);
            setError("Failed to complete action. Check Firebase rules/console.");
        }
    };
    
    const handleRejectRequest = async (request) => {
         if (window.confirm(`Are you sure you want to REJECT the access request for ${request.email}?`)) {
             try {
                // Remove request from pending list (Admin write permission required)
                const requestRef = ref(db, `${getDbPaths().userRequests}/${request.uid}`);
                await remove(requestRef); 
             } catch (e) {
                console.error("Error rejecting request:", e);
                setError("Failed to reject request. Check Firebase rules/console.");
             }
        }
    };


    if (isLoading) {
        return (
            <div className="flex justify-center items-center p-8">
                <Loader2 className="w-8 h-8 text-amber-600 animate-spin" />
                <p className="ml-3 text-gray-600">Loading User Administration Data...</p>
            </div>
        );
    }
    
    if (error) {
        return <div className="p-4 text-center text-red-700 bg-red-100 rounded-lg">{error}</div>;
    }

    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-6 flex items-center">
                <Settings className="w-8 h-8 mr-3 text-amber-600" />
                User Administration Panel
            </h1>

            {/* Pending Requests Table */}
            <div className="bg-white rounded-xl shadow-xl overflow-hidden mb-8">
                <CardTitle 
                    title={`Pending Role Requests (${pendingRequests.length})`} 
                    icon={UserPlus} 
                />
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                {['Email', 'User ID', 'Requested Role', 'Time Submitted', 'Actions'].map(header => (
                                    <th key={header} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{header}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {pendingRequests.length > 0 ? (
                                pendingRequests.map(request => (
                                    <tr key={request.uid} className="hover:bg-amber-50/10">
                                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{request.email}</td>
                                        <td className="px-6 py-4 text-sm text-gray-500 truncate max-w-[150px]">{request.uid}</td>
                                        <td className="px-6 py-4 text-sm text-purple-600 font-semibold capitalize">{request.requestedRole}</td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {request.timestamp ? new Date(request.timestamp).toLocaleString() : 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex space-x-2 justify-end">
                                                <button
                                                    onClick={() => handleAssignRole(request)}
                                                    className="flex items-center text-green-600 hover:text-green-800 p-1 rounded-full hover:bg-gray-100 transition"
                                                    title="Assign Role & Approve"
                                                >
                                                    <UserCheck className="w-4 h-4 mr-1" /> Approve
                                                </button>
                                                <button
                                                    onClick={() => handleRejectRequest(request)}
                                                    className="flex items-center text-red-600 hover:text-red-800 p-1 rounded-full hover:bg-gray-100 transition"
                                                    title="Reject Request"
                                                >
                                                    <XCircle className="w-4 h-4 mr-1" /> Reject
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan="5" className="px-6 py-4 text-center text-gray-500">No pending user requests.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            
            {/* Future: Active Users Management Table (Optional) */}
            <div className="bg-white rounded-xl shadow-xl overflow-hidden">
                <CardTitle title="Active Users" icon={Users} />
                <div className="p-6 text-gray-500">
                    *This section can be expanded to manage existing user roles and deactivations.*
                </div>
            </div>
        </div>
    );
};

export default UserAdminDashboard;