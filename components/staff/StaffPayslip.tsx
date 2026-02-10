import React from 'react';
import { Card, Button } from '../ui/common';
import { FileText, Download, Calendar } from 'lucide-react';
import { EventData } from '../../types';

export default function StaffPayslip({ events }: { events: EventData[] }) {
  // 動的な events データから給与振込日が設定されているものを抽出
  const payEvents = (events || []).filter(e => e.payday);

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-lg mb-2">給与明細・振込日</h2>

      {payEvents.length === 0 ? (
        <Card className="text-center p-8 border-2 border-dashed border-gray-300">
          <Calendar size={40} className="mx-auto text-gray-400 mb-3" />
          <p className="text-sm font-bold text-gray-600">現在、給与振込日が確定しているイベントはありません。</p>
        </Card>
      ) : (
        payEvents.map(ev => (
          <Card key={ev.id} className="relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-green-100 text-green-800 text-xs px-2 py-1 rounded-bl font-bold">発行済</div>
            <h3 className="font-bold text-indigo-700 mb-1">{ev.name}</h3>
            
            <div className="flex items-center gap-2 text-sm text-gray-600 mb-4 bg-gray-50 p-2 rounded border border-gray-100">
              <Calendar size={16} className="text-gray-500" />
              <span>給与振込予定日: <strong className="text-gray-800">{ev.payday}</strong></span>
            </div>

            <div className="border border-indigo-100 bg-indigo-50 rounded p-3 flex justify-between items-center shadow-sm">
              <div className="flex items-center gap-2 text-indigo-800">
                <FileText size={20} />
                <span className="font-bold text-sm">給与明細PDF</span>
              </div>
              <Button variant="outline" size="sm" className="bg-white text-xs py-1.5 px-3 flex items-center gap-1 font-bold border-indigo-300">
                <Download size={14} /> ダウンロード
              </Button>
            </div>
          </Card>
        ))
      )}

      <div className="text-center mt-8 text-gray-500">
        <p className="text-sm font-medium">※ イベント終了後、経理処理が完了次第こちらに明細がアップロードされます。</p>
      </div>
    </div>
  );
}