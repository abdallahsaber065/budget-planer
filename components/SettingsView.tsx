import React, { useRef } from 'react';

interface SettingsViewProps {
  onImport: (data: string) => void;
  onReset: () => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ onImport, onReset }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const data = localStorage.getItem('finance_ai_data_v3');
    if (!data) return;
    const blob = new Blob([data], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance_backup_${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
  };

  const handleImportClick = () => {
      fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
          const content = event.target?.result as string;
          if (content) onImport(content);
      };
      reader.readAsText(file);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
        <div>
            <h2 className="text-2xl font-bold text-white">Settings</h2>
            <p className="text-slate-400 text-sm">Manage your data and preferences</p>
        </div>

        <div className="glass p-8 rounded-3xl space-y-8">
             <div className="space-y-4">
                 <h3 className="text-lg font-semibold text-white border-b border-slate-700 pb-2">Data Management</h3>
                 
                 <div className="flex flex-col gap-3">
                     <button onClick={handleExport} className="flex items-center justify-between p-4 bg-slate-800 rounded-xl hover:bg-slate-700 transition-colors">
                         <div className="text-left">
                             <p className="font-medium text-white">Export Data</p>
                             <p className="text-xs text-slate-400">Download your encrypted backup</p>
                         </div>
                         <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                     </button>
                     
                     <button onClick={handleImportClick} className="flex items-center justify-between p-4 bg-slate-800 rounded-xl hover:bg-slate-700 transition-colors">
                         <div className="text-left">
                             <p className="font-medium text-white">Import Data</p>
                             <p className="text-xs text-slate-400">Restore from backup file</p>
                         </div>
                         <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                         <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".txt" />
                     </button>
                 </div>
             </div>

             <div className="space-y-4 pt-4">
                 <h3 className="text-lg font-semibold text-rose-400 border-b border-slate-700 pb-2">Danger Zone</h3>
                 <p className="text-sm text-slate-400">Once you delete your data, there is no going back. Please be certain.</p>
                 <button 
                    onClick={onReset}
                    className="w-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/50 px-6 py-3 rounded-xl transition-colors font-medium"
                 >
                   Reset All Application Data
               </button>
             </div>
        </div>
    </div>
  );
};

export default SettingsView;
