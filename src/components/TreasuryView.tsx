import React from 'react';
import { Copy, Trash2, Landmark } from 'lucide-react';
import { TreasuryEntry } from '../types/pardon';

interface TreasuryViewProps {
  entries: TreasuryEntry[];
  totalAll: number;
  amount80: number;
  amount20: number;
  reportText: string;
  onCopyReport: () => void;
  onClearAll: () => void;
  onRemoveEntry: (id: string) => void;
}

export const TreasuryView: React.FC<TreasuryViewProps> = ({
  entries,
  totalAll,
  amount80,
  amount20,
  reportText,
  onCopyReport,
  onClearAll,
  onRemoveEntry,
}) => {
  return (
    <div className="space-y-4">
      {/* Top Action & Summary Strip */}
      <section className="wb-surface p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Реестр казны за текущую смену
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Учёт выданных помилований и сводный рапорт для сдачи в казну
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCopyReport}
              className="wb-btn-primary px-3.5 py-2 text-xs flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Скопировать отчёт казны</span>
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 border border-white/[0.08] hover:border-rose-500/20 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Очистить</span>
            </button>
          </div>
        </div>

        {/* Clean Hairline KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] bg-[#0B0C0E] rounded-lg border border-white/[0.08]">
          <div className="p-3.5">
            <span className="text-xs text-zinc-500 block">Помиловано граждан</span>
            <span className="text-xl font-semibold font-mono text-zinc-100 tabular-nums mt-1 block">
              {entries.length}
            </span>
          </div>

          <div className="p-3.5">
            <span className="text-xs text-zinc-500 block">Общая сумма</span>
            <span className="text-xl font-semibold font-mono text-zinc-100 tabular-nums mt-1 block">
              ${totalAll.toLocaleString('ru-RU')}
            </span>
          </div>

          <div className="p-3.5">
            <span className="text-xs text-emerald-400/90 block">В казну штата (80%)</span>
            <span className="text-xl font-semibold font-mono text-emerald-400 tabular-nums mt-1 block">
              ${amount80.toLocaleString('ru-RU')}
            </span>
          </div>

          <div className="p-3.5">
            <span className="text-xs text-zinc-500 block">Сотрудникам (20%)</span>
            <span className="text-xl font-semibold font-mono text-zinc-200 tabular-nums mt-1 block">
              ${amount20.toLocaleString('ru-RU')}
            </span>
          </div>
        </div>

        {/* Report Output */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500">Текст рапорта сдачи казны</span>
            <button
              type="button"
              onClick={onCopyReport}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              <span>Копировать</span>
            </button>
          </div>
          <div className="bg-[#0B0C0E] border border-white/[0.08] rounded-lg p-3 font-mono text-xs text-zinc-300 whitespace-pre-line select-all leading-relaxed">
            {reportText}
          </div>
        </div>
      </section>

      {/* Ledger Table */}
      <section className="wb-surface overflow-hidden">
        <div className="overflow-x-auto scrollbar-hide">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-zinc-500 text-xs font-medium">
                <th className="py-2.5 px-4">Гражданин</th>
                <th className="py-2.5 px-4">Дата</th>
                <th className="py-2.5 px-4 text-right">Сумма</th>
                <th className="py-2.5 px-4 text-right">В казну (80%)</th>
                <th className="py-2.5 px-4 text-right w-14"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-zinc-500 text-sm">
                    <Landmark className="w-6 h-6 mx-auto text-zinc-600 mb-2" />
                    <p className="text-zinc-300 font-medium">Реестр смены пуст</p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Оформите гражданина во вкладке «Оформление», чтобы запись появилась здесь
                    </p>
                  </td>
                </tr>
              ) : (
                entries.map(entry => (
                  <tr key={entry.id} className="hover:bg-white/[0.025] transition-colors duration-75">
                    <td className="py-2.5 px-4 font-medium text-zinc-100 text-[13px]">{entry.citizenName}</td>
                    <td className="py-2.5 px-4 font-mono text-zinc-400 text-xs tabular-nums">{entry.date}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-medium text-zinc-200 text-[13px] tabular-nums">
                      ${entry.amount.toLocaleString('ru-RU')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-emerald-400 text-[13px] tabular-nums">
                      ${Math.round(entry.amount * 0.8).toLocaleString('ru-RU')}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveEntry(entry.id)}
                        className="p-1.5 rounded-md text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Удалить запись"
                        aria-label="Удалить запись"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
