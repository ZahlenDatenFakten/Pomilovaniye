import React, { useMemo } from 'react';
import { Trash2, Clock } from 'lucide-react';
import { CustomSelect } from './CustomSelect';
import { CalculatedArticleRow, LABELS, PardonArticleRow } from '../types/pardon';

interface ArticleRowProps {
  row: CalculatedArticleRow;
  onUpdate: (id: string, field: keyof PardonArticleRow, value: string) => void;
  onSetNow: (id: string) => void;
  onRemove: (id: string) => void;
}

const SEVERITY_OPTIONS = Object.entries(LABELS).map(([k, v]) => ({ value: k, label: v }));

export const ArticleRow = React.memo<ArticleRowProps>(({
  row,
  onUpdate,
  onSetNow,
  onRemove,
}) => {
  const statusBadge = useMemo(() => {
    if (!row.isBlocked) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          {row.statusText}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
        {row.statusText}
      </span>
    );
  }, [row.isBlocked, row.statusText]);

  return (
    <tr className="group hover:bg-white/[0.025] transition-colors duration-75">
      <td className="py-1.5 pl-3 pr-1 w-9">
        <button
          type="button"
          onClick={() => onRemove(row.id)}
          className="p-1.5 rounded-md text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          title="Удалить статью"
          aria-label="Удалить статью"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </td>

      <td className="py-1.5 px-2">
        <input
          type="text"
          value={row.code}
          placeholder="12.8"
          onChange={e => onUpdate(row.id, 'code', e.target.value)}
          className="wb-cell-input px-2 py-1.5 text-[13px] font-mono font-semibold text-zinc-100 w-32"
        />
      </td>

      <td className="py-1.5 px-2">
        <input
          type="text"
          value={row.date}
          placeholder="ДД.ММ.ГГГГ"
          onChange={e => onUpdate(row.id, 'date', e.target.value)}
          className="wb-cell-input px-2 py-1.5 text-[13px] font-mono text-zinc-300 w-28 tabular-nums"
        />
      </td>

      <td className="py-1.5 px-2">
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={row.time}
            placeholder="ЧЧ:ММ"
            onChange={e => onUpdate(row.id, 'time', e.target.value)}
            className="wb-cell-input px-2 py-1.5 text-[13px] font-mono text-zinc-300 w-[72px] tabular-nums"
          />
          <button
            type="button"
            onClick={() => onSetNow(row.id)}
            className="p-1 rounded-md text-zinc-600 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
            title="Поставить текущее время"
            aria-label="Поставить текущее время"
          >
            <Clock className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>

      <td className="py-1.5 px-2 min-w-[210px]">
        <CustomSelect
          value={row.tyazhest}
          onChange={val => onUpdate(row.id, 'tyazhest', val)}
          options={SEVERITY_OPTIONS}
          size="sm"
        />
      </td>

      <td className="py-1.5 px-3 text-right font-mono font-semibold text-[13px] tabular-nums text-zinc-100">
        {row.price ? `$${row.price.toLocaleString('ru-RU')}` : '—'}
      </td>

      <td className="py-1.5 pl-2 pr-4 text-right whitespace-nowrap">
        {statusBadge}
      </td>
    </tr>
  );
});

ArticleRow.displayName = 'ArticleRow';
