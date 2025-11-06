import React, { useState } from 'react';
import { ref, set, push, serverTimestamp } from 'firebase/database'; // Realtime DB Imports
import { Calendar, X, Plus, Users, Trash2 } from 'lucide-react'; 
import CardTitle from '../ui/CardTitle.jsx';
import InputField from '../ui/InputField.jsx';
import SelectField from '../ui/SelectField.jsx';
import { 
    INITIAL_AGENDA_STATE, 
    PILAR_OPTIONS, 
    TIPO_DE_ACTO_OPTIONS, 
    SECTOR_OPTIONS, 
    CONDICION_OPTIONS, 
    AGENDA_OPTIONS, 
    ANO_OPTIONS, 
    ALL_YEAR_FILTER,
    // NEW IMPORTS
    STAKEHOLDER_TYPE_OPTIONS, 
    STAKEHOLDER_AMBITO_OPTIONS,
} from '../../utils/constants.js'; 
import { getDbPaths } from '../../services/firebase.js'; 

// Default state for a single stakeholder entry
const INITIAL_STAKEHOLDER_STATE = {
    // Uses the first option in the constants as the default type
    name: '',
    type: Object.values(STAKEHOLDER_TYPE_OPTIONS)[0], 
    ambito: Object.values(STAKEHOLDER_AMBITO_OPTIONS)[0], 
};

const AgendaForm = ({ userId, db, mode = 'add', initialData = null, onClose }) => {
    // Initialize formData, ensuring 'stakeholders' is an array if null
    const initialFormData = initialData ? 
        { ...initialData, stakeholders: initialData.stakeholders || [] } : 
        INITIAL_AGENDA_STATE;
        
    const [formData, setFormData] = useState(initialFormData);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    
    // State for the temporary single stakeholder entry
    const [newStakeholder, setNewStakeholder] = useState(INITIAL_STAKEHOLDER_STATE);

    const isReady = !!db && !!userId; // Safety check for button state
    const formTitle = mode === 'edit' ? `Edit Agenda Item: ${initialData?.nombre}` : 'Form: Add New Agenda Item';

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleStakeholderChange = (e) => {
        const { name, value } = e.target;
        setNewStakeholder(prev => ({ ...prev, [name]: value }));
    };
    
    const addStakeholder = (e) => {
        e.preventDefault();
        
        // Basic validation
        if (!newStakeholder.name.trim()) {
            setMessage('Stakeholder name cannot be empty.');
            return;
        }
        
        const validTypes = Object.values(STAKEHOLDER_TYPE_OPTIONS);
        const validType = validTypes.includes(newStakeholder.type) ? newStakeholder.type : validTypes[0];

        const validAmbitos = Object.values(STAKEHOLDER_AMBITO_OPTIONS);
        const validAmbito = validAmbitos.includes(newStakeholder.ambito) ? newStakeholder.ambito : validAmbitos[0];

        const stakeholderToAdd = {
            id: Date.now(), // Use timestamp for unique client-side ID
            ...newStakeholder,
            type: validType,
            ambito: validAmbito,
        };

        setFormData(prev => ({
            ...prev,
            stakeholders: [...prev.stakeholders, stakeholderToAdd]
        }));
        
        setNewStakeholder(INITIAL_STAKEHOLDER_STATE); // Reset form
        setMessage('');
    };
    
    const removeStakeholder = (id) => {
        setFormData(prev => ({
            ...prev,
            stakeholders: prev.stakeholders.filter(s => s.id !== id)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!isReady) return; 

        setIsLoading(true);
        setMessage('');

        try {
            const path = getDbPaths().agenda;
            
            // Clean up temporary client-side IDs before submission
            const cleanData = {
                ...formData,
                // Remove client-side 'id' property from stakeholders before saving
                stakeholders: (formData.stakeholders || []).map(({ id, ...rest }) => rest)
            };

            if (mode === 'edit' && initialData?.id) {
                // UPDATE Logic
                const itemRef = ref(db, `${path}/${initialData.id}`);
                await set(itemRef, {
                    ...cleanData,
                    updatedAt: serverTimestamp(),
                });
                setMessage('Agenda Item updated successfully!');
            } else {
                // ADD Logic
                const newItemRef = push(ref(db, path));
                await set(newItemRef, {
                    ...cleanData,
                    id: newItemRef.key, 
                    createdAt: serverTimestamp(),
                    createdBy: userId,
                });
                setMessage('Agenda Item added successfully!');
            }

            setTimeout(onClose, 1000); // Close form after successful operation
        } catch (error) {
            console.error(`Error ${mode} Agenda document in Realtime DB: `, error);
            setMessage(`Failed to ${mode} item. Check console for details.`);
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden max-w-4xl mx-auto">
            <div className="flex justify-between items-center">
                <CardTitle title={formTitle} icon={Calendar} />
                <button onClick={onClose} className="p-3 text-gray-500 hover:text-gray-900 transition" title="Close Form">
                    <X className="w-5 h-5" />
                </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
                
                {/* Primary Fields */}
                <InputField label="Nombre" name="nombre" value={formData.nombre} onChange={handleFormChange} />
                <InputField label="Solicitud" name="solicitud" value={formData.solicitud} onChange={handleFormChange} rows={2} />
                
                <div className="grid grid-cols-2 gap-4">
                    <SelectField label="Pilar" name="pilar" options={PILAR_OPTIONS} value={formData.pilar} onChange={handleFormChange} />
                    <SelectField label="Tipo de Acto" name="tipoDeActo" options={TIPO_DE_ACTO_OPTIONS} value={formData.tipoDeActo} onChange={handleFormChange} />
                </div>
                
                <InputField label="Impacto" name="impacto" value={formData.impacto} onChange={handleFormChange} rows={2} />
                
                <div className="grid grid-cols-2 gap-4">
                    <SelectField label="Sector" name="sector" options={SECTOR_OPTIONS} value={formData.sector} onChange={handleFormChange} />
                    <InputField label="Institución" name="institucion" value={formData.institucion} onChange={handleFormChange} />
                </div>
                
                {/* ADDED: Situacion Field */}
                <InputField 
                    label="Situación (Status Update)" 
                    name="situacion" 
                    value={formData.situacion} 
                    onChange={handleFormChange} 
                    rows={4} // Multi-line input for status
                />

                <div className="grid grid-cols-2 gap-4"> 
                    <SelectField label="Condición" name="condicion" options={CONDICION_OPTIONS} value={formData.condicion} onChange={handleFormChange} />
                    <SelectField label="Agenda" name="agenda" options={AGENDA_OPTIONS} value={formData.agenda} onChange={handleFormChange} />
                </div>

                <div className="grid grid-cols-2 gap-4"> 
                    <SelectField 
                        label="Año" 
                        name="ano" 
                        options={ANO_OPTIONS.filter(opt => opt !== ALL_YEAR_FILTER)} 
                        value={formData.ano} 
                        onChange={handleFormChange} 
                    />
                </div>

                <InputField label="Ayuda Memoria (URL)" name="ayudaMemoria" type="url" value={formData.ayudaMemoria} onChange={handleFormChange} required={false} />

                {/* --- Stakeholder Entry Section --- */}
                <div className="border-t pt-4 mt-4">
                    <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
                        <Users className="w-5 h-5 mr-2 text-sky-600" />
                        Stakeholder Management ({formData.stakeholders.length})
                    </h3>
                    
                    {/* Stakeholder Input Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 items-end bg-gray-50 p-4 rounded-lg">
                         <div className="md:col-span-1">
                            <InputField 
                                label="Stakeholder Name" 
                                name="name" 
                                value={newStakeholder.name} 
                                onChange={handleStakeholderChange} 
                                required={false} 
                            />
                        </div>
                        <SelectField 
                            label="Classification" 
                            name="type" 
                            options={Object.values(STAKEHOLDER_TYPE_OPTIONS)} 
                            value={newStakeholder.type} 
                            onChange={handleStakeholderChange} 
                        />
                         <SelectField 
                            label="Scope (National/International)" 
                            name="ambito" 
                            options={Object.values(STAKEHOLDER_AMBITO_OPTIONS)} 
                            value={newStakeholder.ambito} 
                            onChange={handleStakeholderChange} 
                        />
                        <button
                            type="button"
                            onClick={addStakeholder}
                            className="w-full flex justify-center items-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-sky-600 hover:bg-sky-700 transition duration-300 shadow-md h-10"
                            title="Add Stakeholder"
                        >
                            <Plus className="w-4 h-4 mr-1" /> Add
                        </button>
                    </div>

                    {/* Stakeholder List Display */}
                    <div className="max-h-40 overflow-y-auto border rounded-lg p-2 bg-white">
                        {formData.stakeholders.length === 0 ? (
                            <p className="text-center text-sm text-gray-500 p-2">No stakeholders added yet.</p>
                        ) : (
                            <ul className="space-y-1">
                                {formData.stakeholders.map((s, index) => (
                                    <li key={s.id} className="flex justify-between items-center bg-gray-50 p-2 rounded-md hover:bg-gray-100">
                                        <span className="text-sm font-medium text-gray-700 w-1/2 truncate" title={s.name}>{index + 1}. {s.name}</span>
                                        {/* Use replace to display "civil society and ngos" nicely */}
                                        <span className="text-xs text-gray-500 w-1/4 capitalize">{s.type.replace(/_/g, ' ')}</span>
                                        <span className="text-xs text-gray-500 w-1/4 capitalize">{s.ambito}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeStakeholder(s.id)}
                                            className="text-red-500 hover:text-red-700 p-1"
                                            title="Remove Stakeholder"
                                        >
                                            <Trash2 className="w-3 h-3" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* Submit Button */}
                <button
                    type="submit"
                    disabled={isLoading || !isReady}
                    className={`w-full flex justify-center items-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white transition duration-300 ease-in-out ${
                        isLoading || !isReady ? 'bg-gray-400 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                >
                    {isLoading ? 'Saving...' : !isReady ? 'Connecting to Database...' : (mode === 'edit' ? 'Update Item' : 'Add Item')}
                </button>
                {message && (
                    <p className="text-center text-sm text-green-600 mt-2">{message}</p>
                )}
            </form>
        </div>
    );
};

export default AgendaForm;