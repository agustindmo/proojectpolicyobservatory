import React from 'react';

const SelectField = ({ label, name, options, value, onChange }) => (
    <div>
        {/* Use 'htmlFor' to associate the label with the select's ID */}
        <label htmlFor={name} className="block text-sm font-medium text-gray-700">{label}</label>
        <select
            id={name} // Use name as ID for label association
            name={name} // Necessary for form data submission
            value={value}
            onChange={onChange}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-amber-500 focus:border-amber-500"
        >
            {options.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
            ))}
        </select>
    </div>
);

export default SelectField;