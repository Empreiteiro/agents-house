import { Button } from "@/components/ui/button";
import { useDatabase } from '@/hooks/useDatabase';
import { CheckCircle, Database, Download } from 'lucide-react';
import { useState } from 'react';

export const DataSync = () => {
  const [downloadStatus, setDownloadStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: '' });
  
  const { exportAllData } = useDatabase();

  const handleDownloadBackup = () => {
    try {
      const allData = exportAllData();
      const dataStr = JSON.stringify(allData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const link = document.createElement('a');
      link.href = URL.createObjectURL(dataBlob);
      link.download = `langflow-backup-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      
      setDownloadStatus({ type: 'success', message: 'Backup downloaded successfully!' });
      setTimeout(() => setDownloadStatus({ type: null, message: '' }), 3000);
    } catch (error) {
      setDownloadStatus({ type: 'error', message: 'Failed to create backup' });
      setTimeout(() => setDownloadStatus({ type: null, message: '' }), 3000);
    }
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
      <div className="flex items-center gap-2 mb-3">
        <Database className="w-5 h-5 text-slate-600" />
        <h3 className="font-medium text-slate-800">Data Management</h3>
      </div>

      {/* Download Backup */}
      <div>
        <Button 
          onClick={handleDownloadBackup}
          variant="outline"
          className="w-full justify-start"
        >
          <Download className="w-4 h-4 mr-2" />
          Download Backup (JSON)
        </Button>
      </div>

      {/* Status Message */}
      {downloadStatus.type && (
        <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
          downloadStatus.type === 'success' 
            ? 'bg-green-50 text-green-800 border border-green-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <CheckCircle className="w-4 h-4" />
          {downloadStatus.message}
        </div>
      )}
    </div>
  );
}; 