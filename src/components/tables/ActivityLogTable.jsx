// src/components/tables/ActivityLogTable.jsx

import React, { useState, useEffect } from 'react';
import { ref, onValue, remove } from 'firebase/database';
import { PlusCircle, Loader2, Edit, Trash2, Link, Clock, ArrowUp, ArrowDown } from 'lucide-react';
import { getDbPaths } from '../../services/firebase.js';
import CardTitle from '../ui/CardTitle.jsx';
import { 
    ACTIVITY_COLUMN_OPTIONS_MAP, 
    ALL_FILTER_OPTION
} from '../../utils/constants.js';

// Define Table Structure and MetaData
const ACTIVITY_COLUMNS = [
    { label: "Date", key: "date", sortable: true, filterable: true, type: 'string' },
    { label: "Type", key: "activityType", sortable: true, filterable: true, optionsKey: 'activityType', type: 'string' },
    { label: "Institution", key: "institution", sortable: true, filterable: true, type: 'string' },
    { label: "Tema (Agenda)", key: "tema", sortable: true, filterable: true, type: 'string' },
    { label: "Mode", key: "meetingMode", sortable: true, filterable: true, optionsKey: 'meetingMode', type: 'string' }, // Only for meetings
    { label: "Time (min)", key: "timeSpent", sortable: true, filterable: true, type: 'number' }, // Only for meetings
    { label: "Participants", key: "participants", sortable: false, filterable: false, type: 'string' },
    { label: "Document Link", key: "documentLink", sortable: false, filterable: false, type: 'string' },
    { label: "Actions", key: "actions", sortable: false, filterable: false, type: 'none' },
];

const snapshotToArray = (snapshot) => {
    if (!snapshot.exists()) return [];
    const val = snapshot.val();
    return Object.keys(val).map(key => ({
        id: key,
        ...val[key],
    }));
};

// Simple Table Row Component for Activities
const ActivityTableRow = ({ item, onEdit, onDelete }) => {
    const isMeeting = item.activityType === 'meeting';
    
    // Fallback for non-meeting fields
    const meetingMode = isMeeting ? (item.meetingMode || 'N/A') : 'N/A';
    const timeSpent = isMeeting ? (item.timeSpent > 0 ? `${item.timeSpent} min` : '0 min') : 'N/A';
    const participants = isMeeting ? (item.participants || 'N/A') : 'N/A';
    
    return (
        <tr className="hover:bg-sky-50/30">
            <td className="px-6 py-2 text-sm font-medium text-gray-900 whitespace-nowrap">{item.date}</td>
            <td className="px-6 py-2 text-sm text-gray-500 capitalize">{item.activityType}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.institution}>{item.institution || 'N/A'}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.tema}>{item.tema || 'N/A'}</td>
            <td className={`px-6 py-2 text-sm ${isMeeting ? 'text-sky-600' : 'text-gray-400'}`}>{meetingMode}</td>
            <td className="px-6 py-2 text-sm text-gray-500">{timeSpent}</td>
            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[120px]" title={participants}>{participants}</td>
            
            <td className="px-6 py-2 text-sm text-gray-500 whitespace-nowrap">
                {item.documentLink ? (
                    <a 
                        href={item.documentLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-900 transition flex items-center"
                        title="View Document Link"
                    >
                        <Link className="w-4 h-4 mr-1" /> Link
                    </a>
                ) : 'N/A'}
            </td>
            
            <td className="px-6 py-2 whitespace-nowrap text-right text-sm font-medium">
                <div className="flex space-x-2 justify-end">
                    <button
                        onClick={() => onEdit(item)}
                        // Updated text color from amber-600 to sky-600
                        className="text-sky-600 hover:text-sky-900 p-1 rounded-full hover:bg-gray-200 transition"
                        title="Edit Record"
                    >
                        <Edit className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => onDelete(item.id)}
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

// Helper component for table headers with filtering and sorting (copied from PolicyTable)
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
    
    let options = [];
    if (column.filterable) {
        if (column.optionsKey) {
            options = filterOptions[column.optionsKey] || [];
        } else {
            const uniqueValues = [...new Set(dataItems.map(item => String(item[column.key] || 'N/A')))];
            options = uniqueValues.filter(v => v !== 'N/A' && v !== '').sort();
        }
    }
    
    const isTextInputFilter = !column.optionsKey || column.key === 'institution' || column.key === 'tema';
    
    return (
        <th 
            key={column.key} 
            className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap"
        >
            <div className="flex flex-col space-y-1">
                <div className="flex items-center">
                    <span 
                        className={`cursor-pointer font-medium ${column.sortable ? 'hover:text-gray-900 transition-colors' : ''}`}
                        onClick={() => column.sortable && onSortChange(column.key)}
                    >
                        {column.label}
                    </span>
                    {sortIcon}
                </div>
                
                {column.filterable && (
                    isTextInputFilter ? (
                        <input
                            type="text"
                            placeholder={`Search ${column.label}`}
                            value={currentFilters[column.key] || ''}
                            onChange={(e) => onFilterChange(column.key, e.target.value)}
                            // Updated focus ring/border color
                            className="text-xs p-1 border border-gray-300 rounded-lg focus:ring-sky-500 focus:border-sky-500 min-w-[80px] text-gray-700"
                        />
                    ) : (
                        <select
                            value={currentFilters[column.key] || ALL_FILTER_OPTION}
                            onChange={(e) => onFilterChange(column.key, e.target.value)}
                            // Updated focus ring/border color
                            className="text-xs p-1 border border-gray-300 rounded-lg bg-white focus:ring-sky-500 focus:border-sky-500 min-w-[80px] text-gray-700"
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


const ActivityLogTable = ({ db, onOpenForm }) => {
    const [activityItems, setActivityItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filters, setFilters] = useState({});
    const [sort, setSort] = useState({ key: 'date', direction: 'desc' }); // Sort by newest date first

    // 1. Data Fetching and Subscription
    useEffect(() => {
        if (!db) {
            setIsLoading(true);
            return;
        }
        
        setIsLoading(true); 

        const activitiesRef = ref(db, getDbPaths().activities);
        
        const unsubscribe = onValue(activitiesRef, (snapshot) => {
            try {
                const items = snapshotToArray(snapshot);
                setActivityItems(items);
                setIsLoading(false);
            } catch (e) {
                console.error("Error processing Activity snapshot:", e);
                setIsLoading(false);
            }
        }, (error) => {
             console.error("Activity Subscription Error:", error);
             setIsLoading(false);
        });
        
        return () => {
            console.log("Cleaning up ActivityLogTable subscriptions.");
            unsubscribe();
        };
    }, [db]);


    // 2. Data Handlers (Delete)
    const handleDelete = async (id) => {
        if (db && window.confirm(`Are you sure you want to delete this activity log item?`)) { 
            try {
                const itemRef = ref(db, `${getDbPaths().activities}/${id}`);
                await remove(itemRef); 
            } catch (e) {
                console.error("Error deleting activity document:", e);
            }
        }
    };
    

    // 3. Data Filter/Sort Logic
    const filteredAndSortedItems = React.useMemo(() => {
        let finalData = activityItems.filter(item => {
            for (const column of ACTIVITY_COLUMNS) {
                const key = column.key;
                const filterValue = filters[key];
                
                if (!filterValue || filterValue === ALL_FILTER_OPTION) continue;

                const itemValue = String(item[key] || '');
                const targetValue = filterValue;

                // Text fields (Institution, Tema) use partial, case-insensitive match.
                if (!column.optionsKey || column.key === 'institution' || column.key === 'tema') { 
                    if (!itemValue.toLowerCase().includes(targetValue.toLowerCase())) {
                        return false;
                    }
                } else if (itemValue !== targetValue) {
                    return false;
                }
            }
            return true;
        });

        if (sort.key) {
            finalData.sort((a, b) => {
                const column = ACTIVITY_COLUMNS.find(c => c.key === sort.key);
                const aValue = a[sort.key] || (column?.type === 'number' ? -Infinity : '');
                const bValue = b[sort.key] || (column?.type === 'number' ? -Infinity : '');
                
                if (column?.type === 'number') {
                    return (sort.direction === 'asc' ? 1 : -1) * (aValue - bValue);
                } else {
                    return (sort.direction === 'asc' ? 1 : -1) * String(aValue).localeCompare(String(bValue));
                }
            });
        }
        return finalData;
    }, [activityItems, filters, sort]);


    const handleSortChange = (key) => {
        // Toggle sort direction, defaulting to descending for new sort keys (like date)
        setSort(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
        }));
    };

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({
            ...prev,
            [key]: value
        }));
    };


    // 4. Render Logic
    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-48">
                {/* Updated spinner color from amber-600 to sky-600 */}
                <Loader2 className="w-6 h-6 text-sky-600 animate-spin" />
                <p className="ml-3 text-gray-600">Loading activity records...</p>
            </div>
        );
    }
    
    return (
        <div className="bg-white rounded-xl shadow-xl overflow-hidden">
            <div className="p-4 flex justify-between items-center bg-gray-100 border-b">
                <h3 className="text-lg font-semibold text-gray-800">Activity Records ({filteredAndSortedItems.length} items)</h3>
                <button
                    onClick={() => onOpenForm('activity')}
                    // Updated button colors from amber-600/700 to sky-600/700
                    className="flex items-center space-x-2 bg-sky-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-sky-700 transition shadow-md"
                >
                    <PlusCircle className="w-4 h-4" />
                    <span>Add New Activity</span>
                </button>
            </div>
            
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            {ACTIVITY_COLUMNS.map(column => (
                                <TableHeaderWithControls
                                    key={column.key}
                                    column={column}
                                    currentSort={sort}
                                    onSortChange={handleSortChange}
                                    onFilterChange={handleFilterChange}
                                    filterOptions={ACTIVITY_COLUMN_OPTIONS_MAP}
                                    currentFilters={filters}
                                    dataItems={activityItems} 
                                />
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {filteredAndSortedItems.length > 0 ? (
                            filteredAndSortedItems.map(item => (
                                <ActivityTableRow
                                    key={item.id}
                                    item={item}
                                    onEdit={onOpenForm} // Passes the item for editing
                                    onDelete={handleDelete}
                                />
                            ))
                        ) : (
                            <tr><td colSpan={ACTIVITY_COLUMNS.length} className="px-6 py-4 text-center text-gray-500">No activity records found matching the current criteria.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ActivityLogTable;