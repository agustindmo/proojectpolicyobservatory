import React, { useState, useEffect, useMemo } from 'react';
import { User, BarChart2, Briefcase, LayoutList, Loader2, DollarSign, Users, PieChart } from 'lucide-react'; 
import CardTitle from '../ui/CardTitle.jsx';
import SelectField from '../ui/SelectField.jsx';
import { getDbPaths } from '../../services/firebase.js';
import { ref, onValue } from 'firebase/database';
import { ANO_OPTIONS, ALL_YEAR_FILTER, SECTOR_OPTIONS, TIPO_DE_ACTO_OPTIONS } from '../../utils/constants.js';
import { useTranslation } from '../../context/TranslationContext.jsx'; // Import translation

// --- Data Visualization Components (Helper components often use hardcoded English descriptions) ---
// Note: Keeping helper components minimal to reduce code duplication, but labels passed via props are translated.

const DashboardMetric = ({ value, label, color = 'text-amber-600', icon: Icon, subLabel = null }) => (
    <div className="p-4 bg-white rounded-xl shadow-lg flex flex-col items-center justify-center h-full">
        {/* Updated default icon color */}
        {Icon && <Icon className={`w-6 h-6 ${color === 'text-amber-600' ? 'text-sky-600' : color}`} />}
        <p className={`text-4xl font-extrabold ${color}`}>{value}</p>
        {subLabel && <p className="text-sm font-semibold text-gray-700 mt-1">{subLabel}</p>}
        <p className="text-sm text-gray-500 mt-1 text-center">{label}</p>
    </div>
);

const ChartContainer = ({ title, icon: Icon, children }) => (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden h-72 flex flex-col">
        {/* CardTitle handles its own color now */}
        <CardTitle title={title} icon={Icon || BarChart2} />
        <div className="p-4 flex-1 flex items-center justify-center">
            {children}
        </div>
    </div>
);

const RingChartMock = ({ activeCount, totalCount, label }) => {
    const percentage = totalCount > 0 ? ((activeCount / totalCount) * 100).toFixed(2) : 0;
    
    return (
        <div className="flex flex-col items-center justify-center space-y-2">
            <div className="w-24 h-24 rounded-full border-8 border-gray-200 flex items-center justify-center relative">
                <div className="text-xl font-bold text-gray-700">{activeCount}</div>
            </div>
            <div className="text-center">
                {/* Updated text color from amber-600 to sky-600 */}
                <p className="text-2xl font-bold text-sky-600">{percentage}%</p>
                <p className="text-xs text-gray-500">{label} ({totalCount} total)</p>
            </div>
        </div>
    );
};

const PieChartInstitucionesMock = ({ data, totalItems, t }) => { // Added t prop for translation
    const totalCount = Object.values(data).reduce((sum, count) => sum + count, 0);
    const chartData = Object.entries(data).map(([key, count], index) => ({
        key,
        percentage: totalCount > 0 ? (count / totalCount) * 100 : 0,
        // Updated colors: use sky-600 as the primary chart color
        color: ['bg-sky-600', 'bg-gray-700', 'bg-blue-500', 'bg-red-500', 'bg-green-500'][index % 5],
        count: count,
    })).sort((a, b) => b.count - a.count); 

    if (chartData.length === 0) {
        return <p className="text-gray-500">{t('no_data.chart')}</p>;
    }
    
    return (
        <div className="flex items-center space-x-6">
            <div className="w-32 h-32 rounded-full border-8 border-gray-200 flex items-center justify-center relative shadow-inner">
                 <div className="relative z-10 text-xl font-bold text-gray-700">{totalItems}</div>
            </div>
            
            <div className="text-sm space-y-1 max-h-48 overflow-y-auto">
                <p className="text-xs font-semibold text-gray-600 mb-2">{t('chart.institution_breakdown')}:</p>
                {chartData.map(item => (
                    <p key={item.key} className="flex items-center text-gray-700">
                        <span className={`w-2 h-2 mr-2 ${item.color} rounded-full`}></span>
                        {item.key} ({item.percentage.toFixed(2)}%)
                    </p>
                ))}
            </div>
        </div>
    );
};


const snapshotToArray = (snapshot) => {
    if (!snapshot.exists()) return [];
    const val = snapshot.val();
    return Object.keys(val).map(key => ({
        id: key,
        ...val[key],
    }));
};
// -----------------------------------------------------------------


const UserDashboardDisplay = ({ db }) => { 
    const { t } = useTranslation(); // Use translation hook
    const [allAgendaItems, setAllAgendaItems] = useState([]);
    const [allMilestones, setAllMilestones] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [yearFilter, setYearFilter] = useState(ALL_YEAR_FILTER);

    // 1. Fetch Data
    useEffect(() => {
        if (!db) return;

        const agendaRef = ref(db, getDbPaths().agenda);
        const milestonesRef = ref(db, getDbPaths().milestones);
        let unsubs = [];
        let itemsFetched = 0;

        const checkDone = () => {
            itemsFetched++;
            if (itemsFetched === 2) setIsLoading(false);
        };

        const unsubAgenda = onValue(agendaRef, (snapshot) => {
            try {
                const items = snapshotToArray(snapshot).map(item => ({
                    ...item,
                    ano: item.ano?.toString() || 'N/A'
                }));
                setAllAgendaItems(items);
            } catch (e) {
                console.error("Error processing Agenda snapshot:", e);
            }
            checkDone();
        }, (error) => {
             console.error("Agenda Subscription Error:", error);
             checkDone();
        });
        unsubs.push(unsubAgenda);

        const unsubMilestones = onValue(milestonesRef, (snapshot) => {
             try {
                const items = snapshotToArray(snapshot).map(item => ({
                    ...item,
                    ano: item.ano?.toString() || 'N/A' 
                }));
                setAllMilestones(items);
            } catch (e) {
                console.error("Error processing Milestone snapshot:", e);
            }
            checkDone();
        }, (error) => {
             console.error("Milestone Subscription Error:", error);
             checkDone();
        });
        unsubs.push(unsubMilestones);
        
        return () => unsubs.forEach(unsub => unsub()); 
    }, [db]);


    // 2. Data Filtering, Aggregation, and Calculation
    const metrics = useMemo(() => {
        // Apply Year Filter to both Agenda and Milestone data
        const filteredAgendaItems = yearFilter === ALL_YEAR_FILTER
            ? allAgendaItems
            : allAgendaItems.filter(item => item.ano === yearFilter);

        const filteredMilestones = yearFilter === ALL_YEAR_FILTER
            ? allMilestones
            : allMilestones.filter(item => item.ano === yearFilter);

        const totalProyectos = filteredAgendaItems.length;

        if (totalProyectos === 0) {
            return { totalProyectos: 0, enProceso: 0, finalizado: 0, sectorCounts: {}, tipoDeActoCounts: {}, totalInstituciones: 0, pieChartInstitutions: {} };
        }

        const totals = {
            enProceso: 0,
            finalizado: 0,
            sectorCounts: {},
            tipoDeActoCounts: {},
        };

        filteredAgendaItems.forEach(item => {
            if (item.condicion === 'en seguimiento') {
                totals.enProceso++;
            } else if (item.condicion === 'finalizado') {
                totals.finalizado++;
            }
            
            const sector = item.sector || 'N/A';
            totals.sectorCounts[sector] = (totals.sectorCounts[sector] || 0) + 1;

            const tipoDeActo = item.tipoDeActo || 'N/A';
            totals.tipoDeActoCounts[tipoDeActo] = (totals.tipoDeActoCounts[tipoDeActo] || 0) + 1;
        });

        const allInstitutions = new Set();
        filteredAgendaItems.forEach(item => { if (item.institucion && item.institucion !== 'N/A') allInstitutions.add(item.institucion) });
        filteredMilestones.forEach(item => { if (item.institucion && item.institucion !== 'N/A') allInstitutions.add(item.institucion) });
        
        const pieChartInstitutions = {
            [t('institution.executive')]: 0,
            [t('institution.international')]: 0,
            [t('institution.legislative')]: 0,
            [t('institution.other')]: 0,
        };
        
        allInstitutions.forEach(inst => {
            const lowerInst = inst.toLowerCase();
            // Simplified classification rules based on common terms
            if (lowerInst.includes('ministerio') || lowerInst.includes('secretaria') || lowerInst.includes('ejecutivo')) {
                pieChartInstitutions[t('institution.executive')]++;
            } else if (lowerInst.includes('onu') || lowerInst.includes('oas') || lowerInst.includes('fmi') || lowerInst.includes('internacional')) {
                pieChartInstitutions[t('institution.international')]++;
            } else if (lowerInst.includes('asamblea') || lowerInst.includes('congreso') || lowerInst.includes('legislativo')) {
                pieChartInstitutions[t('institution.legislative')]++;
            } else {
                 pieChartInstitutions[t('institution.other')]++;
            }
        });


        return {
            totalProyectos,
            ...totals,
            totalInstituciones: allInstitutions.size,
            pieChartInstitutions: pieChartInstitutions,
        };
    }, [allAgendaItems, allMilestones, yearFilter, t]);

    // Calculate Sector Percentages
    const sectorMetrics = useMemo(() => {
        const total = metrics.totalProyectos;
        if (total === 0) return [];
        
        const getPercentage = (sectorName) => {
            const count = metrics.sectorCounts[sectorName] || 0;
            return ((count / total) * 100).toFixed(2);
        };

        return [
            { label: t('sector.exportador_title'), subLabel: t('sector.exportador'), value: getPercentage("exportador") + "%" },
            { label: t('sector.productor_title'), subLabel: t('sector.productor'), value: getPercentage("productor") + "%" },
            { label: t('sector.productor_exportador_title'), subLabel: t('sector.productor_exportador'), value: getPercentage("productor-exportador") + "%" },
            { label: t('sector.cadena_valor_title'), subLabel: t('sector.cadena_valor'), value: getPercentage("cadena de valor") + "%" },
        ];
    }, [metrics, t]);


    if (!db) { 
        return (
            <div className="p-8 text-center bg-red-50 rounded-xl m-8">
                <p className="text-lg font-semibold text-red-700">Database Not Initialized</p>
            </div>
        );
    }
    
    if (isLoading) {
         return (
            <div className="flex justify-center items-center p-8 min-h-screen bg-[#FAFAFA]">
                {/* Updated spinner color from amber-600 to sky-600 */}
                <Loader2 className="w-8 h-8 text-sky-600 animate-spin" />
                <p className="ml-3 text-gray-600">{t('button.initializing')}</p>
            </div>
        );
    }
    
    const totalProyectos = metrics.totalProyectos;
    const enProcesoCount = metrics.enProceso;
    const finalizadoCount = metrics.finalizado;

    // Render Dashboard UI
    return (
        <div className="min-h-screen bg-[#FAFAFA] p-4 sm:p-6 lg:p-8">
            {/* Updated header background from amber-600 to sky-600 */}
            <header className="flex justify-between items-center p-4 bg-sky-600 rounded-xl shadow-md mb-6">
                <h1 className="text-2xl font-bold text-white flex items-center">
                    <User className="w-6 h-6 mr-2" />
                    {t('menu.resumen')} Dashboard
                </h1>
            </header>

            {/* Filter Section */}
            <div className="flex justify-start gap-4 mb-6 p-4 bg-white rounded-xl shadow max-w-xs">
                 <SelectField 
                    label={t('filter.year')} 
                    name="yearFilter" 
                    options={ANO_OPTIONS} 
                    value={yearFilter} 
                    onChange={(e) => setYearFilter(e.target.value)} 
                />
            </div>


            {/* --- TOP METRICS & RING CHARTS --- */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6 mb-8">
                {/* 1. Total Proyectos */}
                <DashboardMetric 
                    value={totalProyectos} 
                    label={t('metric.proyectos_label')} 
                    icon={LayoutList} 
                    color="text-gray-700"
                />

                {/* 2. Proyectos en Proceso (En Seguimiento) */}
                 <div className="md:col-span-1 lg:col-span-2">
                    <ChartContainer title={t('metric.proceso_title')} icon={BarChart2}>
                        <RingChartMock 
                            activeCount={enProcesoCount} 
                            totalCount={totalProyectos} 
                            label={t('metric.en_seguimiento')}
                        />
                    </ChartContainer>
                </div>

                {/* 3. Proyectos en Monitoreo Continuo (Finalizado) */}
                <div className="md:col-span-1 lg:col-span-2">
                    <ChartContainer title={t('metric.monitoreo_title')} icon={Briefcase}>
                        <RingChartMock 
                            activeCount={finalizadoCount} 
                            totalCount={totalProyectos} 
                            label={t('metric.finalizado')}
                        />
                    </ChartContainer>
                </div>
            </div>

            {/* --- INSTITUCIONES & PIE CHART --- */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6 mb-8">
                 {/* 1. Instituciones Públicas Count */}
                <DashboardMetric 
                    value={metrics.totalInstituciones} 
                    label={t('metric.instituciones_publicas')} 
                    icon={Users} 
                    color="text-gray-700"
                />

                 {/* 2. Instituciones Pie Chart Mock */}
                <div className="md:col-span-2 lg:col-span-5">
                    <ChartContainer title={t('metric.instituciones_title')} icon={PieChart}>
                        <PieChartInstitucionesMock 
                            data={metrics.pieChartInstitutions} 
                            totalItems={metrics.totalInstituciones}
                            t={t}
                        />
                    </ChartContainer>
                </div>
            </div>

            {/* --- SECTOR PERCENTAGES --- */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-8">
                <CardTitle title={t('metric.sectores_title')} icon={Briefcase} />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
                    {sectorMetrics.map((m, index) => (
                        <DashboardMetric 
                            key={index}
                            value={m.value} 
                            label={m.label} 
                            subLabel={m.subLabel}
                            // Updated text color from orange-600 to sky-600
                            color="text-sky-600" 
                        />
                    ))}
                </div>
            </div>

            {/* --- INSTRUMENTO NORMATIVO (Tipo de Acto) COUNTERS --- */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <CardTitle title={t('metric.instrumento_normativo_title')} icon={DollarSign} />
                <div className="grid grid-cols-3 md:grid-cols-6 gap-4 p-4">
                    {/* Iterate over all Tipo de Acto counts */}
                    {Object.entries(metrics.tipoDeActoCounts)
                        .sort(([, countA], [, countB]) => countB - countA)
                        .map(([tipo, count]) => (
                        <DashboardMetric 
                            key={tipo}
                            value={count} 
                            label={tipo} 
                            // Updated text color from amber-700 to sky-700
                            color="text-sky-700" 
                        />
                    ))}
                </div>
            </div>

        </div>
    );
};

export default UserDashboardDisplay;