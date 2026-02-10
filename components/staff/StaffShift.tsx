import React, { useState } from 'react';
import { Card, Button, Badge } from '../ui/common';
import { EventData, Booth } from '../../types';
import { Calendar, Clock, AlertCircle, CheckCircle } from 'lucide-react';

export default function StaffShift({ user, events, manualEvents, onGoToProfile, onSubmitShift }: any) {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [timePreferences, setTimePreferences] = useState<Record<string, { type: 'base' | 'custom', baseId?: string, start?: string, end?: string }>>({});

  if (!user.isProfileComplete) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
        <div className="bg-red-50 text-red-600 p-4 rounded-full border-2 border-red-200">
          <AlertCircle size={48} />
        </div>
        <h2 className="text-xl font-bold text-gray-900">プロフィール未登録</h2>
        <p className="text-gray-700 text-sm font-medium">シフトを提出するには、個人情報の登録が必要です。給与振込口座などの設定を行ってください。</p>
        <Button onClick={onGoToProfile} className="mt-4 w-full py-3 font-bold">個人情報設定へ進む</Button>
      </div>
    );
  }

  const filterEventsByDepartment = (evs: EventData[]) => {
    return evs.filter(ev => {
      return ev.booths.some((b: Booth) => {
        if (user.department === 'OPERATION' && b.category === '運営') return true;
        if (user.department?.startsWith('FOOD') && b.category === '飲食') return true;
        return false;
      });
    });
  };

  const availableEvents = filterEventsByDepartment(events);
  const selectedEvent = events.find((e: EventData) => e.id === selectedEventId);

  const toggleDate = (dateStr: string) => {
    if (selectedDates.includes(dateStr)) {
      setSelectedDates(selectedDates.filter(d => d !== dateStr));
      const newPrefs = { ...timePreferences };
      delete newPrefs[dateStr];
      setTimePreferences(newPrefs);
    } else {
      setSelectedDates([...selectedDates, dateStr].sort());
      setTimePreferences({
        ...timePreferences,
        [dateStr]: { type: 'base', baseId: selectedEvent?.baseTimes[0]?.id }
      });
    }
  };

  const handleTimePrefChange = (date: string, field: string, value: any) => {
    setTimePreferences(prev => ({
      ...prev,
      [date]: { ...prev[date], [field]: value }
    }));
  };

  const handleSubmit = () => {
    if (selectedEventId) {
      onSubmitShift(selectedEventId);
    }
    alert(`${selectedEvent?.name} のシフト希望（${selectedDates.length}日分）を提出しました！`);
    setSelectedEventId(null);
    setSelectedDates([]);
    setTimePreferences({});
  };

  return (
    <div className="space-y-4 pb-32">
      <h2 className="font-bold text-xl text-gray-900 mb-2 flex items-center gap-2"><Calendar size={22} className="text-indigo-600" /> シフト提出</h2>
      
      {!selectedEventId ? (
        <div className="space-y-4">
          <p className="text-sm font-medium text-gray-700">あなたの所属部門で募集がある直近のイベントです。</p>
          
          {availableEvents.length === 0 ? (
            <Card className="text-center p-10 border-2 border-dashed border-gray-300">
              <Calendar size={48} className="mx-auto text-gray-400 mb-4" />
              <p className="font-bold text-gray-800 text-lg">現在募集がありません。</p>
              <p className="text-sm text-gray-600 mt-2 font-medium">新しいイベントの募集が開始されるまでお待ちください。</p>
            </Card>
          ) : (
            availableEvents.map((ev: EventData) => {
              const isSubmitted = manualEvents?.some((m: EventData) => m.id === ev.id);
              
              return (
                <Card 
                  key={ev.id} 
                  className={`border shadow-sm hover:shadow-md transition-shadow relative overflow-hidden ${isSubmitted ? 'border-green-300 bg-green-50/40' : 'border-gray-300'}`}
                >
                  {isSubmitted && (
                    <div className="absolute top-0 left-0 w-2 h-full bg-green-500"></div>
                  )}
                  
                  <div className={`pl-3 ${isSubmitted ? 'pr-1' : ''}`}>
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-lg text-indigo-800">{ev.name}</h3>
                      {isSubmitted && (
                        <Badge color="green" className="flex items-center gap-1.5 px-2.5 py-1 text-xs shadow-sm"><CheckCircle size={14}/> 提出済</Badge>
                      )}
                    </div>
                    
                    <p className={`text-sm font-bold text-gray-700 mb-3 p-2 rounded border ${isSubmitted ? 'bg-white/80 border-green-100' : 'bg-gray-100 border-transparent'}`}>
                      日程: {ev.dates[0]} 〜 {ev.dates[ev.dates.length - 1]}
                    </p>
                    
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {ev.booths.map((b: Booth) => (
                        <Badge key={b.id} color={b.category === '飲食' ? 'red' : b.category === '運営' ? 'blue' : 'yellow'}>{b.name}</Badge>
                      ))}
                    </div>
                    
                    <Button 
                      variant={isSubmitted ? "outline" : "primary"} 
                      className={`w-full text-base py-3 font-bold transition-all ${
                        isSubmitted 
                          ? 'border-2 border-green-500 text-green-700 bg-white hover:bg-green-50 shadow-sm' 
                          : 'shadow-md'
                      }`}
                      onClick={() => setSelectedEventId(ev.id)}
                    >
                      {isSubmitted ? "提出済 (変更・再提出する)" : "このイベントのシフトを提出"}
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="bg-indigo-700 text-white shadow-md border-none">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-lg">{selectedEvent?.name}</h3>
              <button onClick={() => setSelectedEventId(null)} className="text-xs font-bold bg-white/20 px-3 py-1.5 rounded border border-white/30 hover:bg-white/30 transition-colors">一覧に戻る</button>
            </div>
            <p className="text-sm font-medium text-indigo-50 bg-indigo-800/50 p-2 rounded">出勤可能な日を選択し、希望時間を入力してください。</p>
          </Card>

          <Card className="border-gray-300 shadow-sm">
            <div className="grid grid-cols-4 gap-2 mb-4">
              {selectedEvent?.dates.map((dStr: string) => {
                const isSelected = selectedDates.includes(dStr);
                const parts = dStr.split('-');
                const d = new Date(parseInt(parts[0]), parseInt(parts[1])-1, parseInt(parts[2]));
                const dayStr = ['日','月','火','水','木','金','土'][d.getDay()];
                
                return (
                  <button
                    key={dStr}
                    type="button"
                    onClick={() => toggleDate(dStr)}
                    className={`flex flex-col items-center py-3 px-1 rounded-lg border-2 transition-all ${
                      isSelected ? 'bg-indigo-600 border-indigo-600 text-white shadow-md scale-[1.02]' : 'bg-gray-50 border-gray-300 text-gray-700 hover:border-indigo-400 hover:bg-indigo-50'
                    }`}
                  >
                    <span className="text-xs font-bold mb-1">{dayStr}</span>
                    <span className="font-black text-xl leading-none">{d.getDate()}</span>
                  </button>
                );
              })}
            </div>

            {selectedDates.length > 0 && (
              <div className="space-y-5 border-t border-gray-300 pt-5">
                <h4 className="font-bold text-gray-900 flex items-center gap-1 text-lg"><Clock size={20} className="text-indigo-600"/> 時間の指定</h4>
                {selectedDates.map(date => {
                  const pref = timePreferences[date];
                  const parts = date.split('-');
                  const month = parseInt(parts[1]);
                  const day = parseInt(parts[2]);
                  
                  return (
                    <div key={date} className="bg-gray-100 p-4 rounded-lg border border-gray-300 text-sm shadow-sm">
                      <p className="font-black text-indigo-900 text-base mb-3 bg-white w-fit px-3 py-1 rounded shadow-sm border border-gray-200">{month}月{day}日</p>
                      
                      <div className="flex gap-4 mb-3">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input type="radio" name={`type-${date}`} checked={pref?.type === 'base'} onChange={() => handleTimePrefChange(date, 'type', 'base')} className="text-indigo-600 w-4 h-4" />
                          <span className="font-bold text-gray-800">規定シフトから選ぶ</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input type="radio" name={`type-${date}`} checked={pref?.type === 'custom'} onChange={() => handleTimePrefChange(date, 'type', 'custom')} className="text-indigo-600 w-4 h-4" />
                          <span className="font-bold text-gray-800">自由入力</span>
                        </label>
                      </div>

                      {pref?.type === 'base' ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {selectedEvent?.baseTimes.map((bt) => (
                            <button
                              key={bt.id}
                              type="button"
                              onClick={() => handleTimePrefChange(date, 'baseId', bt.id)}
                              className={`p-3 rounded-lg text-sm text-center border-2 transition-colors ${pref.baseId === bt.id ? 'bg-indigo-100 border-indigo-600 text-indigo-900 font-bold shadow-sm' : 'bg-white border-gray-300 text-gray-700 hover:border-indigo-400 hover:bg-indigo-50'}`}
                            >
                              <div className="mb-1 text-xs font-bold opacity-80">{bt.label}</div>
                              <div className="font-mono font-bold text-base">{bt.startTime} - {bt.endTime}</div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 bg-white p-3 rounded border border-gray-300 shadow-inner">
                          <input type="time" className="border border-gray-300 rounded p-2 w-full text-gray-900 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-bold" value={pref?.start || ''} onChange={(e) => handleTimePrefChange(date, 'start', e.target.value)} />
                          <span className="font-bold text-gray-600">〜</span>
                          <input type="time" className="border border-gray-300 rounded p-2 w-full text-gray-900 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-bold" value={pref?.end || ''} onChange={(e) => handleTimePrefChange(date, 'end', e.target.value)} />
                        </div>
                      )}
                    </div>
                  );
                })}
                
                <Button className="w-full mt-6 py-4 text-lg font-bold shadow-lg" onClick={handleSubmit}>
                  {selectedDates.length}日分のシフトを提出する
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}