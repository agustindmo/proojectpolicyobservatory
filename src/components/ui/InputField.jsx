import React from 'react';

const InputField = ({ label, name, type = 'text', value, onChange, required = true, rows = 1 }) => (
    <div>
        {/* Use 'htmlFor' to associate the label with the input's ID */}
        <label htmlFor={name} className="block text-sm font-medium text-gray-700">{label}</label>
        {rows > 1 ? (
            <textarea
                id={name} // Use name as ID for label association
                name={name} // Necessary for form data submission
                value={value}
                onChange={onChange}
                required={required}
                rows={rows}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-amber-500 focus:border-amber-500"
            />
        ) : (
            <input
                id={name} // Use name as ID for label association
                name={name} // Necessary for form data submission
                type={type}
                value={value}
                onChange={onChange}
                required={required}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-amber-500 focus:border-amber-500"
            />
        )}
    </div>
);

export default InputField;