// src/components/forms/ActivityLogForm.jsx

import React, { useState, useEffect, useMemo } from 'react';
import { ref, set, push, serverTimestamp, onValue } from 'firebase/database';
import { Clock, X } from 'lucide-react';
import CardTitle from '../ui/CardTitle.jsx';
import InputField from '../ui/InputField.jsx';
import SelectField from '../ui/SelectField.jsx';
import { 
    INITIAL_ACTIVITY_STATE, 
    ACTIVITY_TYPE_OPTIONS, 
    MEETING_MODE_OPTIONS
} from '../../utils/constants.js'; 
import { getDbPaths } from '../../services/firebase.js'; 

const snapshotToArray = (snapshot) => {
    if (!snapshot.exists()) return [];
    const val = snapshot.val();
    return Object.keys(val).map(key => ({
        id: key,
        ...val[key],
    }));
};

const ActivityLogForm = ({ userId, db, mode = 'add', initialData = null, onClose }) => {
    const [formData, setFormData] = useState(initialData || INITIAL_ACTIVITY_STATE);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [agendaData, setAgendaData] = useState([]); // To fetch options

    const isReady = !!db && !!userId;
    const isMeeting = formData.activityType === 'meeting';
    const formTitle = mode === 'edit' ? `Edit Activity: ${initialData?.id.substring(0, 8)}...` : 'Form: Add New Activity';

    // Fetch Agenda data for dynamic options (Institutions and Temas/Nombre)
    useEffect(() => {
        if (!db) return;

        const agendaRef = ref(db, getDbPaths().agenda);
        
        const unsubscribe = onValue(agendaRef, (snapshot) => {
            try {
                const items = snapshotToArray(snapshot);
                setAgendaData(items);
            } catch (e) {
                console.error("Error processing Agenda snapshot for form options:", e);
            }
        }, (error) => {
             console.error("Agenda Subscription Error:", error);
        });

        return () => unsubscribe();
    }, [db]);
    
    // Derived options from fetched agenda data
    const institutionOptions = useMemo(() => {
        const uniqueInstitutions = [...new Set(agendaData.map(item => item.institucion).filter(Boolean))].sort();
        return ['N/A', ...uniqueInstitutions];
    }, [agendaData]);
    
    const temaOptions = useMemo(() => {
        const uniqueTemas = [...new Set(agendaData.map(item => item.nombre).filter(Boolean))].sort();
        return ['N/A', ...uniqueTemas];
    }, [agendaData]);


    const handleChange = (e) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev, 
            [name]: type === 'number' ? parseFloat(value) || 0 : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!isReady) return; 

        setIsLoading(true);
        setMessage('');

        // Prepare data: clean up meeting-specific fields if it's a letter
        const submissionData = { ...formData };
        if (!isMeeting) {
            delete submissionData.meetingMode;
            delete submissionData.timeSpent;
            delete submissionData.participants;
        }

        try {
            const path = getDbPaths().activities;
            
            if (mode === 'edit' && initialData?.id) {
                const itemRef = ref(db, `${path}/${initialData.id}`);
                await set(itemRef, {
                    ...submissionData,
                    updatedAt: serverTimestamp(),
                });
                setMessage('Activity updated successfully!');
            } else {
                const newItemRef = push(ref(db, path));
                await set(newItemRef, {
                    ...submissionData,
                    id: newItemRef.key,
                    createdAt: serverTimestamp(),
                    createdBy: userId,
                });
                setMessage('Activity added successfully!');
            }

            setTimeout(onClose, 1000); 
        } catch (error) {
            console.error(`Error ${mode} Activity document in Realtime DB: `, error);
            setMessage(`Failed to ${mode} activity. Check console for details.`);
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden max-w-4xl mx-auto">
            <div className="flex justify-between items-center">
                <CardTitle title={formTitle} icon={Clock} />
                <button onClick={onClose} className="p-3 text-gray-500 hover:text-gray-900 transition" title="Close Form">
                    <X className="w-5 h-5" />
                </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
                
                {/* 1. Type of Activity */}
                <SelectField 
                    label="Type of Activity" 
                    name="activityType" 
                    options={ACTIVITY_TYPE_OPTIONS} 
                    value={formData.activityType} 
                    onChange={handleChange} 
                />

                {/* 2. Meeting specific fields */}
                {isMeeting && (
                    <div className="grid grid-cols-2 gap-4 border p-4 rounded-lg bg-gray-50">
                        <SelectField 
                            label="Meeting Mode" 
                            name="meetingMode" 
                            options={MEETING_MODE_OPTIONS} 
                            value={formData.meetingMode} 
                            onChange={handleChange} 
                        />
                         <InputField 
                            label="Time Spent (in minutes)" 
                            name="timeSpent" 
                            type="number" 
                            value={String(formData.timeSpent ?? 0)} 
                            onChange={handleChange} 
                            required={false}
                        />
                        <InputField 
                            label="Participants" 
                            name="participants" 
                            value={String(formData.participants ?? '')} 
                            onChange={handleChange} 
                            rows={2}
                        />
                    </div>
                )}
                
                {/* 3. General fields */}
                <div className="grid grid-cols-2 gap-4">
                    <InputField 
                        label="Date" 
                        name="date" 
                        type="date" 
                        value={String(formData.date ?? '')} 
                        onChange={handleChange} 
                    />
                    <SelectField 
                        label="Institution" 
                        name="institution" 
                        options={institutionOptions} 
                        value={formData.institution} 
                        onChange={handleChange} 
                    />
                </div>
                
                <SelectField 
                    label="Tema (Agenda Item Name)" 
                    name="tema" 
                    options={temaOptions} 
                    value={formData.tema} 
                    onChange={handleChange} 
                />

                <InputField 
                    label="Link to Document (URL)" 
                    name="documentLink" 
                    type="url" 
                    value={String(formData.documentLink ?? '')} 
                    onChange={handleChange} 
                    required={false}
                />

                <button
                    type="submit"
                    disabled={isLoading || !isReady}
                    className={`w-full flex justify-center items-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white transition duration-300 ease-in-out ${
                        isLoading || !isReady ? 'bg-gray-400 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                >
                    {isLoading ? 'Saving...' : !isReady ? 'Connecting to Database...' : (mode === 'edit' ? 'Update Activity' : 'Add Activity')}
                </button>
                {message && (
                    <p className="text-center text-sm text-green-600 mt-2">{message}</p>
                )}
            </form>
        </div>
    );
};

export default ActivityLogForm;