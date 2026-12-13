import { ReactNode } from 'react';

interface SettingCardProps {
  title: string;
  children: ReactNode;
}

export const SettingCard = ({ title, children }: SettingCardProps) => (
  <div className="bg-white dark:bg-slate-800/90 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700/50 backdrop-blur-sm">
    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">{title}</h3>
    {children}
  </div>
); 