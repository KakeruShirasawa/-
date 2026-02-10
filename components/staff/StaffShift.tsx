import React, { useState, useEffect } from 'react';
import { Card, Button, Badge, Input, Select } from '../ui/common';
import { EventData, Booth } from '../../types';
import { Calendar, Clock, AlertCircle, CheckCircle, MapPin, Train } from 'lucide-react';

export default function StaffShift({ user, events, manualEvents, onGoToProfile, onSubmitShift }: any) {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [timePreferences, setTimePreferences] = useState<Record<string, { type: 'base' | 'custom', baseId?: string, start?: string, end?: string }>>({});

  const userStations = (user.nearestStations || []).filter((s: string) => s.trim() !== '');

  const [departureStation, setDepartureStation] = useState(userStations.length > 0 ? userStations[0] : '');
  const [arrivalStation, setArrivalStation] = useState('');
  const [tripFee, setTripFee] = useState('');

  useEffect(() => {
    if (selectedEventId) {
      const ev = events.find((e: EventData) => e.id === selectedEventId);
      if (ev) {
        setArrivalStation(ev.nearestStation || '');
        setDepartureStation(userStations.length > 0 ? userStations[0] : '');
        setTripFee(user.transportFee ? String(user.transportFee) : '');
      }
    }
  }, [selectedEventId, events, user.transportFee]); // eslint-disable-next-line

  if (!user.isProfileComplete) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
        <div className="bg-red-50 text-red-600 p-4 rounded-full border-2 border-red-200">
          <AlertCircle size={48} />
        </div>
        <h2 className="text-xl font-bold text-gray-900">プロフィール未登録</h2>
        <p className="text-gray-700 text-sm font-medium">シフトを提出するには、個人情報の登録が必要です。給与振込口座などの設定を行ってください。</p>
        <Button onClick={onGoToProfile} className="mt-4 w-full py-4 text-lg font-bold shadow-md">個人情報設定へ進む</Button>
      </div>
    );
  }

  const filterEventsByDepartment = (evs: EventData[]) => {
    return evs.filter(ev => {
      if (ev.eventType === 'OFFICE') return true;
      return ev.booths.some((b: Booth) => {
        if (user.department === 'OPERATION' && b.category === '運営') return true;
        if (user.department?.startsWith('FOOD') && b.category === '飲食') return true;
        return false;
      });
    });
  };

  const availableEvents = filterEventsByDepartment(events);
  const selectedEvent = events.find((e: EventData) => e.id === selectedEventId);

  // 本番・搬入・搬出の全日程をまとめる
  const allEventDates = selectedEvent ? [
    ...(selectedEvent.setupDates || []),
    ...(selectedEvent.dates || []),
    ...(selectedEvent.teardownDates || [])
  ].filter((v, i, a) => a.indexOf(v) === i).sort() : [];

  const toggleDate = (dateStr: string) => {
    if (selectedDates.includes(dateStr)) {
      setSelectedDates(selectedDates.filter(d => d !== dateStr));
      const newPrefs = { ...timePreferences };
      delete newPrefs[dateStr];
      setTimePreferences(newPrefs);
    } else {
      setSelectedDates([...selectedDates, dateStr].sort());
      
      // デフォルトのベースシフトIDを設定
      let initialBaseId = undefined;
      if (selectedEvent?.eventType === 'OFFICE') {
        initialBaseId = `office_${dateStr}`;
      } else if (selectedEvent?.setupDates?.includes(dateStr) && selectedEvent?.setupBaseTimes && selectedEvent.setupBaseTimes.length > 0) {
        initialBaseId = selectedEvent.setupBaseTimes[0].id;
      } else if (selectedEvent?.teardownDates?.includes(dateStr) && selectedEvent?.teardownBaseTimes && selectedEvent.teardownBaseTimes.length > 0) {
        initialBaseId = selectedEvent.teardownBaseTimes[0].id;
      } else if (selectedEvent?.baseTimes && selectedEvent.baseTimes.length > 0) {
        initialBaseId = selectedEvent.baseTimes[0].id;
      }

      setTimePreferences({
        ...timePreferences,
        [dateStr]: { type: 'base', baseId: initialBaseId }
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
    if (!departureStation || !arrivalStation || !tripFee) {
      alert('交通費申請の項目（出発駅・到着駅・往復交通費）をすべて入力してください。');
      return;
    }

    if (selectedEventId) {
      onSubmitShift(selectedEventId, selectedDates, timePreferences, Number(tripFee), [departureStation]);
    }
    alert(`${selectedEvent?.name} のシフト希望（${selectedDates.length}日分）を提出しました！\n【交通費申請】\n区間：${departureStation} 〜 ${arrivalStation}\n往復：${tripFee}円`);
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
                      <h3 className="font-bold text-lg text-indigo-800 leading-tight">{ev.name}</h3>
                      {isSubmitted && (
                        <Badge color="green" className="flex items-center gap-1.5 px-2.5 py-1 text-xs shadow-sm flex-shrink-0 ml-2"><CheckCircle size={14}/> 提出済</Badge>
                      )}
                    </div>
                    
                    <p className={`text-sm font-bold text-gray-700 mb-3 p-2 rounded border ${isSubmitted ? 'bg-white/80 border-green-100' : 'bg-gray-100 border-transparent'}`}>
                      日程: {ev.dates[0]} {ev.dates.length > 1 ? `〜 ${ev.dates[ev.dates.length - 1]}` : ''}
                    </p>
                    
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {ev.eventType === 'OFFICE' ? (
                        <Badge color="gray">事務所作業</Badge>
                      ) : (
                        ev.booths.map((b: Booth) => (
                          <Badge key={b.id} color={b.category === '飲食' ? 'red' : b.category === '運営' ? 'blue' : 'yellow'}>{b.name}</Badge>
                        ))
                      )}
                    </div>
                    
                    <Button 
                      variant={isSubmitted ? "outline" : "primary"} 
                      className={`w-full text-base py-3.5 font-bold transition-all ${
                        isSubmitted 
                          ? 'border-2 border-green-500 text-green-700 bg-white hover:bg-green-50 shadow-sm' 
                          : 'shadow-md'
                      }`}
                      onClick={() => setSelectedEventId(ev.id)}
                    >
                      {isSubmitted ? "提出済 (追加・変更する)" : "このシフトを提出"}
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
              <h3 className="font-bold text-lg leading-tight">{selectedEvent?.name}</h3>
              <button onClick={() => setSelectedEventId(null)} className="text-xs font-bold bg-white/20 px-3 py-1.5 rounded border border-white/30 hover:bg-white/30 transition-colors shrink-0 ml-2">一覧に戻る</button>
            </div>
            <p className="text-sm font-medium text-indigo-50 bg-indigo-800/50 p-2 rounded">出勤可能な日を選択し、希望時間と交通費を入力してください。</p>
          </Card>

          <Card className="border-gray-300 shadow-sm">
            <div className="grid grid-cols-4 gap-2 mb-4">
              {allEventDates.map((dStr: string) => {
                const isSelected = selectedDates.includes(dStr);
                const parts = dStr.split('-');
                const d = new Date(parseInt(parts[0]), parseInt(parts[1])-1, parseInt(parts[2]));
                const dayStr = ['日','月','火','水','木','金','土'][d.getDay()];
                
                let dateBadge = null;
                if (selectedEvent?.setupDates?.includes(dStr)) dateBadge = <span className="text-[9px] bg-blue-100 text-blue-800 px-1 rounded block mb-0.5">搬入</span>;
                if (selectedEvent?.teardownDates?.includes(dStr)) dateBadge = <span className="text-[9px] bg-red-100 text-red-800 px-1 rounded block mb-0.5">搬出</span>;

                return (
                  <button
                    key={dStr}
                    type="button"
                    onClick={() => toggleDate(dStr)}
                    className={`flex flex-col items-center py-2 px-1 rounded-xl border-2 transition-all ${
                      isSelected ? 'bg-indigo-600 border-indigo-600 text-white shadow-md scale-105' : 'bg-gray-50 border-gray-300 text-gray-700 hover:border-indigo-400 hover:bg-indigo-50'
                    }`}
                  >
                    {dateBadge}
                    <span className="text-xs font-bold mb-0.5">{dayStr}</span>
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
                  
                  let dateLabel = '本番日';
                  if (selectedEvent?.setupDates?.includes(date)) dateLabel = '搬入日';
                  if (selectedEvent?.teardownDates?.includes(date)) dateLabel = '搬出日';

                  return (
                    <div key={date} className="bg-gray-100 p-4 rounded-xl border border-gray-300 text-sm shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <p className="font-black text-indigo-900 text-base bg-white w-fit px-3 py-1 rounded shadow-sm border border-gray-200">{month}月{day}日</p>
                        <Badge color={dateLabel === '本番日' ? 'blue' : dateLabel === '搬入日' ? 'yellow' : 'red'}>{dateLabel}</Badge>
                      </div>
                      
                      <div className="flex gap-4 mb-4">
                        <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-2 rounded border border-gray-300 shadow-sm flex-1">
                          <input type="radio" name={`type-${date}`} checked={pref?.type === 'base'} onChange={() => handleTimePrefChange(date, 'type', 'base')} className="text-indigo-600 w-5 h-5" />
                          <span className="font-bold text-gray-800">規定シフト</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-2 rounded border border-gray-300 shadow-sm flex-1">
                          <input type="radio" name={`type-${date}`} checked={pref?.type === 'custom'} onChange={() => handleTimePrefChange(date, 'type', 'custom')} className="text-indigo-600 w-5 h-5" />
                          <span className="font-bold text-gray-800">自由入力</span>
                        </label>
                      </div>

                      {pref?.type === 'base' ? (
                        <div className="grid grid-cols-2 gap-3">
                          {(() => {
                            const isOffice = selectedEvent?.eventType === 'OFFICE';
                            const sched = selectedEvent?.schedules?.find(s => s.date === date);
                            
                            let btList = selectedEvent?.baseTimes || [];
                            if (dateLabel === '搬入日') {
                              btList = selectedEvent?.setupBaseTimes || [];
                            } else if (dateLabel === '搬出日') {
                              btList = selectedEvent?.teardownBaseTimes || [];
                            }
                            
                            if (isOffice && sched) {
                              btList = [{ id: `office_${date}`, label: '規定時間', startTime: sched.openTime || '10:00', endTime: sched.closeTime || '18:00' }];
                            }

                            if (btList.length === 0) {
                              return <div className="col-span-2 text-xs text-gray-500 text-center py-2">この日の規定シフトはありません。自由入力を使用してください。</div>;
                            }

                            return btList.map((bt) => {
                              const isSelected = pref.baseId === bt.id || (isOffice && !pref.baseId);
                              return (
                                <button
                                  key={bt.id}
                                  type="button"
                                  onClick={() => handleTimePrefChange(date, 'baseId', bt.id)}
                                  className={`p-3 rounded-xl text-sm text-center border-2 transition-colors ${isSelected ? 'bg-indigo-100 border-indigo-600 text-indigo-900 font-bold shadow-md' : 'bg-white border-gray-300 text-gray-700 hover:border-indigo-400 hover:bg-indigo-50'}`}
                                >
                                  <div className="mb-1 text-xs font-bold opacity-80">{bt.label}</div>
                                  <div className="font-mono font-black text-base">{bt.startTime} - {bt.endTime}</div>
                                </button>
                              );
                            });
                          })()}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 bg-white p-3 rounded-xl border border-gray-300 shadow-inner">
                          <input type="time" className="border border-gray-300 rounded-lg p-3 w-full text-gray-900 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-lg" value={pref?.start || ''} onChange={(e) => handleTimePrefChange(date, 'start', e.target.value)} />
                          <span className="font-bold text-gray-600">〜</span>
                          <input type="time" className="border border-gray-300 rounded-lg p-3 w-full text-gray-900 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-lg" value={pref?.end || ''} onChange={(e) => handleTimePrefChange(date, 'end', e.target.value)} />
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="mt-8 border-t border-gray-300 pt-5">
                  <h4 className="font-bold text-gray-900 flex items-center gap-1 text-lg mb-3"><Train size={20} className="text-indigo-600"/> 交通費の申請</h4>
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-sm space-y-4">
                    <p className="text-xs text-gray-600 font-bold mb-1">※ご自宅の最寄り駅から、会場最寄り駅までの情報を入力してください。</p>
                    <div className="flex flex-col gap-3">
                      {userStations.length > 0 ? (
                        <Select 
                          label="出発駅 (自宅最寄り)"
                          value={departureStation || userStations[0]} 
                          onChange={(e:any) => setDepartureStation(e.target.value)}
                          options={userStations}
                          className="py-2 bg-white text-lg font-bold mb-0"
                        />
                      ) : (
                        <Input 
                          label="出発駅 (自宅最寄り)"
                          placeholder="例: 新宿駅" 
                          value={departureStation} 
                          onChange={(e:any) => setDepartureStation(e.target.value)}
                          className="py-3 bg-white text-lg font-bold mb-0"
                        />
                      )}
                      <Input 
                        label="到着駅 (会場最寄り)"
                        placeholder="例: 原宿駅" 
                        value={arrivalStation} 
                        onChange={(e:any) => setArrivalStation(e.target.value)}
                        className="py-3 bg-white text-lg font-bold mb-0"
                      />
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <label className="block text-sm font-bold text-gray-800 mb-1">往復の交通費 (円)</label>
                      <p className="text-xs font-bold text-red-600 mb-2">※IC料金で最安値を入力してください。</p>
                      <div className="relative">
                         <input 
                           type="number" 
                           placeholder="例: 800" 
                           value={tripFee} 
                           onChange={(e) => setTripFee(e.target.value)}
                           className="w-full border border-gray-300 rounded-lg p-4 pl-10 focus:ring-2 focus:ring-indigo-500 outline-none font-black bg-white text-xl"
                         />
                         <span className="absolute left-4 top-4 font-bold text-gray-500 text-lg">¥</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <Button className="w-full mt-6 py-4 text-lg font-bold shadow-lg" onClick={handleSubmit}>
                  {selectedDates.length}日分のシフトと交通費を提出する
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
