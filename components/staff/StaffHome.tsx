import React, { useState } from 'react';
import { Card, Button, Modal, Select, Input, Badge } from '../ui/common';
import { Megaphone, Stethoscope, CalendarCheck, Clock, FileText, Flag, PlayCircle, StopCircle } from 'lucide-react';
import { DUMMY_URGENT, DUMMY_ATTENDANCES } from '../../constants';
import { EventData, DailySchedule } from '../../types';

export default function StaffHome({ user, events }: any) {
  const [showAbsenceModal, setShowAbsenceModal] = useState(false);
  const [absenceType, setAbsenceType] = useState('LATE');
  const [absenceReason, setAbsenceReason] = useState('');
  const [absenceRoute, setAbsenceRoute] = useState('');

  const schedules = DUMMY_ATTENDANCES.filter(a => a.clockIn === null);
  const nextSchedule = schedules.length > 0 ? schedules[0] : null;

  // INITIAL_EVENTSの代わりにpropsから渡されるeventsを使用してスケジュールを参照
  const eventDetail = nextSchedule ? events.find((e: EventData) => e.id === nextSchedule.eventId) : null;
  const todayDailySchedule = eventDetail?.schedules?.find((s: DailySchedule) => s.date === nextSchedule?.date);

  const handleSendAbsence = () => {
    if (!absenceReason) return alert('理由を入力してください');
    setShowAbsenceModal(false);
    alert('管理者に連絡を送信しました。');
    setAbsenceReason('');
    setAbsenceRoute('');
  };

  return (
    <div className="space-y-6">
      
      {DUMMY_URGENT.length > 0 && (
        <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded shadow-sm border border-red-200">
          <div className="flex items-center gap-2 text-red-800 font-bold mb-2 text-lg">
            <Megaphone size={20} /> 急募・不足のお知らせ
          </div>
          {DUMMY_URGENT.map(u => (
            <p key={u.id} className="text-sm font-medium text-red-900 mb-2">{u.message}</p>
          ))}
          <Button variant="outline" size="sm" className="mt-2 text-sm font-bold border-2 border-red-500 text-red-700 bg-white hover:bg-red-50 w-full py-2">シフトを追加提出する</Button>
        </div>
      )}

      <Card className="bg-gradient-to-br from-indigo-700 to-purple-800 text-white border-none shadow-lg relative overflow-hidden p-6">
        <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full bg-white opacity-10"></div>
        <div className="absolute bottom-0 left-0 -ml-8 -mb-8 w-24 h-24 rounded-full bg-white opacity-10"></div>

        <h2 className="text-lg font-bold mb-4 relative z-10 flex items-center gap-2">
          <CalendarCheck size={22} className="text-indigo-200" /> 次回の勤務予定
        </h2>
        
        {nextSchedule ? (
          <div className="relative z-10 bg-black/30 p-5 rounded-xl backdrop-blur-sm border border-white/20 shadow-inner">
            <div className="font-black text-2xl mb-1 text-white tracking-wide">{nextSchedule.date}</div>
            <div className="text-base font-bold text-white mb-4 opacity-90">{nextSchedule.eventName}</div>
            <div className="flex items-center gap-2 font-mono font-bold bg-white text-indigo-900 w-fit px-3 py-1.5 rounded shadow-sm">
              <Clock size={18} /> {nextSchedule.scheduledStart} 〜 {nextSchedule.scheduledEnd}
            </div>
          </div>
        ) : (
          <div className="relative z-10 bg-black/20 p-5 rounded-xl text-center backdrop-blur-sm border border-white/20">
            <p className="text-sm font-bold text-white">現在確定している勤務予定はありません。</p>
          </div>
        )}
      </Card>

      {/* 本日の全体スケジュール セクションのUI改善 */}
      {todayDailySchedule && (
        <Card className="border-t-4 border-indigo-600 shadow-md">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2 text-lg">
            <Clock size={20} className="text-indigo-600" /> 本日の全体スケジュール
          </h3>
          <div className="grid grid-cols-3 gap-2 text-center mb-6">
            <div className="bg-indigo-50 border border-indigo-100 p-2 rounded-lg flex flex-col items-center justify-center">
              <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-700 mb-1"><Flag size={12}/> 全体集合</span>
              <span className="font-black text-indigo-900 text-lg">{todayDailySchedule.gatherTime}</span>
            </div>
            <div className="bg-blue-50 border border-blue-100 p-2 rounded-lg flex flex-col items-center justify-center">
              <span className="flex items-center gap-1 text-[10px] font-bold text-blue-700 mb-1"><PlayCircle size={12}/> OPEN</span>
              <span className="font-black text-blue-900 text-lg">{todayDailySchedule.openTime}</span>
            </div>
            <div className="bg-red-50 border border-red-100 p-2 rounded-lg flex flex-col items-center justify-center">
              <span className="flex items-center gap-1 text-[10px] font-bold text-red-700 mb-1"><StopCircle size={12}/> CLOSE</span>
              <span className="font-black text-red-900 text-lg">{todayDailySchedule.closeTime}</span>
            </div>
          </div>
          
          {todayDailySchedule.stageEvents && todayDailySchedule.stageEvents.length > 0 && (
            <div>
              <p className="text-sm font-bold text-gray-700 mb-3 border-b-2 border-gray-200 pb-1">ステージ・イベント等</p>
              <div className="relative border-l-2 border-indigo-200 ml-3 pl-5 space-y-4">
                {todayDailySchedule.stageEvents.map((ev: any, i: number) => (
                  <div key={i} className="text-sm flex gap-3 items-center relative">
                    <div className="absolute -left-[26px] top-1/2 -translate-y-1/2 w-3 h-3 bg-indigo-600 rounded-full border-2 border-white ring-2 ring-indigo-100 shadow-sm"></div>
                    <span className="font-mono font-bold text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100 w-16 shrink-0 text-center shadow-sm">{ev.time}</span>
                    <span className="font-bold text-gray-800 leading-tight">{ev.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4">
        <button 
          onClick={() => setShowAbsenceModal(true)}
          className="flex flex-col items-center justify-center gap-3 bg-white p-5 rounded-xl shadow-sm border border-gray-200 text-gray-800 hover:border-red-400 hover:text-red-700 transition-colors group"
        >
          <div className="bg-red-50 p-4 rounded-full text-red-600 group-hover:bg-red-100 transition-colors"><Stethoscope size={28} /></div>
          <span className="text-sm font-bold">遅刻・欠席の連絡</span>
        </button>
        <div className="flex flex-col items-center justify-center gap-3 bg-white p-5 rounded-xl shadow-sm border border-gray-200 text-gray-800 hover:border-indigo-400 hover:text-indigo-700 transition-colors cursor-pointer group">
          <div className="bg-indigo-50 p-4 rounded-full text-indigo-600 group-hover:bg-indigo-100 transition-colors"><FileText size={28} /></div>
          <span className="text-sm font-bold">業務マニュアル確認</span>
        </div>
      </div>

      <Modal isOpen={showAbsenceModal} onClose={() => setShowAbsenceModal(false)} title="遅延・体調不良の連絡">
        <div className="space-y-4">
          <div className="bg-red-50 border border-red-200 text-red-900 p-4 rounded-lg text-sm font-bold mb-4 shadow-sm">
            管理者に直接通知が送信されます。<br/>急ぎの場合はお電話も併せてお願いします。
          </div>
          
          <Select 
            label="連絡種別" 
            value={absenceType} 
            onChange={(e:any) => setAbsenceType(e.target.value)}
            options={[
              { value: 'LATE', label: '遅刻・遅延' },
              { value: 'ABSENCE', label: '体調不良・欠席' }
            ]}
          />
          
          <div className="mb-4">
            <label className="block text-sm font-bold text-gray-800 mb-1">理由・詳細 *</label>
            <textarea 
              className="w-full border border-gray-300 rounded p-3 text-gray-900 bg-white placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[100px]"
              placeholder="例：発熱のため、電車遅延のため..."
              value={absenceReason}
              onChange={(e) => setAbsenceReason(e.target.value)}
            />
          </div>

          {absenceType === 'LATE' && (
            <Input 
              label="利用路線 (遅延の場合)" 
              placeholder="例：JR山手線" 
              value={absenceRoute}
              onChange={(e:any) => setAbsenceRoute(e.target.value)}
            />
          )}

          <Button className="w-full flex justify-center items-center gap-2 py-3 font-bold text-lg" variant="danger" onClick={handleSendAbsence}>
            <Stethoscope size={20} /> 管理者に送信する
          </Button>
        </div>
      </Modal>
    </div>
  );
}