export const PILAR_OPTIONS = [
    "apertura comercial", "bioseguridad", "competitividad",
    "defense COMERCIAL", "formalidad", "operatividad",
    "seguridad", "sostenibilidad", "tecnificacion"
];
export const TIPO_DE_ACTO_OPTIONS = [
    "actos privados", "decretos y reglamentos", "estandares y certificaciones",
    "ley", "normas communitarians", "operativo-administrativo",
    "ordenanzas", "otros", "resoluciones y acuerdo", "tratados internationales"
];
export const SECTOR_OPTIONS = ["exportador", "productor", "productor-exportador", "cadena de valor"];
export const CONDICION_OPTIONS = ["en seguimiento", "finalizado"];
export const AGENDA_OPTIONS = ["Nacional", "internacional"];
export const AMBITO_OPTIONS = ["local", "internacional"];
export const TIPO_DE_ACTO_MILESTONES_OPTIONS = [
    "acuerdo y resoluciones", "proyecto", "ley", "Norma internacional",
    "Gestión", "comunicados", "conventions", "decretos",
    "acciones administrativas", "acuerdos internaconales", "estandares y certificaciones"
];
const currentYear = new Date().getFullYear();
export const ALL_YEAR_FILTER = 'All';
export const ALL_FILTER_OPTION = 'All'; // New generic filter option

export const ANO_OPTIONS = [ALL_YEAR_FILTER, ...Array.from({ length: 11 }, (_, i) => (currentYear - 5 + i).toString())];

export const INITIAL_AGENDA_STATE = {
    nombre: '', solicitud: '', pilar: PILAR_OPTIONS[0], tipoDeActo: TIPO_DE_ACTO_OPTIONS[0],
    impacto: '', sector: SECTOR_OPTIONS[0], institucion: '', 
    condicion: CONDICION_OPTIONS[0], agenda: AGENDA_OPTIONS[0], ayudaMemoria: '', 
    ano: currentYear.toString(), 
    stakeholders: [], 
    situacion: '', // ADDED: New status/situation field
};

export const INITIAL_MILESTONE_STATE = {
    nombre: '', OKRs: '', institucion: '', ambito: AMBITO_OPTIONS[0],
    tipoDeActo: TIPO_DE_ACTO_MILESTONES_OPTIONS[0], ano: currentYear.toString(),
    ahorro: 0, archivo: '', 
};

// NEW: Activity Log Constants
export const ACTIVITY_TYPE_OPTIONS = ["letter", "meeting"];
export const MEETING_MODE_OPTIONS = ["in person", "virtual", "hybrid"];

export const INITIAL_ACTIVITY_STATE = {
    activityType: ACTIVITY_TYPE_OPTIONS[0], // 'letter'
    meetingMode: MEETING_MODE_OPTIONS[0], // 'in person' (Only relevant if activityType is 'meeting')
    date: new Date().toISOString().slice(0, 10), // Current date as 'YYYY-MM-DD'
    timeSpent: 0, // In minutes
    institution: '', 
    tema: '', 
    participants: '', 
    documentLink: '', 
};

// UPDATED: Stakeholder Constants reflecting three distinct types
export const STAKEHOLDER_TYPE_OPTIONS = {
    'Public': 'public',
    'Private Sector': 'private',
    'Civil Society/NGOs': 'civil society and ngos',
};

export const STAKEHOLDER_AMBITO_OPTIONS = {
    'National': 'national',
    'International': 'international',
};

export const STAKEHOLDER_CATEGORY_OPTIONS = ['public', 'private', 'civil society and ngos'];

// Helper maps for dynamic table header generation and filtering
export const AGENDA_COLUMN_OPTIONS_MAP = {
    pilar: PILAR_OPTIONS,
    tipoDeActo: TIPO_DE_ACTO_OPTIONS,
    sector: SECTOR_OPTIONS,
    condicion: CONDICION_OPTIONS,
    agenda: AGENDA_OPTIONS,
    ano: ANO_OPTIONS.filter(opt => opt !== ALL_YEAR_FILTER), // ADDED
};

export const MILESTONE_COLUMN_OPTIONS_MAP = {
    ambito: AMBITO_OPTIONS,
    tipoDeActo: TIPO_DE_ACTO_MILESTONES_OPTIONS,
    ano: ANO_OPTIONS.filter(opt => opt !== ALL_YEAR_FILTER),
};

// NEW: Activity Log Column Map (for consistency)
export const ACTIVITY_COLUMN_OPTIONS_MAP = {
    activityType: ACTIVITY_TYPE_OPTIONS,
    meetingMode: MEETING_MODE_OPTIONS,
};