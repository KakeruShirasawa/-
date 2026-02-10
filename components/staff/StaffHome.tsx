import React, { useState } from 'react';
import { Card, Button, Modal, Select, Input, Badge } from '../ui/common';
import { Megaphone, Stethoscope, CalendarCheck, Clock, FileText, Flag, PlayCircle, StopCircle, Bell, MapPin, CheckCircle, Navigation, Edit3 } from 'lucide-react';
import { DUMMY_URGENT } from '../../constants';
import { EventData, DailySchedule, AttendanceRecord } from '../../types';

export default function StaffHome({ user, events, attendances, onClockAction, onGoToAttendance }: any) {
  const [showAbsenceModal, setShowAbsenceModal] = useState(false);
  const [absenceType, setAbsenceType] = useState('LATE');
  const [absenceReason, setAbsenceReason] = useState('');
  const [absenceRoute, setAbsenceRoute] = useState('');
  
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  // 自分の全スケジュール
  const mySchedules = (attendances || []).filter((a: AttendanceRecord) => a.staffId === user.id);
  
  // 今日のスケジュール
  const todaySchedule = mySchedules.find((a: AttendanceRecord) => a.date === todayStr);

  // 次回の予定 (未打刻の中で直近のもの)
  const upcomingSchedules = mySchedules.filter((a: AttendanceRecord) => a.clockIn === null && a.date >= todayStr).sort((a: AttendanceRecord, b: AttendanceRecord) => a.date.localeCompare(b.date));
  const nextSchedule = upcomingSchedules.length > 0 ? upcomingSchedules[0] : null;

  const eventDetail = nextSchedule ? events.find((e: EventData) => e.id === nextSchedule.eventId) : null;
  const todayDailySchedule = eventDetail?.schedules?.find((s: DailySchedule) => s.date === nextSchedule?.date);

  const notifications: any[] = [];

  const handleSendAbsence = () => {
    if (!absenceReason) return alert('理由を入力してください');
    setShowAbsenceModal(false);
    alert('管理者に連絡を送信しました。');
    setAbsenceReason('');
    setAbsenceRoute('');
  };

  const handleClockActionWrapper = (type: 'IN' | 'OUT') => {
    if (!todaySchedule) return;
    setIsGettingLocation(true);
    // GPS取得のモックアニメーション
    setTimeout(() => {
      setIsGettingLocation(false);
      onClockAction(type, todaySchedule.id);
      alert('現在地を記録し、打刻を完了しました。');
    }, 1500);
  };

  return (
    <div className="space-y-6 pb-32">
      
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

      {/* 本日のWeb打刻パネル (今日の予定がある場合のみ表示) */}
      {todaySchedule && (
        <Card className="border-2 border-indigo-500 shadow-lg bg-white relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-indigo-500 text-white text-xs px-3 py-1 rounded-bl-lg font-bold">本日のシフト</div>
          <div className="mb-4">
            <p className="text-sm font-bold text-gray-500 mb-1">{todaySchedule.date} の予定</p>
            <h2 className="text-xl font-black text-indigo-900">{todaySchedule.eventName}</h2>
            <div className="font-mono text-gray-600 font-bold bg-gray-100 px-2 py-1 rounded inline-block mt-2 text-sm">
              {todaySchedule.scheduledStart} 〜 {todaySchedule.scheduledEnd}
            </div>
          </div>

          <div className="flex gap-4 justify-center">
             <button 
                className={`flex-1 py-4 rounded-2xl flex flex-col items-center justify-center transition-all shadow-md ${
                  todaySchedule.clockIn 
                    ? 'bg-gray-100 text-gray-400 border-2 border-gray-200 cursor-not-allowed' 
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'
                }`}
                disabled={!!todaySchedule.clockIn || isGettingLocation}
                onClick={() => handleClockActionWrapper('IN')}
             >
                {isGettingLocation && !todaySchedule.clockIn ? (
                  <Navigation className="animate-spin mb-2" size={32} />
                ) : (
                  <PlayCircle size={32} className={`mb-2 ${!todaySchedule.clockIn ? 'fill-current text-white' : ''}`} />
                )}
                <span className="font-black text-xl">出勤</span>
                {todaySchedule.clockIn && <span className="text-xs font-bold mt-1">{todaySchedule.clockIn} 打刻済</span>}
             </button>
             
             <button 
                className={`flex-1 py-4 rounded-2xl flex flex-col items-center justify-center transition-all shadow-md ${
                  (!todaySchedule.clockIn || todaySchedule.clockOut)
                    ? 'bg-gray-100 text-gray-400 border-2 border-gray-200 cursor-not-allowed' 
                    : 'bg-red-600 text-white hover:bg-red-700 active:scale-95'
                }`}
                disabled={!todaySchedule.clockIn || !!todaySchedule.clockOut || isGettingLocation}
                onClick={() => handleClockActionWrapper('OUT')}
             >
                {isGettingLocation && todaySchedule.clockIn && !todaySchedule.clockOut ? (
                  <Navigation className="animate-spin mb-2" size={32} />
                ) : (
                  <StopCircle size={32} className={`mb-2 ${todaySchedule.clockIn && !todaySchedule.clockOut ? 'fill-current text-white' : ''}`} />
                )}
                <span className="font-black text-xl">退勤</span>
                {todaySchedule.clockOut && <span className="text-xs font-bold mt-1">{todaySchedule.clockOut} 打刻済</span>}
             </button>
          </div>
          <div className="mt-3 text-center">
            <span className="text-[10px] font-bold text-gray-500 flex items-center justify-center gap-1">
              <MapPin size={12}/> 打刻時に位置情報(GPS)を送信します
            </span>
          </div>
        </Card>
      )}

      {/* 次回の予定パネル（今日がない場合のみ目立たせる） */}
      {!todaySchedule && (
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
      )}

      <Card className="border-t-4 border-yellow-400 shadow-md">
        <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2 text-lg">
          <Bell size={20} className="text-yellow-500" /> お知らせ・通知
        </h3>
        {notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map(note => (
              <div key={note.id} className="flex gap-3 items-start border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                <div className="flex-shrink-0 mt-0.5">
                  {note.isNew ? (
                    <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 shadow-sm"></div>
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-gray-300 mt-1.5"></div>
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-500 mb-1">{note.date}</p>
                  <p className={`text-sm font-medium leading-snug ${note.isNew ? 'text-gray-900 font-bold' : 'text-gray-700'}`}>
                    {note.title}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center p-4 text-gray-500 text-sm font-bold">
            現在、新しいお知らせはありません。
          </div>
        )}
      </Card>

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
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4">
        <button 
          onClick={() => setShowAbsenceModal(true)}
          className="flex flex-col items-center justify-center gap-3 bg-white p-5 rounded-2xl shadow-md border border-gray-200 text-gray-800 hover:border-red-400 hover:text-red-700 transition-colors group active:scale-95"
        >
          <div className="bg-red-50 p-4 rounded-full text-red-600 group-hover:bg-red-100 transition-colors"><Stethoscope size={28} /></div>
          <span className="text-sm font-bold">遅刻・欠席の連絡</span>
        </button>
        <button 
          onClick={onGoToAttendance}
          className="flex flex-col items-center justify-center gap-3 bg-white p-5 rounded-2xl shadow-md border border-gray-200 text-gray-800 hover:border-indigo-400 hover:text-indigo-700 transition-colors active:scale-95 group"
        >
          <div className="bg-indigo-50 p-4 rounded-full text-indigo-600 group-hover:bg-indigo-100 transition-colors"><Edit3 size={28} /></div>
          <span className="text-sm font-bold">打刻修正の依頼</span>
        </button>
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

          <Button className="w-full flex justify-center items-center gap-2 py-4 font-bold text-lg shadow-lg" variant="danger" onClick={handleSendAbsence}>
            <Stethoscope size={20} /> 管理者に送信する
          </Button>
        </div>
      </Modal>
    </div>
  );
}
