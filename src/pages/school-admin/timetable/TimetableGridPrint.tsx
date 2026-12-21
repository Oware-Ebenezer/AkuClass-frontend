import type { ReactNode } from 'react';
import { DAYS } from '../../../constants/timetable';
import type { Period } from '../../../types/timetable';

interface Props { periods: Period[]; cell: (day: number, period: Period) => ReactNode; }

/** Days down the side, periods across the top; breaks and assembly print as shaded columns. */
export function TimetableGridPrint({ periods, cell }: Props) {
  const border = 'border border-black/40 px-1.5 py-1';
  return (
    <table className="w-full table-fixed border-collapse text-[10px]">
      <thead>
        <tr>
          <th className={`${border} w-20 bg-black/5 text-left`}>Day</th>
          {periods.map((p) => (
            <th key={p.id} className={`${border} bg-black/5 ${p.kind === 'LESSON' ? '' : 'w-12'}`}>
              <div className="font-semibold">{p.label}</div>
              <div className="font-normal">{p.start_time}–{p.end_time}</div>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {DAYS.map((d) => (
          <tr key={d.value} className="break-inside-avoid">
            <th className={`${border} text-left font-semibold`}>{d.label}</th>
            {periods.map((p) => (
              <td key={p.id} className={`${border} h-12 align-top ${p.kind === 'LESSON' ? '' : 'bg-black/5 text-center italic'}`}>
                {p.kind === 'LESSON' ? cell(d.value, p) : ''}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
