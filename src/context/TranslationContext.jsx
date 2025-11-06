import React, { createContext, useContext, useState } from 'react';

// Simplified translation dictionary
const translations = {
    es: {
        'login.title': 'Dashboard Multi-Rol',
        'login.subtitle': 'Selecciona tu rol para ver el panel respectivo.',
        'login.role_label': 'Rol de Inicio de Sesión',
        'role.admin': 'Admin (Entrada de Datos)',
        'role.user': 'Usuario (Panel Resumen)',
        'role.director': 'Director (Panel Logros)',
        'button.signin': 'Iniciar Sesión',
        'button.initializing': 'Inicializando...',
        'error.auth_wait': 'Por favor, espera mientras se inicializa la conexión a la base de datos.',
        'dashboard.admin_panel': 'Panel de Administración: Gestión de Datos de Pólizas',
        'menu.resumen': 'Resumen',
        'menu.logros': 'Logros',
        'menu.policy_data': 'Datos de Pólizas',
        'menu.agenda_view': 'Agenda',
        'button.logout': 'Cerrar Sesión',
    },
    en: {
        'login.title': 'Multi-Role Dashboard',
        'login.subtitle': 'Select your role to view the respective dashboard.',
        'login.role_label': 'Login Role',
        'role.admin': 'Admin (Data Entry)',
        'role.user': 'User (Summary Dashboard)',
        'role.director': 'Director (Achievements Dashboard)',
        'button.signin': 'Sign In',
        'button.initializing': 'Initializing...',
        'error.auth_wait': 'Please wait while the database connection initializes.',
        'dashboard.admin_panel': 'Admin Panel: Policy Data Management',
        'menu.resumen': 'Summary',
        'menu.logros': 'Achievements',
        'menu.policy_data': 'Policy Data',
        'menu.agenda_view': 'Agenda',
        'button.logout': 'Logout',
    },
};

const TranslationContext = createContext();

export const useTranslation = () => useContext(TranslationContext);

export const TranslationProvider = ({ children }) => {
    const [language, setLanguage] = useState('es'); // Default to Spanish

    const t = (key) => {
        return translations[language][key] || key;
    };

    const toggleLanguage = () => {
        setLanguage(prev => (prev === 'es' ? 'en' : 'es'));
    };

    return (
        <TranslationContext.Provider value={{ t, language, toggleLanguage }}>
            {children}
        </TranslationContext.Provider>
    );
};