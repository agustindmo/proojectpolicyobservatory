import React from 'react';
import { Edit, Trash2, Link } from 'lucide-react';
// We do not need Realtime DB imports here because deletion logic is passed via onDelete prop.

const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
};

const MilestoneTableRow = ({ item, onEdit, onDelete }) => {
    return (
        <tr className="hover:bg-amber-50/30">
            <td className="px-6 py-2 text-sm font-medium text-gray-900 truncate max-w-[150px]" title={item.nombre}>{item.nombre}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.OKRs}>{item.OKRs}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[120px]" title={item.institucion}>{item.institucion}</td>
            <td className="px-6 py-2 text-sm text-gray-500">{item.ambito}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.tipoDeActo}>{item.tipoDeActo}</td>
            <td className="px-6 py-2 text-sm text-gray-500">{item.ano}</td>
            <td className="px-6 py-2 text-sm text-green-700 font-semibold">{formatCurrency(item.ahorro)}</td>
            
            {/* ADDED: Link column (always visible link/text) */}
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]">
                {item.archivo ? (
                    <a 
                        href={item.archivo} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-900 transition"
                        title="View File Link"
                    >
                        View Link
                    </a>
                ) : 'N/A'}
            </td>

            {/* Actions column (retains edit/delete icons) */}
            <td className="px-6 py-2 whitespace-nowrap text-right text-sm font-medium">
                <div className="flex space-x-2 justify-end">
                    <button
                        onClick={onEdit}
                        className="text-amber-600 hover:text-amber-900 p-1 rounded-full hover:bg-gray-200 transition"
                        title="Edit Record"
                    >
                        <Edit className="w-4 h-4" />
                    </button>
                    <button
                        onClick={onDelete}
                        className="text-red-600 hover:text-red-900 p-1 rounded-full hover:bg-gray-200 transition"
                        title="Delete Record"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </td>
        </tr>
    );
};

export default MilestoneTableRow;