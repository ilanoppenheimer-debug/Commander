import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import Modal from '../ui/Modal';
import { getRecentLogs } from '../../services/logger';

// Los últimos 100 registros del sistema, con filtro por nivel.
export default function VisorRegistros({ onClose, titulo = 'Logs del sistema', className = '', fondo }) {
  const [logs, setLogs] = useState([]);
  const [logFilter, setLogFilter] = useState('all');
  useEffect(() => { getRecentLogs(100).then(setLogs); }, []);
  const filteredLogs = logFilter === 'all' ? logs : logs.filter(l => l.level === logFilter);
  return (
    <Modal isOpen onClose={onClose} atras={onClose} size="2xl" fondo={fondo}>
      <div className={`bg-slate-900 w-full max-h-[85vh] rounded-t-2xl sm:rounded-2xl border border-slate-700 flex flex-col${className ? ` ${className}` : ''}`}>
        <div className="p-4 border-b border-slate-800 flex justify-between items-center shrink-0">
          <h3 className="text-sm font-bold text-white">{titulo}</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white"><X size={18} /></button>
        </div>
        <div className="flex gap-1 p-3 border-b border-slate-800 shrink-0">
          {['all', 'error', 'warn', 'info', 'debug'].map(l => (
            <button key={l} onClick={() => setLogFilter(l)} className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${logFilter === l ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-white'}`}>{l}</button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-3 font-mono text-[11px] space-y-1">
          {filteredLogs.length === 0 ? (
            <p className="text-slate-600 text-center py-8">Sin logs</p>
          ) : (
            filteredLogs.map((l, i) => (
              <div key={i} className={`px-2 py-1 rounded ${l.level === 'error' ? 'bg-red-950/30 text-red-300' : l.level === 'warn' ? 'bg-amber-950/30 text-amber-300' : 'text-slate-400'}`}>
                <span className="text-slate-600">[{l.timestamp?.slice(11,19)}]</span>{' '}
                <span className="font-bold uppercase">[{l.level}]</span>{' '}
                {l.message}
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
