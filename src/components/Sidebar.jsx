import React from 'react';
import { ChevronRight, BarChart2, Briefcase, Database, Calendar, Target, Users, Clock, Settings } from 'lucide-react'; // Settings for User Admin

const Sidebar = ({ activeView, setActiveView, isDashboard, role }) => {
    // Define all views with their required minimum role
    const ALL_VIEWS = [
        // Admin Management (Admin Only) - Leads to UserAdminDashboard, AdminDashboard, ActivityLogDashboard
        { id: 'user_admin', label: 'User Administration', icon: Settings, requiredRole: ['admin'] }, 
        { id: 'policy_data', label: 'Policy Data', icon: Database, requiredRole: ['admin'] },
        { id: 'activity_log', label: 'Activity Log', icon: Clock, requiredRole: ['admin'] },

        // Core Dashboards (Shared/User Roles) 
        // These IDs map to the components defined in App.jsx based on the required routing:
        { id: 'resumen', label: 'Resumen (Director Dashboard)', icon: BarChart2, requiredRole: ['admin', 'director', 'user'] }, 
        { id: 'logros', label: 'Logros (User Dashboard)', icon: Briefcase, requiredRole: ['admin', 'director', 'user'] },
        { id: 'objectivos', label: 'Objectives', icon: Target, requiredRole: ['admin', 'director', 'user'] },
        { id: 'stakeholder_map', label: 'Stakeholder Map', icon: Users, requiredRole: ['admin', 'director', 'user'] },
        
        // Data View (Shared)
        { id: 'agenda_view', label: 'Agenda', icon: Calendar, requiredRole: ['admin', 'director', 'user'] }
    ];

    // Filter to show only items matching the current user's role
    const NAV_ITEMS = ALL_VIEWS.filter(item => item.requiredRole.includes(role)); 
    
    if (!isDashboard) return null;

    // Determine which icon to use
    const getIcon = (id) => {
        switch(id) {
            case 'resumen': return BarChart2;
            case 'logros': return Briefcase;
            case 'objectivos': return Target;
            case 'policy_data': return Database; 
            case 'agenda_view': return Calendar;
            case 'stakeholder_map': return Users; 
            case 'activity_log': return Clock;    
            case 'user_admin': return Settings; 
            default: return BarChart2;
        }
    }


    return (
        <nav className="w-64 flex-shrink-0 bg-gray-800 p-4 pt-10 h-full fixed top-0 left-0 z-30 shadow-2xl">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-6 px-2">Navigation</h3>
            <div className="space-y-3">
                {NAV_ITEMS.map((item) => {
                    const Icon = getIcon(item.id);
                    return (
                        <button
                            key={item.id}
                            onClick={() => setActiveView(item.id)}
                            className={`w-full flex items-center justify-between p-3 rounded-xl transition duration-200 
                                ${activeView === item.id 
                                    ? 'bg-amber-600 shadow-lg text-white' 
                                    : 'bg-gray-700 hover:bg-gray-600 text-gray-200'}`
                            }
                        >
                            <span className="flex items-center space-x-3">
                                <Icon className="w-5 h-5" />
                                <span className="text-sm font-medium">{item.label}</span>
                            </span>
                            <ChevronRight className="w-4 h-4 opacity-70" />
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};

export default Sidebar;