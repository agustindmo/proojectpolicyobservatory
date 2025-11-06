import React, { useState, useEffect, useMemo } from 'react';
import { ref, onValue } from 'firebase/database';
import { BarChart2, Loader2, Target, LayoutList, Search, ArrowUp, ArrowDown } from 'lucide-react'; 
import { getDbPaths } from '../../services/firebase.js';
import CardTitle from '../ui/CardTitle.jsx';
import SelectField from '../ui/SelectField.jsx';
import { ANO_OPTIONS, ALL_YEAR_FILTER, MILESTONE_COLUMN_OPTIONS_MAP, ALL_FILTER_OPTION } from '../../utils/constants.js';

// Define Table Structure and MetaData - UPDATED to include Link
const MILESTONE_COLUMNS = [
    { label: "Nombre", key: "nombre", sortable: true, filterable: true, type: 'string' },        
    { label: "OKRs", key: "OKRs", sortable: true, filterable: true, type: 'string' },           
    { label: "Institución", key: "institucion", sortable: true, filterable: true, type: 'string' },
    { label: "Ámbito", key: "ambito", sortable: true, filterable: true, optionsKey: 'ambito', type: 'string' }, 
    { label: "Tipo de Acto", key: "tipoDeActo", sortable: true, filterable: true, optionsKey: 'tipoDeActo', type: 'string' }, 
    { label: "Año", key: "ano", sortable: true, filterable: true, optionsKey: 'ano', type: 'string' },      
    { label: "Ahorro ($)", key: "ahorro", sortable: true, filterable: true, type: 'number' },    
    { label: "Link", key: "archivo", sortable: false, filterable: true, type: 'string' }, // ADDED: Link Column
];

// --- Utility Components ---

const snapshotToArray = (snapshot) => {
    if (!snapshot.exists()) return [];
    const val = snapshot.val();
    return Object.keys(val).map(key => ({
        id: key,
        ...val[key],
    }));
};

const formatCurrency = (value) => {
    const numericValue = parseFloat(value) || 0;
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(numericValue);
};

// Horizontal Chart for OKRs (Unchanged)
const OKRHorizontalBarChart = ({ data }) => {
    const sortedCounts = Object.entries(data)
        .sort(([, countA], [, countB]) => countB - countA);

    if (sortedCounts.length === 0) {
        return <p className="text-gray-500 text-center py-4">No OKR data available.</p>;
    }
    
    const maxCount = sortedCounts[0] ? sortedCounts[0][1] : 1; 

    return (
        <div className="p-6 space-y-4">
            {sortedCounts.map(([okr, count]) => {
                const barLength = (count / maxCount) * 100;
                return (
                    <div key={okr} className="flex flex-col">
                        <div className="text-sm font-medium text-gray-800 mb-1 truncate" title={okr}>
                            {okr}
                        </div>
                        <div className="flex items-center space-x-3">
                            <div className="flex-1 bg-gray-200 rounded-full h-4">
                                <div 
                                    className="bg-sky-600 h-4 rounded-full transition-all duration-500" 
                                    style={{ width: `${barLength}%` }}
                                ></div>
                            </div>
                            <span className="text-lg font-bold text-sky-700 w-10 text-right">
                                {count}
                            </span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

// Custom Table Header Component with controls (Unchanged)
const TableHeaderWithControls = ({ column, currentSort, onSortChange, onFilterChange, filterOptions, currentFilters }) => {
    const isSorted = currentSort.key === column.key;
    const sortIcon = isSorted ? (currentSort.direction === 'asc' ? <ArrowUp className="w-3 h-3 ml-1" /> : <ArrowDown className="w-3 h-3 ml-1" />) : null;
    
    // Determine filter options dynamically for dropdowns
    let options = [];
    if (column.filterable && column.optionsKey) {
         options = filterOptions[column.optionsKey] || [];
    }
    
    // Check if filter should be a text input (no optionsKey)
    const isTextInputFilter = !column.optionsKey;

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
                         // Text Input for fields like Nombre, Institucion, OKRs, Ahorro ($)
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


// --- Main Objectives Dashboard Component ---
const ObjectivesDashboard = ({ db }) => { 
    const [milestones, setMilestones] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    // State for Search, Filters, and Sort
    const [yearFilter, setYearFilter] = useState(ALL_YEAR_FILTER); // Kept as primary year filter
    const [filters, setFilters] = useState({});
    const [sort, setSort] = useState({ key: 'nombre', direction: 'asc' });

    // 1. Fetch Milestones Data
    useEffect(() => {
        if (!db) return;

        const milestonesRef = ref(db, getDbPaths().milestones); 

        const unsubscribe = onValue(milestonesRef, (snapshot) => {
            try {
                const fetchedMilestones = snapshotToArray(snapshot).map(data => ({
                    ...data,
                    ahorro: typeof data.ahorro === 'number' ? data.ahorro : (parseFloat(data.ahorro) || 0),
                    ano: data.ano?.toString() || 'N/A', 
                    OKRs: data.OKRs || 'N/A',
                }));
                setMilestones(fetchedMilestones);
                setIsLoading(false);
            } catch (error) {
                console.error("Error processing snapshot data for Objectives:", error);
            }
        }, (error) => {
            console.error("Error fetching milestones for Objectives:", error);
            setIsLoading(false);
        });

        return () => unsubscribe(); 
    }, [db]);

    // 2. Data Processing and Filtering
    const { filteredMilestones, okrCounts } = useMemo(() => {
        // Step 1: Apply Year Filter (This primary filter always runs first)
        let finalData = yearFilter === ALL_YEAR_FILTER
            ? milestones
            : milestones.filter(item => item.ano === yearFilter);

        // Step 2: Apply Column Filters/Searches
        finalData = finalData.filter(item => {
            for (const column of MILESTONE_COLUMNS) {
                const key = column.key;
                const filterValue = filters[key];

                if (!filterValue || filterValue === ALL_FILTER_OPTION) continue;

                const itemValue = String(item[key] || '');

                if (!column.optionsKey) { // Text Input Filter (partial match)
                    if (!itemValue.toLowerCase().includes(filterValue.toLowerCase())) {
                        return false;
                    }
                } else if (itemValue !== filterValue) { // Dropdown Filter (exact match)
                    return false;
                }
            }
            return true;
        });

        // Step 3: Sorting
        if (sort.key) {
            finalData.sort((a, b) => {
                const column = MILESTONE_COLUMNS.find(c => c.key === sort.key);
                const aValue = a[sort.key] || (column?.type === 'number' ? -Infinity : '');
                const bValue = b[sort.key] || (column?.type === 'number' ? -Infinity : '');
                
                if (column?.type === 'number') {
                    return (sort.direction === 'asc' ? 1 : -1) * (aValue - bValue);
                } else {
                    return (sort.direction === 'asc' ? 1 : -1) * String(aValue).localeCompare(String(bValue));
                }
            });
        }

        // Step 4: OKR Count Aggregation
        const okrCounts = {};
        finalData.forEach(item => {
            const okrKey = item.OKRs.trim() || 'N/A'; 
            okrCounts[okrKey] = (okrCounts[okrKey] || 0) + 1;
        });

        return {
            filteredMilestones: finalData,
            okrCounts: okrCounts,
        };
    }, [milestones, yearFilter, filters, sort]);
    
    // Recalculate total ahorro based on filtered data
    const totalAhorro = filteredMilestones.reduce((sum, item) => sum + item.ahorro, 0);

    const handleSortChange = (key) => {
        setSort(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({
            ...prev,
            [key]: value
        }));
    };

    const handlePrimaryYearChange = (e) => {
        const value = e.target.value;
        setYearFilter(value);
        // Sync the primary year filter with the column filter
        setFilters(prev => ({ 
            ...prev, 
            ano: value 
        })); 
    };


    if (isLoading) {
        return (
            <div className="flex justify-center items-center p-8">
                <Loader2 className="w-8 h-8 text-amber-600 animate-spin" />
                <p className="ml-3 text-gray-600">Loading Objectives Data...</p>
            </div>
        );
    }
    
    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-6 flex items-center">
                <Target className="w-8 h-8 mr-3 text-amber-600" />
                Strategic Objectives (Milestones) Overview
            </h1>
            
            {/* Filter Container */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
                {/* Year Filter (Primary Control) */}
                <div className="bg-white rounded-xl shadow p-4 sm:max-w-xs flex-grow sm:flex-grow-0">
                    <SelectField 
                        label="Filter Milestones by Year" 
                        name="yearFilter" 
                        options={ANO_OPTIONS} 
                        value={yearFilter} 
                        onChange={handlePrimaryYearChange}
                    />
                </div>
            </div>
            
            {/* 1. Milestones Table (Read-only) */}
            <div className="bg-white rounded-xl shadow-xl overflow-hidden mb-8">
                <CardTitle title={`Milestones Data (${filteredMilestones.length} items)`} icon={LayoutList} />
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                {MILESTONE_COLUMNS.map(column => (
                                    <TableHeaderWithControls
                                        key={column.key}
                                        column={column}
                                        currentSort={sort}
                                        onSortChange={handleSortChange}
                                        onFilterChange={handleFilterChange}
                                        filterOptions={MILESTONE_COLUMN_OPTIONS_MAP}
                                        currentFilters={filters}
                                    />
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredMilestones.length > 0 ? (
                                filteredMilestones.map(item => (
                                    <tr key={item.id} className="hover:bg-amber-50/30">
                                        <td className="px-6 py-2 text-sm font-medium text-gray-900 truncate max-w-[150px]" title={item.nombre}>{item.nombre}</td>
                                        <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.OKRs}>{item.OKRs}</td>
                                        <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[120px]" title={item.institucion}>{item.institucion}</td>
                                        <td className="px-6 py-2 text-sm text-gray-500">{item.ambito}</td>
                                        <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.tipoDeActo}>{item.tipoDeActo}</td>
                                        <td className="px-6 py-2 text-sm text-gray-500">{item.ano}</td>
                                        <td className="px-6 py-2 text-sm text-green-700 font-semibold">{formatCurrency(item.ahorro)}</td>
                                        
                                        {/* ADDED: Link Column Rendering */}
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
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan={MILESTONE_COLUMNS.length} className="px-6 py-4 text-center text-gray-500">No milestones found for the selected criteria.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 2. OKRs Counter/Chart Section */}
            <div className="bg-white rounded-xl shadow-xl overflow-hidden mb-8">
                <CardTitle title={`OKR Breakdown (${yearFilter})`} icon={BarChart2} />
                <OKRHorizontalBarChart data={okrCounts} />
            </div>
        </div>
    );
};

export default ObjectivesDashboard;