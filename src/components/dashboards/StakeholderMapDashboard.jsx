import React, { useState, useEffect, useMemo } from 'react';
import { Users, Loader2, Map, LayoutList, ArrowUp, ArrowDown, PieChart } from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { getDbPaths } from '../../services/firebase.js';
import CardTitle from '../ui/CardTitle.jsx';
import { 
    STAKEHOLDER_CATEGORY_OPTIONS, 
    STAKEHOLDER_AMBITO_OPTIONS,
    ALL_FILTER_OPTION,
    ANO_OPTIONS,
    SECTOR_OPTIONS,
} from '../../utils/constants.js';

const snapshotToArray = (snapshot) => {
    if (!snapshot.exists()) return [];
    const val = snapshot.val();
    return Object.keys(val).map(key => ({
        id: key,
        ...val[key],
    }));
};

const TabButton = ({ isActive, onClick, label }) => (
    <button
        onClick={onClick}
        className={`px-4 py-2 text-sm font-semibold transition-all duration-300 rounded-t-lg 
            ${isActive 
                // Updated active color from amber-600 to sky-600
                ? 'bg-sky-600 text-white shadow-md' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`
        }
    >
        {label}
    </button>
);

// Helper function to format category labels for display
const formatCategoryLabel = (key) => {
    if (key === 'civil society and ngos') {
        return 'Civil Society & NGOs';
    }
    return key.charAt(0).toUpperCase() + key.slice(1);
};


// UPDATED Treemap Mock to show individual stakeholder engagement based on count
const TreemapMock = ({ data }) => {
    // Data is an object: { stakeholderName: engagementCount, ... }
    const entries = Object.entries(data)
        .sort(([, countA], [, countB]) => countB - countA)
        .filter(([, count]) => count > 0)
        // Limit to top 10 stakeholders for visualization clarity
        .slice(0, 10); 
    
    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    // Use the primary palette (sky-600) and other colors for distinction
    const colors = ['bg-sky-600', 'bg-blue-500', 'bg-green-500', 'bg-purple-400', 'bg-orange-400', 'bg-red-500', 'bg-indigo-500', 'bg-teal-500', 'bg-pink-500', 'bg-yellow-500'];

    if (total === 0) {
        return <p className="text-gray-500 text-center py-4">No stakeholder engagement data available.</p>;
    }

    return (
        <div className="flex w-full h-40 p-1 space-x-0.5 border border-gray-300 bg-gray-50 rounded-lg">
            {entries.map(([label, count], index) => {
                const percentage = (count / total) * 100;
                // Min width to ensure label visibility for small slices
                const widthStyle = { 
                    width: `${Math.max(percentage, 5)}%`, 
                    minWidth: '50px',
                    height: '100%',
                };

                return (
                    <div 
                        key={label}
                        className={`flex-shrink-0 flex items-center justify-center p-1 text-center font-bold shadow-sm rounded-sm ${colors[index % colors.length]}`}
                        style={widthStyle}
                        title={`${label}: ${count} total engagements (${percentage.toFixed(1)}%)`}
                    >
                        <span className={`text-xs ${percentage < 10 ? 'text-gray-900' : 'text-white'} truncate`}>{label}</span>
                    </div>
                );
            })}
        </div>
    );
};


const StakeholderMapDashboard = ({ db }) => {
    const [agendaItems, setAgendaItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeCategoryTab, setActiveCategoryTab] = useState(STAKEHOLDER_CATEGORY_OPTIONS[0]); // 'public'
    
    // Filtering States
    const [filters, setFilters] = useState({});
    const [sort, setSort] = useState({ key: 'name', direction: 'asc' });

    // 1. Fetch data from Agenda
    useEffect(() => {
        if (!db) return;

        const agendaRef = ref(db, getDbPaths().agenda);
        
        const unsubscribe = onValue(agendaRef, (snapshot) => {
            try {
                const items = snapshotToArray(snapshot);
                setAgendaItems(items);
                setIsLoading(false);
            } catch (e) {
                console.error("Agenda fetch error:", e);
                setIsLoading(false);
            }
        }, (error) => { console.error("Agenda Subscription Error:", error); setIsLoading(false); });
        
        return () => unsubscribe();
    }, [db]);

    // 2. Aggregate Stakeholders and their activity from Agenda Items
    const { stakeholderMetrics, categorizedStakeholders, aggregatedTreemapData } = useMemo(() => {
        const stakeholderMap = {};
        const treemapDataByStakeholder = {}; // Aggregating by stakeholder name for Treemap
        let totalUniqueStakeholders = 0;
        const uniqueNames = new Set();
        
        agendaItems.forEach(agenda => {
            const agendaName = agenda.nombre || 'N/A';
            const agendaSector = agenda.sector || 'N/A';
            const agendaYear = agenda.ano || 'N/A';

            if (Array.isArray(agenda.stakeholders)) {
                agenda.stakeholders.forEach(s => {
                    const nameKey = s.name.trim();
                    if (!nameKey) return;
                    
                    if (!uniqueNames.has(nameKey)) {
                         uniqueNames.add(nameKey);
                         totalUniqueStakeholders++;
                    }

                    // Key must include type and ambito to distinguish entries
                    const key = `${nameKey}|${s.type}|${s.ambito}`;
                    
                    stakeholderMap[key] = stakeholderMap[key] || {
                        name: nameKey,
                        type: s.type, 
                        ambito: s.ambito,
                        agendaItems: new Set(),
                        sectors: new Set(),
                        years: new Set(),
                        totalCount: 0,
                    };
                    
                    stakeholderMap[key].agendaItems.add(agendaName);
                    stakeholderMap[key].sectors.add(agendaSector);
                    stakeholderMap[key].years.add(agendaYear);
                    stakeholderMap[key].totalCount++;

                    // Aggregate for Treemap by stakeholder name (Engagement Count)
                    treemapDataByStakeholder[nameKey] = (treemapDataByStakeholder[nameKey] || 0) + 1;
                });
            }
        });
        
        // Final structure preparation
        const allStakeholders = Object.values(stakeholderMap).map(s => ({
            ...s,
            agendaItems: Array.from(s.agendaItems).join(', '),
            sectors: Array.from(s.sectors).join(', '),
            years: Array.from(s.years).join(', '),
        }));
        
        // Categorize by tab
        const categorized = STAKEHOLDER_CATEGORY_OPTIONS.reduce((acc, cat) => {
            acc[cat] = allStakeholders.filter(s => s.type === cat);
            return acc;
        }, {});

        return {
            stakeholderMetrics: {
                totalUnique: totalUniqueStakeholders,
                totalRecords: allStakeholders.length,
            },
            categorizedStakeholders: categorized,
            aggregatedTreemapData: treemapDataByStakeholder, 
        };
    }, [agendaItems]);


    // 3. Filtering and Sorting Logic
    const filteredStakeholders = useMemo(() => {
        let currentData = categorizedStakeholders[activeCategoryTab] || [];
        
        // Apply Column Filters/Searches
        currentData = currentData.filter(item => {
            for (const key in filters) {
                const filterValue = filters[key];

                if (!filterValue || filterValue === ALL_FILTER_OPTION) continue;
                
                const itemValue = String(item[key] || '');

                // Text fields (name, agendaItems) use partial, case-insensitive match
                if (key === 'name' || key === 'agendaItems') {
                    if (!itemValue.toLowerCase().includes(filterValue.toLowerCase())) {
                        return false;
                    }
                } 
                // Dropdown/Exact match fields (ambito, years, sectors)
                else if (itemValue !== filterValue) {
                    // Special handling for sectors/years which are comma-separated strings
                    if (key === 'sectors' || key === 'years') {
                        const itemArray = itemValue.split(', ').map(v => v.trim());
                        if (!itemArray.includes(filterValue)) {
                            return false;
                        }
                    } else if (itemValue !== filterValue) {
                        return false;
                    }
                }
            }
            return true;
        });

        // Sorting
        if (sort.key) {
            currentData.sort((a, b) => {
                const aValue = a[sort.key] || '';
                const bValue = b[sort.key] || '';
                
                // Sort numbers correctly if sorting by count
                if (sort.key === 'totalCount') {
                    return (sort.direction === 'asc' ? 1 : -1) * (aValue - bValue);
                } else {
                    return (sort.direction === 'asc' ? 1 : -1) * String(aValue).localeCompare(String(bValue));
                }
            });
        }

        return currentData;
    }, [categorizedStakeholders, activeCategoryTab, filters, sort]);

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
    
    // --- Table Headers for Stakeholders ---
    const STAKEHOLDER_TABLE_COLUMNS = [
        { label: "Name", key: "name", sortable: true, filterable: true, type: 'string' },
        { label: "Scope", key: "ambito", sortable: true, filterable: true, options: Object.values(STAKEHOLDER_AMBITO_OPTIONS) }, 
        { label: "Agenda Item(s)", key: "agendaItems", sortable: false, filterable: true, type: 'string' },
        { label: "Sector(s)", key: "sectors", sortable: false, filterable: true, options: SECTOR_OPTIONS },
        { label: "Year(s)", key: "years", sortable: true, filterable: true, options: ANO_OPTIONS.filter(opt => opt !== ALL_FILTER_OPTION) },
        { label: "Total Engagements", key: "totalCount", sortable: true, filterable: false, type: 'number' },
    ];
    
    // Custom Table Header Component with controls (re-used logic)
    const TableHeaderWithControls = ({ column, currentSort, onSortChange, onFilterChange, currentFilters }) => {
        const isSorted = currentSort.key === column.key;
        const sortIcon = isSorted ? (currentSort.direction === 'asc' ? <ArrowUp className="w-3 h-3 ml-1" /> : <ArrowDown className="w-3 h-3 ml-1" />) : null;
        
        const isDropdown = !!column.options;
        let options = column.options || [];
        
        const isTextInputFilter = !isDropdown;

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
                                    <option key={option} value={option}>{formatCategoryLabel(option)}</option>
                                ))}
                            </select>
                        )
                    )}
                </div>
            </th>
        );
    };


    if (!db) { 
        return <div className="p-8 text-center bg-red-50 rounded-xl m-8"><p className="text-lg font-semibold text-red-700">Database Not Initialized</p></div>;
    }

    if (isLoading) {
        return (
            <div className="flex justify-center items-center p-8">
                {/* Updated spinner color from amber-600 to sky-600 */}
                <Loader2 className="w-8 h-8 text-sky-600 animate-spin" />
                <p className="ml-3 text-gray-600">Loading Stakeholder Data...</p>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-6 flex items-center">
                {/* Updated icon color from amber-600 to sky-600 */}
                <Map className="w-8 h-8 mr-3 text-sky-600" />
                Stakeholder Engagement Map
            </h1>
            
            {/* Summary Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="p-4 bg-white rounded-xl shadow-lg flex flex-col items-center justify-center">
                    <p className="text-4xl font-extrabold text-gray-700">{stakeholderMetrics.totalUnique}</p>
                    <p className="text-sm text-gray-500 mt-1">Total Unique Stakeholders Tracked</p>
                </div>
                <div className="p-4 bg-white rounded-xl shadow-lg flex flex-col items-center justify-center">
                    {/* Updated text color from amber-600 to sky-600 */}
                    <p className="text-4xl font-extrabold text-sky-600">{stakeholderMetrics.totalRecords}</p>
                    <p className="text-sm text-gray-500 mt-1">Total Stakeholder Engagements Logged</p>
                </div>
            </div>

            {/* Treemap Visualization: Now showing engagement per stakeholder */}
            <div className="bg-white rounded-xl shadow-xl overflow-hidden mb-8">
                <CardTitle title="Top 10 Stakeholder Engagement (Count)" icon={PieChart} />
                <div className="p-4">
                    <TreemapMock data={aggregatedTreemapData} />
                </div>
            </div>

            {/* Stakeholder Activity Table */}
            <div className="bg-white rounded-xl shadow-xl overflow-hidden">
                {/* Tab Navigation */}
                <div className="p-4 flex gap-2 border-b bg-gray-50">
                    <h3 className="text-md font-semibold text-gray-800 mr-4 self-end">Filter by Type:</h3>
                    {STAKEHOLDER_CATEGORY_OPTIONS.map(key => (
                        <TabButton
                            key={key}
                            label={formatCategoryLabel(key)} // Use helper function for display label
                            isActive={activeCategoryTab === key}
                            onClick={() => {
                                setActiveCategoryTab(key);
                                setFilters({}); // Reset filters on tab change for clean start
                                setSort({ key: 'name', direction: 'asc' });
                            }}
                        />
                    ))}
                </div>

                <CardTitle title={`${formatCategoryLabel(activeCategoryTab)} Stakeholders (${filteredStakeholders.length})`} icon={LayoutList} />
                
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                {STAKEHOLDER_TABLE_COLUMNS.map(column => (
                                    <TableHeaderWithControls
                                        key={column.key}
                                        column={column}
                                        currentSort={sort}
                                        onSortChange={handleSortChange}
                                        onFilterChange={handleFilterChange}
                                        currentFilters={filters}
                                    />
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {filteredStakeholders.length > 0 ? (
                                filteredStakeholders.map((item, index) => (
                                    <tr key={index} className="hover:bg-sky-50/10">
                                        <td className="px-6 py-2 text-sm font-medium text-gray-900 truncate max-w-[150px]" title={item.name}>{item.name}</td>
                                        <td className="px-6 py-2 text-sm text-gray-500 capitalize">{item.ambito}</td>
                                        <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[200px]" title={item.agendaItems}>{item.agendaItems}</td>
                                        <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.sectors}>{item.sectors}</td>
                                        <td className="px-6 py-2 text-sm text-gray-500">{item.years}</td>
                                        <td className="px-6 py-2 text-sm font-bold text-sky-600">{item.totalCount}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan={STAKEHOLDER_TABLE_COLUMNS.length} className="px-6 py-4 text-center text-gray-500">No stakeholders found in this category matching criteria.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default StakeholderMapDashboard;