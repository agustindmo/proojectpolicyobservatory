import React, { useState, useEffect, useMemo } from 'react';
import { Briefcase, BarChart2, DollarSign, LayoutList, Loader2, CheckCircle } from 'lucide-react';
import CardTitle from '../ui/CardTitle.jsx';
import SelectField from '../ui/SelectField.jsx'; // Import SelectField for the filter
import { getDbPaths } from '../../services/firebase.js';
import { ANO_OPTIONS, ALL_YEAR_FILTER } from '../../utils/constants.js'; // Import year options
// CRITICAL CHANGE: Use Realtime DB imports
import { ref, onValue } from 'firebase/database'; 

// --- Local Utility Components for Visualization ---
const DashboardMetric = ({ value, label, color = 'text-amber-600', icon: Icon }) => (
    // Updated default color to sky-600
    <div className="p-4 bg-white rounded-xl shadow-lg flex flex-col items-center justify-center h-full">
        <div className="flex items-center space-x-2">
            <p className={`text-3xl font-extrabold ${color}`}>{value}</p>
            {Icon && <Icon className={`w-6 h-6 ${color}`} />}
        </div>
        <p className="text-sm text-gray-500 mt-1 text-center">{label}</p>
    </div>
);
const ChartContainer = ({ title, children }) => (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <CardTitle title={title} icon={BarChart2} />
        <div className="p-4 h-72 flex items-center justify-center">
            {children}
        </div>
    </div>
);
const PieChartMock = ({ data }) => {
    if (Object.keys(data).length === 0) {
        return <p className="text-gray-500">No data for chart.</p>;
    }
    
    const total = Object.values(data).reduce((sum, count) => sum + count, 0);
    const chartData = Object.entries(data).map(([key, count], index) => ({
        key,
        percentage: total > 0 ? (count / total) * 100 : 0,
        // Updated colors: using sky-600 instead of amber-600
        color: ['bg-sky-600', 'bg-blue-500', 'bg-green-500', 'bg-red-500'][index % 4],
        count: count,
    }));

    return (
        <div className="flex items-center space-x-6">
            <div className="w-24 h-24 rounded-full border-8 border-gray-200 flex items-center justify-center text-xs font-semibold text-gray-700 relative overflow-hidden">
                {chartData.map((item, index) => (
                    <div 
                        key={item.key} 
                        className={`absolute w-full h-full ${item.color} opacity-75`} 
                        style={{
                            clipPath: `inset(0 0 0 ${index * 25}%)`, 
                            transform: `rotate(${index * 90}deg)`
                        }}
                    ></div>
                ))}
                {total}
            </div>
            
            <div className="text-sm space-y-1">
                {chartData.map(item => (
                    <p key={item.key} className="flex items-center text-gray-700">
                        <span className={`w-2 h-2 mr-2 ${item.color.replace('bg-', 'text-')} rounded-full`}></span>
                        {item.key}: {item.count} ({item.percentage.toFixed(1)}%)
                    </p>
                ))}
            </div>
        </div>
    );
};


// --- Main Director Dashboard Component (LOGROS) ---
const DirectorDashboardDisplay = ({ db }) => { 
    const [milestones, setMilestones] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    // NEW: State for year filtering, defaults to 'All'
    const [yearFilter, setYearFilter] = useState(ALL_YEAR_FILTER); 

    // Helper to convert Realtime DB snapshot object to an array
    const snapshotToArray = (snapshot) => {
        if (!snapshot.exists()) return [];
        const val = snapshot.val();
        return Object.keys(val).map(key => ({
            id: key,
            ...val[key],
        }));
    };

    // 1. Fetch Milestones Data in Real-Time
    useEffect(() => {
        if (!db) return;

        const milestonesRef = ref(db, getDbPaths().milestones); // CRITICAL CHANGE: Realtime DB ref

        // CRITICAL CHANGE: Use onValue (Realtime DB listener)
        const unsubscribe = onValue(milestonesRef, (snapshot) => {
            try {
                const fetchedMilestones = snapshotToArray(snapshot).map(data => ({
                    ...data,
                    ahorro: typeof data.ahorro === 'number' ? data.ahorro : (parseFloat(data.ahorro) || 0),
                    tipoDeActo: data.tipoDeActo || 'N/A',
                    ambito: data.ambito || 'N/A',
                    institucion: data.institucion || 'N/A',
                    nombre: data.nombre || 'Untitled Milestone',
                    ano: data.ano?.toString() || 'N/A', // Ensure 'ano' is a string for consistent filtering
                }));
                setMilestones(fetchedMilestones);
                setIsLoading(false);
            } catch (error) {
                console.error("Error processing snapshot data for Logros:", error);
            }
        }, (error) => {
            console.error("Error fetching milestones for Logros:", error);
            setIsLoading(false);
        });

        // The cleanup function for onValue is simply calling the returned function
        return () => unsubscribe(); 
    }, [db]);

    // 2. Data Processing and Aggregation (useMemo for optimization)
    const { totalCount, totalAhorro, tipoDeActoCounts, ambitoCounts, institutionCounts, nombreList } = useMemo(() => {
        // Apply filter here
        const filteredMilestones = yearFilter === ALL_YEAR_FILTER
            ? milestones
            : milestones.filter(item => item.ano === yearFilter);

        if (filteredMilestones.length === 0) {
            return { totalCount: 0, totalAhorro: 0, tipoDeActoCounts: {}, ambitoCounts: {}, institutionCounts: {}, nombreList: [] };
        }

        let totalAhorro = 0;
        const tipoDeActoCounts = {};
        const ambitoCounts = {};
        const institutionCounts = {};
        const nombreList = [];

        filteredMilestones.forEach(item => {
            totalAhorro += item.ahorro;
            tipoDeActoCounts[item.tipoDeActo] = (tipoDeActoCounts[item.tipoDeActo] || 0) + 1;
            ambitoCounts[item.ambito] = (ambitoCounts[item.ambito] || 0) + 1;
            institutionCounts[item.institucion] = (institutionCounts[item.institucion] || 0) + 1;
            nombreList.push(item.nombre);
        });

        return {
            totalCount: filteredMilestones.length,
            totalAhorro,
            tipoDeActoCounts,
            ambitoCounts,
            institutionCounts,
            nombreList,
        };
    }, [milestones, yearFilter]); // Recalculate when milestones or filter changes
    
    // Format currency
    const formattedAhorro = new Intl.NumberFormat('en-US', { 
        style: 'currency', 
        currency: 'USD', 
        maximumFractionDigits: 0 
    }).format(totalAhorro);


    if (!db) { 
        return (
            <div className="p-8 text-center bg-red-50 rounded-xl m-8">
                <p className="text-lg font-semibold text-red-700">Database Not Initialized</p>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="flex justify-center items-center p-8">
                {/* Updated spinner color from amber-600 to sky-600 */}
                <Loader2 className="w-8 h-8 text-sky-600 animate-spin" />
                <p className="ml-3 text-gray-600">Loading Logros Data...</p>
            </div>
        );
    }
    

    // 3. Render Dashboard UI
    return (
        <div className="min-h-screen bg-[#FAFAFA] p-4 sm:p-6 lg:p-8">
            <header className="flex justify-between items-center p-4 bg-sky-600 rounded-xl shadow-md mb-6">
                <h1 className="text-2xl font-bold text-white flex items-center">
                    <Briefcase className="w-6 h-6 mr-2" />
                    Achievements Dashboard - Milestones Data
                </h1>
            </header>

            {/* NEW: Filter Section */}
            <div className="mb-6 p-4 bg-white rounded-xl shadow max-w-xs">
                <SelectField 
                    label="Filter by Year" 
                    name="yearFilter" 
                    options={ANO_OPTIONS} 
                    value={yearFilter} 
                    onChange={(e) => setYearFilter(e.target.value)} 
                />
            </div>

            {/* General Metrics & Totals */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8">
                {/* Total Counter Card */}
                <DashboardMetric 
                    value={totalCount} 
                    label={`Total Milestones (${yearFilter})`} // Update label dynamically
                    color="text-gray-700"
                    icon={LayoutList}
                />

                {/* Total Ahorro Card */}
                <DashboardMetric 
                    value={formattedAhorro} 
                    label={`Total Ahorro (USD) (${yearFilter})`} // Update label dynamically
                    color="text-green-600"
                    icon={DollarSign}
                />

                {/* Top Tipo de Acto Counter Card */}
                {Object.entries(tipoDeActoCounts)
                    .sort(([, countA], [, countB]) => countB - countA)
                    .slice(0, 2)
                    .map(([tipo, count]) => (
                        <DashboardMetric 
                            key={tipo}
                            value={count} 
                            label={`Count: ${tipo}`} 
                            // Updated text color from amber-600 to sky-600
                            color="text-sky-600"
                            icon={CheckCircle}
                        />
                    ))}

            </div>

            {/* Detailed Counters by Tipo de Acto */}
            <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">Counters by Tipo de Acto</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                    {Object.entries(tipoDeActoCounts).map(([tipo, count]) => (
                        <div key={tipo} className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-center">
                            {/* Updated text color from amber-700 to sky-700 */}
                            <p className="text-2xl font-bold text-sky-700">{count}</p>
                            <p className="text-xs text-gray-500 mt-1 truncate" title={tipo}>{tipo}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Charts and Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Ambito Pie Chart */}
                <div className="lg:col-span-1">
                    <ChartContainer title="Ambito Distribution">
                        <PieChartMock data={ambitoCounts} />
                    </ChartContainer>
                </div>

                {/* Institution Bar Chart (Mocked List for now) */}
                <div className="lg:col-span-2">
                    <ChartContainer title="Institution Breakdown (Bar Chart Mock)">
                         {Object.keys(institutionCounts).length > 0 ? (
                            <div className="w-full space-y-3">
                                {Object.entries(institutionCounts)
                                    .sort(([, countA], [, countB]) => countB - countA)
                                    .map(([institution, count]) => (
                                        <div key={institution} className="flex items-center space-x-2">
                                            <span className="text-xs w-24 truncate text-right text-gray-500">{count}</span>
                                            <div className="flex-1 bg-gray-200 rounded-full h-3">
                                                <div 
                                                    // Updated background color from amber-600 to sky-600
                                                    className="bg-sky-600 h-3 rounded-full transition-all duration-500" 
                                                    style={{ width: `${(count / totalCount) * 100}%` }}
                                                ></div>
                                            </div>
                                            <span className="text-sm flex-3 text-gray-700 truncate">{institution}</span>
                                        </div>
                                    ))}
                            </div>
                         ) : (<p className="text-gray-500">No institution data available.</p>)}
                    </ChartContainer>
                </div>
                
                {/* List of Nombres Table */}
                <div className="lg:col-span-3 bg-white rounded-xl shadow-lg overflow-hidden">
                    <CardTitle title="Milestone Names List" icon={LayoutList} />
                    <div className="p-4 max-h-96 overflow-y-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead>
                                <tr className="bg-gray-50">
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        #
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Nombre del Logro
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {nombreList.length > 0 ? (
                                    nombreList.map((nombre, index) => (
                                        <tr key={index} className="hover:bg-amber-50/50">
                                            <td className="px-6 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                                                {index + 1}
                                            </td>
                                            <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-500">
                                                {nombre}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="2" className="px-6 py-4 text-center text-gray-500">
                                            No milestones have been entered yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DirectorDashboardDisplay;