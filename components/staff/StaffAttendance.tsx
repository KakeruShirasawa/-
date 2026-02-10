import React, { useState } from 'react';
import { Card, Badge, Button, Modal, Input, Select } from '../ui/common';
import { Clock, CalendarCheck, Edit3 } from 'lucide-react';
import { AttendanceRecord, User } from '../../types';

export default function StaffAttendance({ attendances, user }: { attendances: AttendanceRecord[], user: User }) {
  const [tab, setTab] = useState<'history' | 'schedule'>('schedule');
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [requestNote, setRequestNote] = useState('');
  const [requestType, setRequestType] = useState('TIME_CHANGE');
  const [changeStartTime, setChangeStartTime] = useState('');
  const [changeEndTime, setChangeEndTime] = useState('');

  // 自分のデータだけに絞る
  const myData = (attendances || []).filter(a => a.staffId === user.id);
  
  const schedules = myData.filter(a => a.clockIn === null);
  const histories = myData.filter(a => a.clockIn !== null).sort((a,b) => b.date.localeCompare(a.date));

  const handleEditRequest = (record: AttendanceRecord) => {
    setSelectedRecord(record);
    setRequestNote(record.requestNote || '');
    setRequestType('TIME_CHANGE');
    setChangeStartTime(record.scheduledStart);
    setChangeEndTime(record.scheduledEnd);
  };

  const submitRequest = () => {
    if (!requestNote.trim()) {
      alert('理由・相談内容を入力してください。');
      return;
    }
    alert('管理者に修正・相談の依頼を送信しました。');
    setSelectedRecord(null);
  };

  return (
    <div className="space-y-4 pb-24">
      <h2 className="font-bold text-lg text-gray-900 mb-2">今後の予定・勤怠履歴</h2>

      <div className="flex border-b border-gray-300 mb-4 bg-white rounded-t-lg overflow-hidden shadow-sm">
        <button 
          className={`flex-1 py-3 font-bold text-center text-sm transition-colors ${tab === 'schedule' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}
          onClick={() => setTab('schedule')}
        >今後の予定</button>
        <button 
          className={`flex-1 py-3 font-bold text-center text-sm transition-colors ${tab === 'history' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}
          onClick={() => setTab('history')}
        >勤務履歴</button>
      </div>

      {tab === 'schedule' && (
        <div className="space-y-3">
          {schedules.map(s => (
            <Card key={s.id} className="p-3 border-gray-200">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="text-xs font-medium text-gray-600">{s.date}</div>
                  <div className="font-bold text-indigo-800">{s.eventName}</div>
                </div>
                <Badge color="blue">確定</Badge>
              </div>
              <div className="bg-gray-100 p-2 rounded text-sm text-center font-mono font-bold text-gray-900 mb-3 border border-gray-200">
                {s.scheduledStart} 〜 {s.scheduledEnd}
              </div>
              <Button variant="outline" size="sm" className="w-full flex items-center justify-center gap-1 py-2 font-bold" onClick={() => handleEditRequest(s)}>
                <Edit3 size={16}/> 時間変更・休みの相談
              </Button>
            </Card>
          ))}
          {schedules.length === 0 && (
            <div className="text-center p-8 text-gray-600 bg-white rounded-lg border-2 border-dashed border-gray-300">
              <CalendarCheck size={40} className="mx-auto text-gray-400 mb-3"/>
              <p className="font-medium text-sm">現在確定している勤務予定はありません。</p>
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {histories.map(h => (
            <Card key={h.id} className="p-3 border-gray-200">
              <div className="flex justify-between items-start mb-2 border-b border-gray-200 pb-2">
                <div>
                  <div className="text-xs font-medium text-gray-600">{h.date}</div>
                  <div className="font-bold text-indigo-800">{h.eventName}</div>
                </div>
                {h.status === 'APPROVED' ? <Badge color="green">承認済</Badge> : <Badge color="yellow">申請中</Badge>}
              </div>
              <div className="grid grid-cols-3 text-center text-sm mb-3 text-gray-900">
                <div className="border-r border-gray-200">
                  <span className="text-xs text-gray-600 block mb-0.5">出勤</span>
                  <span className="font-bold font-mono">{h.clockIn || '--:--'}</span>
                </div>
                <div className="border-r border-gray-200">
                  <span className="text-xs text-gray-600 block mb-0.5">退勤</span>
                  <span className="font-bold font-mono">{h.clockOut || '--:--'}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-600 block mb-0.5">休憩</span>
                  <span className="font-bold font-mono">{h.breakMinutes}分</span>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full flex items-center justify-center gap-1 py-2 font-bold" onClick={() => handleEditRequest(h)}>
                <Edit3 size={16}/> 打刻修正・休憩入力の依頼
              </Button>
            </Card>
          ))}
          {histories.length === 0 && (
            <div className="text-center p-8 text-gray-600 bg-white rounded-lg border-2 border-dashed border-gray-300">
              <Clock size={40} className="mx-auto text-gray-400 mb-3"/>
              <p className="font-medium text-sm">過去の勤務履歴はありません。</p>
            </div>
          )}
        </div>
      )}

      <Modal isOpen={!!selectedRecord} onClose={() => setSelectedRecord(null)} title={selectedRecord?.clockIn ? "打刻修正・休憩依頼" : "予定変更の相談"}>
        <div className="space-y-4 font-sans">
          <div className="bg-indigo-50 border border-indigo-200 p-3 rounded mb-4">
            <span className="text-xs font-bold text-indigo-700 block mb-1">対象イベント</span>
            <span className="font-bold text-indigo-900 text-sm">{selectedRecord?.date} {selectedRecord?.eventName}</span>
          </div>
          
          {selectedRecord?.clockIn ? (
            <div className="grid grid-cols-2 gap-3 mb-2">
              <Input label="正しい出勤時間" type="time" defaultValue={selectedRecord.clockIn} />
              <Input label="正しい退勤時間" type="time" defaultValue={selectedRecord.clockOut} />
              <Input label="実際の休憩時間(分)" type="number" defaultValue={selectedRecord.breakMinutes} className="col-span-2" />
            </div>
          ) : (
            <div className="space-y-4">
              <Select 
                label="相談内容の種類" 
                value={requestType} 
                onChange={(e:any) => setRequestType(e.target.value)}
                options={[
                  { value: 'TIME_CHANGE', label: '出退勤の時間を変更したい' },
                  { value: 'CANCEL', label: '休みにしたい (キャンセル)' }
                ]}
              />
              
              {requestType === 'TIME_CHANGE' && (
                <div className="bg-gray-100 p-3 rounded border border-gray-300">
                  <label className="block text-sm font-bold text-gray-800 mb-2">変更希望時間</label>
                  <div className="flex items-center gap-2">
                    <input type="time" className="border border-gray-300 rounded p-2 w-full text-gray-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-bold" value={changeStartTime} onChange={(e) => setChangeStartTime(e.target.value)} />
                    <span className="text-gray-700 font-bold">〜</span>
                    <input type="time" className="border border-gray-300 rounded p-2 w-full text-gray-900 bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-bold" value={changeEndTime} onChange={(e) => setChangeEndTime(e.target.value)} />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mb-4">
            <label className="block text-sm font-bold text-gray-800 mb-1">理由・詳細 *</label>
            <textarea 
              className="w-full border border-gray-300 rounded p-3 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[100px] text-gray-900 bg-white placeholder-gray-400 font-medium"
              placeholder={requestType === 'CANCEL' ? "例：体調不良のため、急な家庭の事情で..." : "例：学校の授業が延びるため、打刻を忘れてしまったため..."}
              value={requestNote}
              onChange={(e) => setRequestNote(e.target.value)}
            />
          </div>

          <Button className="w-full py-4 font-bold text-lg shadow-lg" onClick={submitRequest}>
            管理者に送信する
          </Button>
        </div>
      </Modal>
    </div>
  );
}
