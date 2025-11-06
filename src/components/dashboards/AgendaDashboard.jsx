import React, { useState, useEffect, useMemo } from 'react';
import { ref, onValue } from 'firebase/database';
import { Calendar, Loader2, BarChart2, LayoutList, PieChart, TrendingUp, Users, GitCommit, ListChecks, Search, ArrowUp, ArrowDown } from 'lucide-react';
import { getDbPaths } from '../../services/firebase.js';
import CardTitle from '../ui/CardTitle.jsx';
import { AGENDA_COLUMN_OPTIONS_MAP, ALL_FILTER_OPTION } from '../../utils/constants.js';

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
    { label: "Link", key: "ayudaMemoria", sortable: false, filterable: true, type: 'string' }, // ADDED: Link Column
];

const CHART_TABS = {
    sector: { label: 'Sector', icon: Users, type: 'Radar' },
    institucion: { label: 'Institución', icon: Calendar, type: 'Bar' },
    pilar: { label: 'Pilar', icon: TrendingUp, type: 'Radar' },
    agenda: { label: 'Agenda', icon: LayoutList, type: 'Pie' },
    condicion: { label: 'Condición', icon: ListChecks, type: 'Pie' },
    tipoDeActo: { label: 'Tipo de Acto', icon: GitCommit, type: 'Treemap' }, 
};

// --- Chart/Utility Components (unchanged) ---

const TabButton = ({ isActive, onClick, label }) => (
    <button
        onClick={onClick}
        className={`px-3 py-2 text-xs font-semibold rounded-lg transition-all duration-200 ${
            isActive
                ? 'bg-gray-800 text-white shadow-md'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
        }`}
    >
        {label}
    </button>
);

const ChartContainer = ({ title, icon: Icon, children }) => (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden h-96 flex flex-col">
        <CardTitle title={title} icon={Icon} />
        <div className="p-4 flex-1 flex justify-center items-center overflow-y-auto">
            {children}
        </div>
    </div>
);

const HorizontalBarChartMock = ({ data, totalCount }) => {
    const sortedCounts = Object.entries(data)
        .sort(([, countA], [, countB]) => countB - countA);

    if (sortedCounts.length === 0) {
        return <p className="text-gray-500 text-center py-4">No data available.</p>;
    }

    return (
        <div className="w-full space-y-3 px-4 py-4">
            <h3 className="text-lg font-bold text-gray-700 mb-4">Ranking by Count</h3>
            {sortedCounts.map(([label, count]) => {
                const percentage = (count / totalCount) * 100;
                return (
                    <div key={label} className="flex items-center space-x-2">
                        <span className="text-sm w-48 text-gray-700 truncate text-right font-medium">{label}</span>
                        <div className="flex-1 bg-gray-200 rounded-full h-4">
                            <div 
                                className="bg-sky-500 h-4 rounded-full transition-all duration-500" 
                                style={{ width: `${percentage}%` }}
                                title={`${percentage.toFixed(1)}%`}
                            ></div>
                        </div>
                        <span className="text-xs w-10 text-left text-gray-500">{count}</span>
                    </div>
                );
            })}
        </div>
    );
};

const PieChartMock = ({ data, totalCount }) => {
    const chartData = Object.entries(data).map(([key, count], index) => ({
        key,
        percentage: totalCount > 0 ? (count / totalCount) * 100 : 0,
        color: ['bg-amber-600', 'bg-green-600', 'bg-sky-500', 'bg-gray-500', 'bg-red-500', 'bg-purple-500'][index % 6],
        count: count,
    }));

    if (chartData.length === 0) {
        return <p className="text-gray-500 text-center py-4">No data available.</p>;
    }

    return (
        <div className="flex items-center space-x-12">
            <div className="w-32 h-32 rounded-full border-8 border-gray-100 flex items-center justify-center relative shadow-inner">
                 <div className="relative z-10 text-3xl font-bold text-gray-700">{totalCount}</div>
            </div>
            
            <div className="text-sm space-y-2 max-h-80 overflow-y-auto">
                {chartData.map(item => (
                    <div key={item.key} className="flex items-center text-gray-700">
                        <span className={`w-3 h-3 mr-2 ${item.color} rounded-full`}></span>
                        <span className="font-medium w-32 truncate">{item.key}:</span>
                        <span className="text-gray-500 font-bold">{item.percentage.toFixed(1)}%</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

const RadarChartMock = ({ data, totalCount }) => {
    const axes = Object.entries(data).map(([label, count]) => ({
        label: label,
        normalizedValue: totalCount > 0 ? (count / totalCount) * 10 : 0 
    })).sort((a, b) => b.normalizedValue - a.normalizedValue);

    if (axes.length === 0) {
        return <p className="text-gray-500 text-center py-4">No data available.</p>;
    }
    
    return (
        <div className="flex flex-col items-center space-y-6 w-full">
            <div className="w-48 h-48 relative border border-gray-300 rounded-full flex items-center justify-center">
                {[0.25, 0.5, 0.75, 1.0].map((scale, index) => (
                    <div 
                        key={index} 
                        className="absolute border border-sky-200 rounded-full"
                        style={{ width: `${scale * 90}%`, height: `${scale * 90}%` }}
                    />
                ))}
                
                <div className="absolute w-1 h-1 bg-red-600 rounded-full" />
            </div>
            
            <div className="text-xs space-y-1 w-full max-w-sm max-h-80 overflow-y-auto">
                <h3 className="text-sm font-bold text-gray-700 mb-2">Pilar/Sector Strength (0-10)</h3>
                {axes.map(axis => (
                    <div key={axis.label} className="flex justify-between">
                        <span className="font-medium text-gray-600">{axis.label}:</span>
                        <span className="font-bold text-amber-600">{axis.normalizedValue.toFixed(1)}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

const TreemapMock = ({ data }) => {
    const entries = Object.entries(data)
        .sort(([, countA], [, countB]) => countB - countA);
    
    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    const colors = ['bg-orange-600', 'bg-amber-500', 'bg-yellow-400', 'bg-gray-700', 'bg-gray-200', 'bg-purple-300'];

    if (total === 0) {
        return <p className="text-gray-500 text-center py-4">No data available.</p>;
    }

    return (
        <div className="flex w-full h-full p-2 space-x-1 border border-gray-300 bg-gray-50">
            {entries.map(([label, count], index) => {
                const percentage = (count / total) * 100;
                const widthStyle = { 
                    width: `${Math.max(percentage, 5)}%`, 
                    minWidth: '50px',
                    height: '100%' 
                };

                return (
                    <div 
                        key={label}
                        className={`flex-shrink-0 flex items-center justify-center p-1 text-center font-bold shadow-md rounded-sm ${colors[index % colors.length]}`}
                        style={widthStyle}
                        title={`${label}: ${count} (${percentage.toFixed(1)}%)`}
                    >
                        <span className={`text-xs ${percentage < 5 ? 'text-gray-800' : 'text-white'}`}>{label}</span>
                    </div>
                );
            })}
        </div>
    );
};

// Helper to convert Realtime DB snapshot object to an array
const snapshotToArray = (snapshot) => {
    if (!snapshot.exists()) return [];
    const val = snapshot.val();
    return Object.keys(val).map(key => ({
        id: key,
        ...val[key],
    }));
};

// Custom Table Header Component with controls (Unchanged)
const TableHeaderWithControls = ({ column, currentSort, onSortChange, onFilterChange, filterOptions, currentFilters, dataItems }) => {
    const isSorted = currentSort.key === column.key;
    const sortIcon = isSorted ? (currentSort.direction === 'asc' ? <ArrowUp className="w-3 h-3 ml-1" /> : <ArrowDown className="w-3 h-3 ml-1" />) : null;
    
    let options = [];
    if (column.filterable) {
        if (column.optionsKey) {
             // Use predefined options for static lists
            options = filterOptions[column.optionsKey] || [];
        } else {
            // Generate dynamic options for text fields
            const uniqueValues = [...new Set(dataItems.map(item => String(item[column.key] || 'N/A')))];
            options = uniqueValues.filter(v => v !== 'N/A' && v !== '').sort();
        }
    }
    
    const isTextField = !column.optionsKey;
    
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
                
                {/* Filter/Search Input/Select Control */}
                {column.filterable && (
                    isTextField ? (
                        <input
                            type="text"
                            placeholder={`Search ${column.label}`}
                            value={currentFilters[column.key] || ''}
                            onChange={(e) => onFilterChange(column.key, e.target.value)}
                            className="text-xs p-1 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500 min-w-[100px] text-gray-700"
                        />
                    ) : (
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


const AgendaDashboard = ({ db }) => {
    const [allAgendaItems, setAllAgendaItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeChartTab, setActiveChartTab] = useState('sector'); 
    // State for Search, Filters, and Sort
    const [filters, setFilters] = useState({});
    const [sort, setSort] = useState({ key: 'nombre', direction: 'asc' });

    // 1. Fetch Agenda Data in Real-Time
    useEffect(() => {
        if (!db) {
            setIsLoading(true);
            return;
        }
        
        setIsLoading(true); 
        const agendaRef = ref(db, getDbPaths().agenda);

        const unsubscribe = onValue(agendaRef, (snapshot) => {
            try {
                const items = snapshotToArray(snapshot);
                setAllAgendaItems(items);
                setIsLoading(false);
            } catch (e) {
                console.error("Error processing Agenda snapshot:", e);
                setIsLoading(false);
            }
        }, (error) => {
             console.error("Agenda Subscription Error:", error);
             setIsLoading(false);
        });

        return () => unsubscribe(); 
    }, [db]); 
    
    // 2. Data Filtering, Sorting, and Aggregation Logic 
    const { filteredAgendaItems, aggregatedData } = useMemo(() => {
        let finalData = allAgendaItems.filter(item => {
            // Column Filters
            for (const column of AGENDA_COLUMNS) {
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

        // Sorting
        if (sort.key) {
            finalData.sort((a, b) => {
                const column = AGENDA_COLUMNS.find(c => c.key === sort.key);
                const aValue = a[sort.key] || '';
                const bValue = b[sort.key] || '';
                
                return (sort.direction === 'asc' ? 1 : -1) * String(aValue).localeCompare(String(bValue));
            });
        }
        
        // Aggregate data based on final filtered results
        const totals = {
            sector: {}, institucion: {}, pilar: {}, 
            agenda: {}, condicion: {}, tipoDeActo: {}
        };

        finalData.forEach(item => {
            Object.keys(totals).forEach(key => {
                const value = item[key] || 'N/A';
                totals[key][value] = (totals[key][value] || 0) + 1;
            });
        });
        
        return {
            filteredAgendaItems: finalData,
            aggregatedData: { totalCount: finalData.length, ...totals }
        };
    }, [allAgendaItems, filters, sort]);
    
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

    // Renders the selected chart based on the active tab and chart type
    const renderChart = (category) => {
        const counts = aggregatedData[category] || {};
        const totalCount = aggregatedData.totalCount || 0;
        
        if (Object.keys(counts).length === 0) {
            return <p className="text-gray-500 text-center py-4">No data available for {CHART_TABS[category].label}.</p>;
        }

        const chartType = CHART_TABS[category].type;

        switch (chartType) {
            case 'Pie':
                return <PieChartMock data={counts} totalCount={totalCount} />;
            case 'Radar':
                return <RadarChartMock data={counts} totalCount={totalCount} />;
            case 'Treemap':
                return <TreemapMock data={counts} />;
            case 'Bar':
            default:
                return <HorizontalBarChartMock data={counts} totalCount={totalCount} />;
        }
    };

    
    return (
        <div className="container mx-auto p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-6 flex items-center">
                <Calendar className="w-8 h-8 mr-3 text-amber-600" />
                Agenda Items Overview
            </h1>

            {/* 1. Main Data Table */}
            <div className="bg-white rounded-xl shadow-xl overflow-hidden mb-8">
                <CardTitle title={`Total Records: ${aggregatedData.totalCount ?? 0}`} icon={LayoutList} />
                
                {isLoading ? (
                    <div className="flex justify-center items-center h-48">
                        <Loader2 className="w-6 h-6 text-amber-600 animate-spin" />
                        <p className="ml-3 text-gray-600">Loading Agenda records...</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    {AGENDA_COLUMNS.map(column => (
                                        <TableHeaderWithControls
                                            key={column.key}
                                            column={column}
                                            currentSort={sort}
                                            onSortChange={handleSortChange}
                                            onFilterChange={handleFilterChange}
                                            filterOptions={AGENDA_COLUMN_OPTIONS_MAP}
                                            currentFilters={filters}
                                            dataItems={allAgendaItems}
                                        />
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredAgendaItems.length > 0 ? (
                                    filteredAgendaItems.map(item => (
                                        <tr key={item.id} className="hover:bg-amber-50/30">
                                            <td className="px-6 py-2 text-sm font-medium text-gray-900 truncate max-w-[150px]" title={item.nombre}>{item.nombre}</td>
                                            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[100px]" title={item.pilar}>{item.pilar}</td>
                                            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.tipoDeActo}>{item.tipoDeActo}</td>
                                            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[100px]" title={item.sector}>{item.sector}</td> {/* ADDED */}
                                            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[200px]" title={item.situacion}>{item.situacion}</td> {/* ADDED */}
                                            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[200px]" title={item.impacto}>{item.impacto}</td>
                                            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]" title={item.institucion}>{item.institucion}</td>
                                            <td className="px-6 py-2 text-sm text-gray-500">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                                    ${item.condicion === 'finalizado' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                                    {item.condicion}
                                                </span>
                                            </td>
                                            <td className="px-6 py-2 text-sm text-gray-500">{item.agenda}</td>
                                            <td className="px-6 py-2 text-sm text-gray-500">{item.ano}</td>
                                            {/* Link Column Rendering */}
                                            <td className="px-6 py-2 text-sm text-gray-500 truncate max-w-[150px]">
                                                {item.ayudaMemoria ? (
                                                    <a 
                                                        href={item.ayudaMemoria} 
                                                        target="_blank" 
                                                        rel="noopener noreferrer"
                                                        className="text-blue-600 hover:text-blue-900 transition"
                                                        title="View Link"
                                                    >
                                                        View Link
                                                    </a>
                                                ) : 'N/A'}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={AGENDA_COLUMNS.length} className="px-6 py-4 text-center text-gray-500">No agenda items found matching criteria.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* 2. Visualization Tabs and Chart */}
            <div className="mb-4 flex flex-wrap gap-2">
                {Object.entries(CHART_TABS).map(([key, { label }]) => (
                    <TabButton
                        key={key}
                        label={label}
                        isActive={activeChartTab === key}
                        onClick={() => setActiveChartTab(key)}
                    />
                ))}
            </div>

            <ChartContainer 
                title={`Distribution by ${CHART_TABS[activeChartTab].label}`} 
                icon={CHART_TABS[activeChartTab].icon}
            >
                {renderChart(activeChartTab)}
            </ChartContainer>
        </div>
    );
};

export default AgendaDashboard;