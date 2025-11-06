import React from 'react';

const CardTitle = ({ title, icon: Icon }) => (
    <div className="flex items-center space-x-2 p-3 bg-amber-600 rounded-t-xl shadow-lg">
        <Icon className="w-5 h-5 text-white" />
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider">{title}</h2>
    </div>
);

export default CardTitle;