import React from 'react';
import { Edit, Trash2, Link } from 'lucide-react';
// We do not need Realtime DB imports here because deletion logic is passed via onDelete prop.

const AgendaTableRow = ({ item, onEdit, onDelete }) => {
    return (
        <tr className="hover:bg-amber-50/30">
            <td className="px-6 py-2 text-sm font-medium text-gray-900 truncate max-w-[150px]" title={item.nombre}>{item.nombre}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[100px]" title={item.pilar}>{item.pilar}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.tipoDeActo}>{item.tipoDeActo}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[100px]" title={item.sector}>{item.sector}</td> {/* ADDED: Sector column */}
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[250px]" title={item.situacion}>{item.situacion}</td> {/* ADDED: Situacion column */}
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[200px]" title={item.impacto}>{item.impacto}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.institucion}>{item.institucion}</td>
            <td className="px-6 py-2 text-sm text-gray-500">
                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${item.condicion === 'finalizado' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                    {item.condicion}
                </span>
            </td>
            <td className="px-6 py-2 text-sm text-gray-500">{item.agenda}</td>
            <td className="px-6 py-2 text-sm text-gray-500">{item.ano}</td> {/* ADDED: Year column */}
            
            <td className="px-6 py-2 whitespace-nowrap text-right text-sm font-medium">
                <div className="flex space-x-2">
                    <button
                        onClick={onEdit}
                        className="text-amber-600 hover:text-amber-900 p-1 rounded-full hover:bg-gray-200 transition"
                        title="Edit Record"
                    >
                        <Edit className="w-4 h-4" />
                    </button>
                    <button
                        // The onDelete prop correctly calls the RTDB remove function from PolicyTable.jsx
                        onClick={onDelete} 
                        className="text-red-600 hover:text-red-900 p-1 rounded-full hover:bg-gray-200 transition"
                        title="Delete Record"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                    {item.ayudaMemoria && (
                        <a 
                            href={item.ayudaMemoria} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-900 p-1 rounded-full hover:bg-gray-200 transition"
                            title="View Link"
                        >
                            <Link className="w-4 h-4" />
                        </a>
                    )}
                </div>
            </td>
        </tr>
    );
};

export default AgendaTableRow;