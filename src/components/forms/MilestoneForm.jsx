// src/components/forms/MilestoneForm.jsx

import React, { useState } from 'react'; 
import { ref, set, push, serverTimestamp } from 'firebase/database'; // Realtime DB Imports
import { CheckCircle, X } from 'lucide-react';
import CardTitle from '../ui/CardTitle.jsx';
import InputField from '../ui/InputField.jsx';
import SelectField from '../ui/SelectField.jsx';
import { INITIAL_MILESTONE_STATE, AMBITO_OPTIONS, TIPO_DE_ACTO_MILESTONES_OPTIONS, ANO_OPTIONS, ALL_YEAR_FILTER } from '../../utils/constants.js';
import { getDbPaths } from '../../services/firebase.js'; 

// MilestoneForm now receives 'db', 'mode', 'initialData', and 'onClose' as props
const MilestoneForm = ({ userId, db, mode = 'add', initialData = null, onClose }) => {
    // CRITICAL FIX: Direct initialization to make it functionally identical to AgendaForm
    const [formData, setFormData] = useState(initialData || INITIAL_MILESTONE_STATE);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');

    const isReady = !!db && !!userId;
    // Defensive rendering for the title
    const formTitle = mode === 'edit' ? `Edit Milestone: ${formData?.nombre || 'Loading...'}` : 'Form: Add New Milestone';


    const handleChange = (e) => {
        const { name, value, type } = e.target;
        // Ensure numeric fields are correctly handled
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

        try {
            const path = getDbPaths().milestones;

            if (mode === 'edit' && initialData?.id) {
                // UPDATE Logic: Use set on the specific item reference
                const itemRef = ref(db, `${path}/${initialData.id}`);
                await set(itemRef, {
                    ...formData,
                    updatedAt: serverTimestamp(),
                });
                setMessage('Milestone updated successfully!');
            } else {
                // ADD Logic: Use push to get a new unique ID
                const newItemRef = push(ref(db, path));
                await set(newItemRef, {
                    ...formData,
                    id: newItemRef.key, // Manually store the ID/key
                    achievedAt: serverTimestamp(),
                    createdBy: userId,
                });
                setMessage('Milestone added successfully!');
            }
            
            // Wait for success message, then close form
            setTimeout(onClose, 1000); 
        } catch (error) {
            console.error(`Error ${mode} Milestone document in Realtime DB: `, error);
            setMessage(`Failed to ${mode} milestone. Check console for details.`);
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden max-w-4xl mx-auto">
            <div className="flex justify-between items-center">
                <CardTitle title={formTitle} icon={CheckCircle} />
                <button onClick={onClose} className="p-3 text-gray-500 hover:text-gray-900 transition" title="Close Form">
                    <X className="w-5 h-5" />
                </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {/* Applied defensive string conversion to all input fields to prevent crashes when a value is null/undefined/0 */}
                <InputField label="Nombre" name="nombre" value={String(formData.nombre ?? '')} onChange={handleChange} />
                <InputField label="OKRs" name="OKRs" value={String(formData.OKRs ?? '')} onChange={handleChange} rows={2} />

                <div className="grid grid-cols-2 gap-4">
                    <InputField label="Institución" name="institucion" value={String(formData.institucion ?? '')} onChange={handleChange} />
                    <SelectField label="Ámbito" name="ambito" options={AMBITO_OPTIONS} value={formData.ambito} onChange={handleChange} />
                </div>
                
                <SelectField label="Tipo de Acto" name="tipoDeActo" options={TIPO_DE_ACTO_MILESTONES_OPTIONS} value={formData.tipoDeActo} onChange={handleChange} />
                
                <div className="grid grid-cols-2 gap-4">
                    <SelectField label="Año" name="ano" options={ANO_OPTIONS.filter(opt => opt !== ALL_YEAR_FILTER)} value={formData.ano} onChange={handleChange} />
                    {/* CRITICAL: Use String(value ?? '') for the number input to prevent React crash */}
                    <InputField 
                        label="Ahorro ($)" 
                        name="ahorro" 
                        type="number" 
                        value={String(formData.ahorro ?? '')} 
                        onChange={handleChange} 
                    />
                </div>

                {/* CONFIRMED: Archivo field is present in the form */}
                <InputField label="Archivo (URL)" name="archivo" type="url" value={String(formData.archivo ?? '')} onChange={handleChange} required={false} />

                <button
                    type="submit"
                    disabled={isLoading || !isReady}
                    className={`w-full flex justify-center items-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white transition duration-300 ease-in-out ${
                        isLoading || !isReady ? 'bg-gray-400 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                >
                    {isLoading ? 'Saving...' : !isReady ? 'Connecting to Database...' : (mode === 'edit' ? 'Update Milestone' : 'Add Milestone')}
                </button>
                {message && (
                    <p className="text-center text-sm text-green-600 mt-2">{message}</p>
                )}
            </form>
        </div>
    );
};

export default MilestoneForm;