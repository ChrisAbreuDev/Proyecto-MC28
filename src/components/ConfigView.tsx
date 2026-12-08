import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { AppConfig } from '../types/campaign';

interface ConfigViewProps {
  config: AppConfig;
  onSaveConfig: (nextConfig: AppConfig) => void;
}

export const ConfigView: React.FC<ConfigViewProps> = ({ config, onSaveConfig }) => {
  const [cierreInscripciones, setCierreInscripciones] = useState(config.cierreInscripciones);
  const [metaSimpatizantes, setMetaSimpatizantes] = useState(String(config.metaSimpatizantes));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMeta = Math.max(100, Number(metaSimpatizantes) || 2500);
    onSaveConfig({
      cierreInscripciones,
      metaSimpatizantes: parsedMeta,
    });
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Ajustes de la Plataforma</h2>
        <p className="text-sm text-slate-500">
          Configura las fechas de corte y las metas globales de inscripción.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div>
          <label
            htmlFor="config-cierre"
            className="block text-sm font-semibold text-slate-700 mb-1.5"
          >
            Cierre de Inscripciones
          </label>
          <input
            id="config-cierre"
            type="date"
            value={cierreInscripciones}
            onChange={(e) => setCierreInscripciones(e.target.value)}
            required
            className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
          />
        </div>

        <div>
          <label
            htmlFor="config-meta"
            className="block text-sm font-semibold text-slate-700 mb-1.5"
          >
            Meta Global de Simpatizantes
          </label>
          <input
            id="config-meta"
            type="number"
            min={100}
            step={50}
            value={metaSimpatizantes}
            onChange={(e) => setMetaSimpatizantes(e.target.value)}
            required
            className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0056B3] hover:bg-[#003D80] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Cambios</span>
          </button>
        </div>
      </form>
    </div>
  );
};
