// src/components/Sidebar.jsx

import React from 'react';
import { ChevronRight, BarChart2, Briefcase, Database, Calendar, Target, Users, Clock, Settings } from 'lucide-react'; // Settings for User Admin

const Sidebar = ({ activeView, setActiveView, isDashboard, role }) => {
    // Define all views with their required minimum role
    const ALL_VIEWS = [
        // Admin Management (Admin Only)
        { id: 'user_admin', label: 'User Administration', icon: Settings, requiredRole: ['admin'] }, 
        { id: 'policy_data', label: 'Policy Data', icon: Database, requiredRole: ['admin'] },
        { id: 'activity_log', label: 'Activity Log', icon: Clock, requiredRole: ['admin'] },

        // Core Dashboards (Shared/User Roles) 
        { id: 'resumen', label: 'Summary', icon: BarChart2, requiredRole: ['admin', 'director', 'user'] }, 
        { id: 'logros', label: 'Achievements', icon: Briefcase, requiredRole: ['admin', 'director', 'user'] },
        { id: 'objectivos', label: 'Objectives', icon: Target, requiredRole: ['admin', 'director'] },
        { id: 'stakeholder_map', label: 'Stakeholder Map', icon: Users, requiredRole: ['admin', 'director'] },
        
        // Data View (Shared)
        { id: 'agenda_view', label: 'Agenda', icon: Calendar, requiredRole: ['admin', 'director'] }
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
        <nav className="w-64 flex-shrink-0 bg-sky-600 p-4 pt-10 h-full fixed top-0 left-0 z-30 shadow-2xl">
            <h3 className="text-sm font-bold text-sky-200 uppercase tracking-widest mb-6 px-2">Navigation</h3>
            <div className="space-y-3">
                {NAV_ITEMS.map((item) => {
                    const Icon = getIcon(item.id);
                    return (
                        <button
                            key={item.id}
                            onClick={() => setActiveView(item.id)}
                            className={`w-full flex items-center justify-between p-3 rounded-xl transition duration-200 
                                ${activeView === item.id 
                                    ? 'bg-white shadow-lg text-sky-700' 
                                    : 'bg-sky-500 hover:bg-sky-400 text-white'}`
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