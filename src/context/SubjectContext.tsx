import React, { createContext, useContext, useState, ReactNode } from 'react';

type SubjectContextType = {
    activeSubject: string;
    setActiveSubject: (subject: string) => void;
};

const SubjectContext = createContext<SubjectContextType | undefined>(undefined);

export const SubjectProvider = ({ children }: { children: ReactNode }) => {
    const [activeSubject, setActiveSubject] = useState<string>('All');

    return (
        <SubjectContext.Provider value={{ activeSubject, setActiveSubject }}>
            {children}
        </SubjectContext.Provider>
    );
};

export const useSubject = () => {
    const context = useContext(SubjectContext);
    if (context === undefined) {
        throw new Error('useSubject must be used within a SubjectProvider');
    }
    return context;
};
