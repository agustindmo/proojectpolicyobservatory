import React, { useState, useEffect, useMemo } from 'react';
import { ref, onValue, remove, update } from 'firebase/database';
import { PlusCircle, Loader2, Search, ArrowUp, ArrowDown, Download } from 'lucide-react';
import { getDbPaths } from '../../services/firebase.js';
import AgendaTableRow from './AgendaTableRow.jsx';
import MilestoneTableRow from './MilestoneTableRow.jsx'; 
import { AGENDA_COLUMN_OPTIONS_MAP, MILESTONE_COLUMN_OPTIONS_MAP, ALL_FILTER_OPTION } from '../../utils/constants.js';

// Import jspdf and jspdf-autotable (required for PDF generation)
import jsPDF from 'jspdf';
import 'jspdf-autotable'; // This modifies the jsPDF prototype

// Define Table Structure and MetaData
const AGENDA_COLUMNS = [
    { label: "Nombre", key: "nombre", sortable: true, filterable: true, type: 'string' }, // Filterable via input
    { label: "Pilar", key: "pilar", sortable: true, filterable: true, optionsKey: 'pilar', type: 'string' },
    { label: "Tipo de Acto", key: "tipoDeActo", sortable: true, filterable: true, optionsKey: 'tipoDeActo', type: 'string' },
    { label: "Sector", key: "sector", sortable: true, filterable: true, optionsKey: 'sector', type: 'string' }, // ADDED
    { label: "Situación (Status)", key: "situacion", sortable: false, filterable: true, type: 'string' }, // ADDED
    { label: "Impacto", key: "impacto", sortable: true, filterable: true, type: 'string' }, // Filterable via input
    { label: "Institución", key: "institucion", sortable: true, filterable: true, type: 'string' }, // Filterable via input
    { label: "Condición", key: "condicion", sortable: true, filterable: true, optionsKey: 'condicion', type: 'string' },
    { label: "Agenda", key: "agenda", sortable: true, filterable: true, optionsKey: 'agenda', type: 'string' },
    { label: "Año", key: "ano", sortable: true, filterable: true, optionsKey: 'ano', type: 'string' }, 
    { label: "Acciones", key: "actions", sortable: false, filterable: false, type: 'none' },
];

const MILESTONE_COLUMNS = [
    { label: "Nombre", key: "nombre", sortable: true, filterable: true, type: 'string' },
    { label: "OKRs", key: "OKRs", sortable: true, filterable: true, type: 'string' },
    { label: "Institución", key: "institucion", sortable: true, filterable: true, type: 'string' },
    { label: "Ámbito", key: "ambito", sortable: true, filterable: true, optionsKey: 'ambito', type: 'string' },
    { label: "Tipo de Acto", key: "tipoDeActo", sortable: true, filterable: true, optionsKey: 'tipoDeActo', type: 'string' },
    { label: "Año", key: "ano", sortable: true, filterable: true, optionsKey: 'ano', type: 'string' },
    { label: "Ahorro ($)", key: "ahorro", sortable: true, filterable: true, type: 'number' },
    { label: "Archivo", key: "archivo", sortable: false, filterable: false, type: 'string' }, // ADDED: Link column
    { label: "Acciones", key: "actions", sortable: false, filterable: false, type: 'none' },
];


const TabButton = ({ isActive, onClick, children }) => (
    <button
        onClick={onClick}
        className={`px-4 py-2 text-sm font-semibold transition-all duration-300 rounded-t-lg 
            ${isActive 
                ? 'bg-amber-600 text-white shadow-md' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`
        }
    >
        {children}
    </button>
);

const PolicyTable = ({ db, onOpenForm, userId }) => {
    const [activeTab, setActiveTab] = useState('agenda');
    const [agendaItems, setAgendaItems] = useState([]);
    const [milestones, setMilestones] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // State for Search, Filters, and Sort for Agenda
    const [agendaSearchTerm, setAgendaSearchTerm] = useState('');
    const [agendaFilters, setAgendaFilters] = useState({});
    const [agendaSort, setAgendaSort] = useState({ key: 'nombre', direction: 'asc' });

    // State for Search, Filters, and Sort for Milestones
    const [milestoneSearchTerm, setMilestoneSearchTerm] = useState('');
    const [milestoneFilters, setMilestoneFilters] = useState({});
    const [milestoneSort, setMilestoneSort] = useState({ key: 'nombre', direction: 'asc' });

    // Helper to convert Realtime DB snapshot object to an array
    const snapshotToArray = (snapshot) => {
        if (!snapshot.exists()) return [];
        const val = snapshot.val();
        return Object.keys(val).map(key => ({
            id: key,
            ...val[key],
        }));
    };

    // 1. Data Fetching and Subscription Management
    useEffect(() => {
        if (!db) {
            setIsLoading(true);
            return;
        }
        
        setIsLoading(true); 

        const agendaRef = ref(db, getDbPaths().agenda);
        const milestonesRef = ref(db, getDbPaths().milestones);
        let unsubs = [];

        // Agenda Subscription
        const unsubAgenda = onValue(agendaRef, (snapshot) => {
            try {
                const items = snapshotToArray(snapshot);
                setAgendaItems(items);
                setIsLoading(false);
            } catch (e) {
                console.error("Error processing Agenda snapshot:", e);
                setIsLoading(false);
            }
        }, (error) => {
             console.error("Agenda Subscription Error:", error);
             setIsLoading(false);
        });
        unsubs.push(unsubAgenda);


        // Milestones Subscription
        const unsubMilestones = onValue(milestonesRef, (snapshot) => {
            try {
                const items = snapshotToArray(snapshot);
                setMilestones(items);
                setIsLoading(false);
            } catch (e) {
                console.error("Error processing Milestones snapshot:", e);
                setIsLoading(false);
            }
        }, (error) => {
            console.error("Milestones Subscription Error:", error);
            setIsLoading(false);
        });
        unsubs.push(unsubMilestones);
        
        return () => {
            console.log("Cleaning up PolicyTable subscriptions.");
            unsubs.forEach(unsub => unsub());
        };
    }, [db]);


    // Generic Data Filter/Sort Logic
    const processTableData = (data, searchTerm, filters, sort, columns) => {
        // 1. Filtering
        let filteredData = data.filter(item => {
            // Column Filters (applies to all filterable columns)
            for (const column of columns) {
                const key = column.key;
                const filterValue = filters[key];
                
                if (!filterValue || filterValue === ALL_FILTER_OPTION) continue;

                const itemValue = String(item[key] || '');

                // Text field search/filter (partial match)
                if (!column.optionsKey) {
                    if (!itemValue.toLowerCase().includes(filterValue.toLowerCase())) {
                        return false;
                    }
                } 
                // Dropdown filter (exact match)
                else if (itemValue !== filterValue) {
                    return false;
                }
            }
            return true;
        });

        // 2. Sorting
        if (sort.key) {
            filteredData.sort((a, b) => {
                const column = columns.find(c => c.key === sort.key);
                const aValue = a[sort.key] || (column?.type === 'number' ? -Infinity : '');
                const bValue = b[sort.key] || (column?.type === 'number' ? -Infinity : '');
                
                if (column?.type === 'number') {
                    return (sort.direction === 'asc' ? 1 : -1) * (aValue - bValue);
                } else {
                    return (sort.direction === 'asc' ? 1 : -1) * String(aValue).localeCompare(String(bValue));
                }
            });
        }
        return filteredData;
    };

    const finalAgendaItems = useMemo(() => processTableData(agendaItems, agendaSearchTerm, agendaFilters, agendaSort, AGENDA_COLUMNS), [agendaItems, agendaSearchTerm, agendaFilters, agendaSort]);
    const finalMilestones = useMemo(() => processTableData(milestones, milestoneSearchTerm, milestoneFilters, milestoneSort, MILESTONE_COLUMNS), [milestones, milestoneSearchTerm, milestoneFilters, milestoneSort]);


    // 2. Data Handlers (Delete and Update for the Table Rows) - unchanged
    const handleDelete = async (collectionName, id) => {
        if (db && window.confirm(`Are you sure you want to delete this ${collectionName} item?`)) { 
            try {
                const itemRef = ref(db, `${getDbPaths()[collectionName]}/${id}`);
                await remove(itemRef); // Realtime DB remove
            } catch (e) {
                console.error("Error deleting document:", e);
            }
        }
    };

    const handleUpdate = async (collectionName, id, updatedData) => {
        if (!db) return;
        try {
            const itemRef = ref(db, `${getDbPaths()[collectionName]}/${id}`);
            await update(itemRef, updatedData); // Realtime DB update
        } catch (e) {
            console.error("Error updating document:", e);
        }
    };
    
    // Custom Table Header Component with controls
    const TableHeaderWithControls = ({ column, currentSort, onSortChange, onFilterChange, filterOptions, currentFilters, dataItems }) => {
        if (column.key === 'actions') {
            return (
                <th key={column.key} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {column.label}
                </th>
            );
        }
        
        const isSorted = currentSort.key === column.key;
        const sortIcon = isSorted ? (currentSort.direction === 'asc' ? <ArrowUp className="w-3 h-3 ml-1" /> : <ArrowDown className="w-3 h-3 ml-1" />) : null;
        
        // Determine filter options dynamically
        let options = [];
        if (column.filterable) {
            if (column.optionsKey) {
                 // Use predefined options for static lists
                options = filterOptions[column.optionsKey] || [];
            } else {
                // Generate dynamic options for text fields (not strictly needed in this context, but kept for robustness)
                const uniqueValues = [...new Set(dataItems.map(item => String(item[column.key] || 'N/A')))];
                options = uniqueValues.filter(v => v !== 'N/A' && v !== '').sort();
            }
        }
        
        // Check if filter should be a text input (no optionsKey or special handling for dynamic text fields)
        const isTextInputFilter = !column.optionsKey || (column.key === 'institucion' || column.key === 'impacto' || column.key === 'nombre' || column.key === 'OKRs' || column.key === 'ahorro' || column.key === 'situacion'); // Explicit text fields
        
        return (
            <th 
                key={column.key} 
                className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap"
            >
                <div className="flex flex-col space-y-1">
                    {/* Sort Control */}
                    <div className="flex items-center">
                        <span 
                            className={`cursor-pointer font-medium ${column.sortable ? 'hover:text-gray-900 transition-colors' : ''}`}
                            onClick={() => column.sortable && onSortChange(column.key)}
                        >
                            {column.label}
                        </span>
                        {sortIcon}
                    </div>
                    
                    {/* Filter/Search Control */}
                    {column.filterable && (
                        isTextInputFilter ? (
                            // Text Input for fields like Nombre, Institucion, Impacto, Situacion
                            <input
                                type="text"
                                placeholder={`Search ${column.label}`}
                                value={currentFilters[column.key] || ''}
                                onChange={(e) => onFilterChange(column.key, e.target.value)}
                                className="text-xs p-1 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500 min-w-[100px] text-gray-700"
                            />
                        ) : (
                            // Select Dropdown for predefined options
                            <select
                                value={currentFilters[column.key] || ALL_FILTER_OPTION}
                                onChange={(e) => onFilterChange(column.key, e.target.value)}
                                className="text-xs p-1 border border-gray-300 rounded-lg bg-white focus:ring-amber-500 focus:border-amber-500 min-w-[100px] text-gray-700"
                            >
                                <option value={ALL_FILTER_OPTION}>{ALL_FILTER_OPTION}</option>
                                {options.map(option => (
                                    <option key={option} value={option}>{option}</option>
                                ))}
                            </select>
                        )
                    )}
                </div>
            </th>
        );
    };

    // 3. REAL PDF Download Function 
    const exportTableToPDF = (data, columns, filename) => {
        if (data.length === 0) {
            alert(`No data available to download for ${filename.replace('.pdf', '')}.`);
            return;
        }

        const doc = new jsPDF({ orientation: 'l' }); 

        // Filter columns to exclude 'Acciones' and map headers/body
        const filteredColumns = columns.filter(col => col.key !== 'actions');
        
        const head = [filteredColumns.map(col => col.label)];
        const body = data.map(item => {
            return filteredColumns.map(col => {
                const value = item[col.key];
                // Apply formatting for currency field
                if (col.key === 'ahorro' && typeof value === 'number') {
                    // Use Intl.NumberFormat to format the currency
                    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
                }
                // Display 'View Link' for URL fields
                 if (col.key === 'archivo' || col.key === 'ayudaMemoria') {
                    return value ? 'View Link' : 'N/A';
                }
                // Truncate situacion if too long for PDF
                if (col.key === 'situacion' && typeof value === 'string' && value.length > 50) {
                    return value.substring(0, 47) + '...';
                }
                return String(value || '');
            });
        });

        // Use autoTable plugin
        doc.autoTable({
            head: head,
            body: body,
            startY: 15,
            theme: 'striped',
            headStyles: { fillColor: [245, 158, 11] }, // Amber color for header
            didDrawPage: function (data) {
                // Header/Title
                doc.setFontSize(18);
                doc.text(filename.replace('.pdf', ''), data.settings.margin.left, 10);
            }
        });

        doc.save(filename);
    };
    
    // Wrapper to handle the correct data/columns based on tab
    const handleDownload = (tab) => {
        if (tab === 'agenda') {
            exportTableToPDF(finalAgendaItems, AGENDA_COLUMNS, 'Agenda_Items.pdf');
        } else if (tab === 'milestones') {
            exportTableToPDF(finalMilestones, MILESTONE_COLUMNS, 'Milestones_Logros.pdf');
        }
    };


    // 4. Render Logic
    const renderTable = () => {
        if (isLoading) {
            return (
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="w-6 h-6 text-amber-600 animate-spin" />
                    <p className="ml-3 text-gray-600">Loading policy records...</p>
                </div>
            );
        }

        const isAgenda = activeTab === 'agenda';
        const columns = isAgenda ? AGENDA_COLUMNS : MILESTONE_COLUMNS;
        const finalItems = isAgenda ? finalAgendaItems : finalMilestones;
        const rawItems = isAgenda ? agendaItems : milestones;
        const currentSort = isAgenda ? agendaSort : milestoneSort;
        const setCurrentSort = isAgenda ? setAgendaSort : setMilestoneSort;
        const currentFilters = isAgenda ? agendaFilters : milestoneFilters;
        const setCurrentFilters = isAgenda ? setAgendaFilters : setMilestoneFilters;
        const filterMap = isAgenda ? AGENDA_COLUMN_OPTIONS_MAP : MILESTONE_COLUMN_OPTIONS_MAP;

        const handleSortChange = (key) => {
            setCurrentSort(prev => ({
                key,
                direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
            }));
        };

        const handleFilterChange = (key, value) => {
            setCurrentFilters(prev => ({
                ...prev,
                [key]: value
            }));
        };

        return (
            <>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                {columns.map(column => (
                                    <TableHeaderWithControls
                                        key={column.key}
                                        column={column}
                                        currentSort={currentSort}
                                        onSortChange={handleSortChange}
                                        onFilterChange={handleFilterChange}
                                        filterOptions={filterMap}
                                        currentFilters={currentFilters}
                                        dataItems={rawItems} 
                                    />
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {finalItems.length > 0 ? (
                                isAgenda ? (
                                    finalItems.map(item => (
                                        <AgendaTableRow
                                            key={item.id}
                                            item={item}
                                            onEdit={() => onOpenForm('agenda', item)}
                                            onDelete={() => handleDelete('agenda', item.id)}
                                            onSave={handleUpdate}
                                        />
                                    ))
                                ) : (
                                    finalItems.map(item => (
                                        <MilestoneTableRow
                                            key={item.id}
                                            item={item}
                                            onEdit={() => onOpenForm('milestone', item)}
                                            onDelete={() => handleDelete('milestones', item.id)}
                                            onSave={handleUpdate}
                                        />
                                    ))
                                )
                            ) : (
                                <tr><td colSpan={columns.length} className="px-6 py-4 text-center text-gray-500">No records found matching criteria.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </>
        );
    };


    return (
        <div className="bg-white rounded-xl shadow-xl overflow-hidden">
            <div className="p-4 flex flex-col md:flex-row md:justify-between md:items-center bg-gray-100 border-b space-y-4 md:space-y-0">
                <div className="space-x-2">
                    <TabButton isActive={activeTab === 'agenda'} onClick={() => setActiveTab('agenda')}>
                        Agenda Items
                    </TabButton>
                    <TabButton isActive={activeTab === 'milestones'} onClick={() => setActiveTab('milestones')}>
                        Milestones (Logros)
                    </TabButton>
                </div>
                <div className="flex space-x-2">
                    {/* Agenda Controls (Swapped order) */}
                    {activeTab === 'agenda' && (
                        <>
                            <button
                                onClick={() => onOpenForm('agenda')}
                                className="flex items-center space-x-2 bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700 transition shadow-md"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Add Agenda Item</span>
                            </button>
                            <button
                                onClick={() => handleDownload('agenda')}
                                className="flex items-center space-x-2 bg-gray-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-600 transition shadow-md"
                                title="Download Agenda Table as PDF"
                            >
                                <Download className="w-4 h-4" />
                                <span>Download PDF</span>
                            </button>
                        </>
                    )}
                    {/* Milestone Controls (Swapped order) */}
                    {activeTab === 'milestones' && (
                         <>
                            <button
                                onClick={() => onOpenForm('milestone')}
                                className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition shadow-md"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Add Milestone</span>
                            </button>
                            <button
                                onClick={() => handleDownload('milestones')}
                                className="flex items-center space-x-2 bg-gray-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-600 transition shadow-md"
                                title="Download Milestones Table as PDF"
                            >
                                <Download className="w-4 h-4" />
                                <span>Download PDF</span>
                            </button>
                        </>
                    )}
                </div>
            </div>
            {renderTable()}
        </div>
    );
};

export default PolicyTable;