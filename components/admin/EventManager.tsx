import React, { useState, useEffect } from 'react';
import { Card, Button, Input, Select, Badge } from '../ui/common';
import { EventData, Booth, DailySchedule, AdditionalManual } from '../../types';
import { Plus, Trash2, BookOpen, Clock, Store, Upload, Sparkles, X, Calendar, Truck, Image as ImageIcon, FileSpreadsheet, Bot, Globe, ChevronLeft, ChevronRight, Save, CheckCircle, Edit3, AlertCircle } from 'lucide-react';
import { generateAccessInfo, parseScheduleFromExcel, generateManualImprovement } from '../../services/geminiService';
import { OPERATION_TEMPLATE, FOOD_TEMPLATE } from '../../constants';

export default function EventManager({ user, events, setEvents }: any) {
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || '');
  const [isGeneratingAccess, setIsGeneratingAccess] = useState(false);
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const [isGeneratingImprovement, setIsGeneratingImprovement] = useState(false);

  // カレンダー用のState
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [dateMode, setDateMode] = useState<'MAIN'|'SETUP'|'TEARDOWN'>('MAIN');

  // UI用の一時的な日付State（表示用）
  const [tempMainStart, setTempMainStart] = useState('');
  const [tempMainEnd, setTempMainEnd] = useState('');
  const [tempSetupStart, setTempSetupStart] = useState('');
  const [tempSetupEnd, setTempSetupEnd] = useState('');
  const [tempTeardownStart, setTempTeardownStart] = useState('');
  const [tempTeardownEnd, setTempTeardownEnd] = useState('');

  const [showAddManual, setShowAddManual] = useState(false);
  const [newManualTitle, setNewManualTitle] = useState('');
  const [newManualContent, setNewManualContent] = useState('');

  // ベーススケジュール用State
  const [baseSchedule, setBaseSchedule] = useState<Partial<DailySchedule>>({
    gatherTime: '08:30',
    openTime: '10:00',
    lastEntryTime: '19:30',
    lastOrderTime: '19:30',
    closeTime: '20:00'
  });

  const adminType = user.adminType || 'ALL';
  const isOperationMode = adminType === 'OPERATION';

  const selectedEvent = events.find((e: EventData) => e.id === selectedEventId);
  const isOffice = selectedEvent?.eventType === 'OFFICE';

  useEffect(() => {
    if (selectedEvent) {
      if (selectedEvent.dates && selectedEvent.dates.length > 0) {
        setCalendarMonth(new Date(selectedEvent.dates[0]));
        setTempMainStart(selectedEvent.dates[0]);
        setTempMainEnd(selectedEvent.endDate || selectedEvent.dates[selectedEvent.dates.length - 1]);
      } else {
        setCalendarMonth(new Date());
        setTempMainStart('');
        setTempMainEnd('');
      }
      
      if (selectedEvent.setupDates && selectedEvent.setupDates.length > 0) {
        setTempSetupStart(selectedEvent.setupDates[0]);
        setTempSetupEnd(selectedEvent.setupDates[selectedEvent.setupDates.length - 1]);
      } else {
        setTempSetupStart(''); setTempSetupEnd('');
      }

      if (selectedEvent.teardownDates && selectedEvent.teardownDates.length > 0) {
        setTempTeardownStart(selectedEvent.teardownDates[0]);
        setTempTeardownEnd(selectedEvent.teardownDates[selectedEvent.teardownDates.length - 1]);
      } else {
        setTempTeardownStart(''); setTempTeardownEnd('');
      }
    }
  }, [selectedEventId]);

  const generateDateRange = (start: string, end: string): string[] => {
    if (!start || !end) return [];
    const d1 = new Date(start);
    const d2 = new Date(end);
    if (d1 > d2) return [];
    const dates = [];
    let curr = new Date(d1);
    while (curr <= d2) {
      dates.push(`${curr.getFullYear()}-${String(curr.getMonth() + 1).padStart(2, '0')}-${String(curr.getDate()).padStart(2, '0')}`);
      curr.setDate(curr.getDate() + 1);
    }
    return dates;
  };

  const updateEvent = (updatedData: Partial<EventData>) => {
    setEvents(events.map((e: EventData) => e.id === selectedEventId ? { ...e, ...updatedData } : e));
  };

  const handleEventTypeChange = (newType: string) => {
    if (newType === 'OFFICE') {
      updateEvent({ 
        eventType: 'OFFICE',
        name: '事務所作業',
        eventUrl: '',
        setupDates: [],
        teardownDates: [],
        baseTimes: [],
        schedules: [],
        accessInfo: '【ＡＩビル】東京都中央区築地3-7-5　築地ＡＩビル6階',
        nearestStation: '築地駅',
        booths: []
      });
      setDateMode('MAIN');
    } else {
      updateEvent({ 
        eventType: 'EVENT', 
        name: '新規イベント',
        baseTimes: [
          { id: `bt_${Date.now()}_1`, label: '早番', startTime: '09:00', endTime: '15:00' },
          { id: `bt_${Date.now()}_2`, label: '遅番', startTime: '15:00', endTime: '21:00' },
        ],
      });
    }
  };

  const handleAddEvent = () => {
    const newId = `ev${Date.now()}`;
    const newEvent: EventData = {
      id: newId,
      eventType: 'EVENT',
      name: '新規イベント',
      dates: [],
      setupDates: [],
      teardownDates: [],
      baseTimes: [
        { id: `bt_${Date.now()}_1`, label: '早番', startTime: '09:00', endTime: '15:00' },
        { id: `bt_${Date.now()}_2`, label: '遅番', startTime: '15:00', endTime: '21:00' },
      ],
      setupBaseTimes: [
        { id: `sbt_${Date.now()}_1`, label: '搬入', startTime: '10:00', endTime: '18:00' }
      ],
      teardownBaseTimes: [
        { id: `tbt_${Date.now()}_1`, label: '搬出', startTime: '08:00', endTime: '12:00' }
      ],
      booths: [],
      accessInfo: '',
      nearestStation: '',
      schedules: [],
      additionalManuals: [],
      chatLogs: []
    };
    setEvents([...events, newEvent]);
    setSelectedEventId(newId);
  };

  const handleDeleteEvent = () => {
    if (window.confirm(`${selectedEvent?.name} を削除しますか？\nこの操作は取り消せません。`)) {
      const newEvents = events.filter((e: EventData) => e.id !== selectedEventId);
      setEvents(newEvents);
      setSelectedEventId(newEvents.length > 0 ? newEvents[0].id : '');
    }
  };

  const handleSaveEvent = () => {
    alert(`イベント「${selectedEvent?.name}」の登録・更新が完了しました。`);
  };

  const handleNameChange = (e: any) => {
    const newName = e.target.value;
    const updates: Partial<EventData> = { name: newName };
    if (newName.includes('オクトーバーフェスト')) updates.eventUrl = 'https://www.oktober-fest.jp/';
    else if (newName.includes('屋台湾フェス')) updates.eventUrl = 'https://yataiwan-fes.jp/';
    else if (newName.includes('東京クリスマスマーケット')) updates.eventUrl = 'https://tokyochristmas.net/';
    updateEvent(updates);
  };

  const toggleDate = (dateStr: string) => {
    if (!selectedEvent) return;
    let newDates = [...selectedEvent.dates];
    let newSchedules = [...(selectedEvent.schedules || [])];

    if (newDates.includes(dateStr)) {
      newDates = newDates.filter(d => d !== dateStr);
      newSchedules = newSchedules.filter(s => s.date !== dateStr);
    } else {
      newDates.push(dateStr);
      newDates.sort();
      if (!newSchedules.find(s => s.date === dateStr)) {
        newSchedules.push({
          date: dateStr,
          gatherTime: '',
          openTime: '10:00',
          closeTime: '18:00',
          stageEvents: []
        });
      }
    }
    const updates: Partial<EventData> = { dates: newDates, schedules: newSchedules };
    updates.endDate = newDates.length > 0 ? newDates[newDates.length - 1] : '';
    updateEvent(updates);
  };

  const handleMainDatesChange = (start: string, end: string) => {
    setTempMainStart(start);
    setTempMainEnd(end);
    if (start && end) {
      const generatedDates = generateDateRange(start, end);
      const updates: Partial<EventData> = { dates: generatedDates, endDate: end };
      
      const d = new Date(end);
      const nextMonthLastDay = new Date(d.getFullYear(), d.getMonth() + 2, 0);
      while (nextMonthLastDay.getDay() === 0 || nextMonthLastDay.getDay() === 6) {
        nextMonthLastDay.setDate(nextMonthLastDay.getDate() - 1);
      }
      updates.payday = `${nextMonthLastDay.getFullYear()}年${nextMonthLastDay.getMonth() + 1}月${nextMonthLastDay.getDate()}日`;

      // 搬入出日の自動設定
      const startDateObj = new Date(start);
      const endDateObj = new Date(end);

      // 搬入日: 開始の2日前 〜 1日前
      const setupStartObj = new Date(startDateObj);
      setupStartObj.setDate(setupStartObj.getDate() - 2);
      const setupEndObj = new Date(startDateObj);
      setupEndObj.setDate(setupEndObj.getDate() - 1);
      
      // 搬出日: 終了の1日後 〜 3日後
      const teardownStartObj = new Date(endDateObj);
      teardownStartObj.setDate(teardownStartObj.getDate() + 1);
      const teardownEndObj = new Date(endDateObj);
      teardownEndObj.setDate(teardownEndObj.getDate() + 3);

      const setupStartStr = setupStartObj.toISOString().split('T')[0];
      const setupEndStr = setupEndObj.toISOString().split('T')[0];
      const teardownStartStr = teardownStartObj.toISOString().split('T')[0];
      const teardownEndStr = teardownEndObj.toISOString().split('T')[0];

      setTempSetupStart(setupStartStr);
      setTempSetupEnd(setupEndStr);
      setTempTeardownStart(teardownStartStr);
      setTempTeardownEnd(teardownEndStr);

      updates.setupDates = generateDateRange(setupStartStr, setupEndStr);
      updates.teardownDates = generateDateRange(teardownStartStr, teardownEndStr);

      updateEvent(updates);
    }
  };

  const handleSetupDatesChange = (start: string, end: string) => {
    setTempSetupStart(start); setTempSetupEnd(end);
    if (start && end) updateEvent({ setupDates: generateDateRange(start, end) });
  };

  const handleTeardownDatesChange = (start: string, end: string) => {
    setTempTeardownStart(start); setTempTeardownEnd(end);
    if (start && end) updateEvent({ teardownDates: generateDateRange(start, end) });
  };

  const prevMonth = () => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
  const nextMonth = () => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i));

  const handleGenerateAccess = async () => {
    if (!selectedEvent?.name) return;
    setIsGeneratingAccess(true);
    const info = await generateAccessInfo(selectedEvent.name);
    updateEvent({ accessInfo: info });
    setIsGeneratingAccess(false);
  };

  const handleMapImageUpload = (e: any) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type === 'application/pdf') {
        alert('ブラウザの制約上、図面へのピン配置機能を利用するため、PDFではなくJPEGやPNGなどの【画像ファイル】に変換してアップロードしてください。');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        updateEvent({ mapImageUrl: event.target?.result as string });
        alert(`画像ファイル「${file.name}」を図面として取り込みました。`);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleManualPdfUpload = (e: any) => {
    const file = e.target.files[0];
    if (file) {
      updateEvent({ manualPdfName: file.name });
      alert(`業務マニュアルPDF「${file.name}」を取り込みました。`);
    }
  };

  const handleScheduleTimeChange = (date: string, field: keyof DailySchedule, value: string) => {
    if (!selectedEvent) return;
    const newSchedules = [...(selectedEvent.schedules || [])];
    const idx = newSchedules.findIndex(s => s.date === date);
    if (idx >= 0) {
      newSchedules[idx] = { ...newSchedules[idx], [field]: value };
    } else {
      newSchedules.push({
        date,
        gatherTime: field === 'gatherTime' ? value : '',
        openTime: field === 'openTime' ? value : '10:00',
        lastEntryTime: field === 'lastEntryTime' ? value : '',
        lastOrderTime: field === 'lastOrderTime' ? value : '',
        closeTime: field === 'closeTime' ? value : '18:00',
        stageEvents: []
      });
    }
    updateEvent({ schedules: newSchedules });
  };

  const applyBaseScheduleToAll = () => {
    if (!selectedEvent || selectedEvent.dates.length === 0) {
      alert('本番日程が設定されていません。');
      return;
    }
    const newSchedules = selectedEvent.dates.map(d => ({
      ...baseSchedule,
      date: d,
      stageEvents: selectedEvent.schedules?.find(s => s.date === d)?.stageEvents || []
    } as DailySchedule));
    
    updateEvent({ schedules: newSchedules });
    alert('すべての本番日にベース時間を一括反映しました。\n初日など営業時間が異なる日程は、下部のリストから個別に修正してください。');
  };

  const handleStageExcelUploadAll = (e: any) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setIsParsingExcel(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      const parsedData = await parseScheduleFromExcel("dummyBase64", text);
      
      if (parsedData && Object.keys(parsedData).length > 0 && selectedEvent) {
        // 現在設定されているイベントの日程と、CSVの日付をマッチングさせる
        const newSchedules = selectedEvent.dates.map(d => {
          const current = selectedEvent.schedules?.find(s => s.date === d) || { date: d, gatherTime: '', openTime: '', lastEntryTime: '', lastOrderTime: '', closeTime: '', stageEvents: [] };
          
          // d(YYYY-MM-DD) から「X月Y日」の形式を作ってマッチング
          const dateObj = new Date(d);
          const monthDayStr = `${dateObj.getMonth() + 1}月${dateObj.getDate()}日`;
          
          // CSVのキー(例: "2月10日(火)") に monthDayStr が含まれるものを探す
          const matchingKey = Object.keys(parsedData).find(key => key.includes(monthDayStr));
          
          if (matchingKey) {
            return { ...current, stageEvents: parsedData[matchingKey] } as DailySchedule;
          }
          // 見つからなければモックデータを適当に入れるか空にする
          return { ...current, stageEvents: parsedData[Object.keys(parsedData)[0]] || [] } as DailySchedule;
        });
        
        updateEvent({ schedules: newSchedules });
        alert(`ファイル「${file.name}」を取り込みました。\nCSVから日程を解析し、全日程のステージスケジュールを自動反映しました。`);
      } else {
        alert('CSVの解析に失敗したか、有効なスケジュールデータが見つかりませんでした。デモ用のデータを反映します。');
        const dummyData = await parseScheduleFromExcel("dummyBase64");
        const newSchedules = selectedEvent?.dates.map((d, index) => {
          const current = selectedEvent.schedules?.find(s => s.date === d) || { date: d, gatherTime: '', openTime: '', lastEntryTime: '', lastOrderTime: '', closeTime: '' };
          const eventsForDay = dummyData.map((se: any) => ({ ...se, title: `${se.title} (Day${index+1})` }));
          return { ...current, stageEvents: eventsForDay } as DailySchedule;
        }) || [];
        updateEvent({ schedules: newSchedules });
      }
      setIsParsingExcel(false);
      e.target.value = '';
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleAddManualSubmit = () => {
    if(!newManualTitle || !newManualContent || !selectedEvent) return;
    const newManual: AdditionalManual = {
      id: `am_${Date.now()}`,
      title: newManualTitle,
      content: newManualContent,
      date: new Date().toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    };
    updateEvent({ additionalManuals: [...(selectedEvent.additionalManuals||[]), newManual] });
    setNewManualTitle('');
    setNewManualContent('');
    setShowAddManual(false);
    alert('追加マニュアルの登録が完了しました。');
  };

  const handleGenerateImprovement = async () => {
    if (!selectedEvent || !selectedEvent.chatLogs || selectedEvent.chatLogs.length === 0) {
      alert('スタッフからの質問ログがないため、改善提案は生成できません。アプリでAIアシスタントへの質問が行われると蓄積されます。');
      return;
    }
    setIsGeneratingImprovement(true);
    const improvementText = await generateManualImprovement(
      selectedEvent.manualText || '', 
      selectedEvent.additionalManuals || [], 
      selectedEvent.chatLogs
    );
    
    setNewManualTitle('【AI分析】よくある質問への対応・追加ご案内');
    setNewManualContent(improvementText);
    setShowAddManual(true);
    setIsGeneratingImprovement(false);
  };

  const handleLoadTemplate = (type: 'OPERATION' | 'FOOD') => {
    if (!selectedEvent) return;
    const template = type === 'OPERATION' ? OPERATION_TEMPLATE : FOOD_TEMPLATE;
    const newBooths = template.map(t => ({
      id: `b_${Date.now()}_${Math.random()}`,
      category: t.category,
      name: t.name,
      experienceRequired: t.experienceRequired
    } as Booth));
    updateEvent({ booths: [...selectedEvent.booths, ...newBooths] });
  };

  const handleUpdateBooth = (boothId: string, field: keyof Booth, value: any) => {
    if (!selectedEvent) return;
    const newBooths = selectedEvent.booths.map(b => b.id === boothId ? { ...b, [field]: value } : b);
    updateEvent({ booths: newBooths });
  };

  const handleDeleteBooth = (boothId: string) => {
    if (!selectedEvent) return;
    updateEvent({ booths: selectedEvent.booths.filter(b => b.id !== boothId) });
  };

  const handleAddBooth = () => {
    if (!selectedEvent) return;
    const newBooth: Booth = {
      id: `b_${Date.now()}_${Math.random()}`,
      category: isOperationMode ? '運営' : '飲食',
      name: '新規ブース',
      experienceRequired: false
    };
    updateEvent({ booths: [...selectedEvent.booths, newBooth] });
  };

  const handlePaydayClick = () => {
    if (!selectedEvent || selectedEvent.payday) return;
    let targetDateStr = selectedEvent.endDate;
    if (!targetDateStr && selectedEvent.dates.length > 0) {
       targetDateStr = selectedEvent.dates[selectedEvent.dates.length - 1];
    }
    if (!targetDateStr) {
       targetDateStr = new Date().toISOString().split('T')[0];
    }
    
    const d = new Date(targetDateStr);
    const nextMonthLastDay = new Date(d.getFullYear(), d.getMonth() + 2, 0);
    while (nextMonthLastDay.getDay() === 0 || nextMonthLastDay.getDay() === 6) {
      nextMonthLastDay.setDate(nextMonthLastDay.getDate() - 1);
    }
    const newPayday = `${nextMonthLastDay.getFullYear()}年${nextMonthLastDay.getMonth() + 1}月${nextMonthLastDay.getDate()}日`;
    updateEvent({ payday: newPayday });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">募集・イベント設定</h2>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={handleAddEvent} className="flex items-center gap-2 font-bold bg-white text-indigo-700 border border-indigo-300 hover:bg-indigo-50"><Plus size={18}/> 新規作成</Button>
          {selectedEvent && (
            <>
              <Button onClick={handleDeleteEvent} variant="danger" className="flex items-center gap-1 font-bold"><Trash2 size={16}/> 削除</Button>
              <Button onClick={handleSaveEvent} className="flex items-center gap-2 font-bold shadow-md"><Save size={18}/> 変更を確定・保存</Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="md:col-span-1 h-fit">
          <h3 className="font-bold text-gray-800 mb-4 border-b border-gray-200 pb-2">募集一覧</h3>
          <ul className="space-y-2">
            {events.map((ev: EventData) => (
              <li key={ev.id}>
                <button
                  onClick={() => setSelectedEventId(ev.id)}
                  className={`w-full text-left px-3 py-2.5 rounded text-sm transition-colors flex items-center justify-between border ${selectedEventId === ev.id ? 'bg-indigo-600 text-white font-bold border-indigo-700 shadow-sm' : 'hover:bg-gray-100 text-gray-800 bg-white border-gray-200 font-medium'}`}
                >
                  <span className="truncate">{ev.name}</span>
                  {ev.eventType === 'OFFICE' && <Badge color={selectedEventId === ev.id ? 'gray' : 'blue'} className="text-[10px] py-0 px-1 ml-1">事務所</Badge>}
                </button>
              </li>
            ))}
          </ul>
        </Card>

        {selectedEvent && (
          <div className="md:col-span-3 space-y-6">
            <Card>
              <div className="flex justify-between items-center mb-5 border-b border-gray-200 pb-3">
                <h3 className="font-bold text-gray-900 text-lg">基本情報 (全体共通)</h3>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-800">種別:</span>
                  <Select 
                    value={selectedEvent.eventType || 'EVENT'} 
                    onChange={(e:any) => handleEventTypeChange(e.target.value)}
                    options={[{value: 'EVENT', label: 'イベント'}, {value: 'OFFICE', label: '事務所勤務'}]}
                    className="mb-0 w-36"
                  />
                </div>
              </div>
              
              {isOffice ? (
                <div className="mb-4">
                  <label className="block text-sm font-bold text-gray-800 mb-1">タイトル・種別名</label>
                  <input type="text" className="w-full border border-gray-300 bg-gray-100 text-gray-600 rounded p-2 outline-none font-bold" value="事務所作業" readOnly />
                </div>
              ) : (
                <>
                  <Input label="タイトル・イベント名" value={selectedEvent.name} onChange={handleNameChange} />
                  <Input label="イベント公式HP (URL)" placeholder="https://..." value={selectedEvent.eventUrl || ''} onChange={(e:any) => updateEvent({ eventUrl: e.target.value })} />
                </>
              )}

              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm mb-5">
                <label className="block text-sm font-bold text-gray-900 mb-4 flex items-center gap-1.5"><Calendar size={18} className="text-indigo-600"/> {isOffice ? '勤務希望日程と時間の設定' : '開催・搬入搬出日程の設定'}</label>
                
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* 左側: カレンダー */}
                  <div className="w-full lg:w-1/2">
                    <div className="flex justify-between items-center mb-3">
                      {isOffice ? (
                        <div className="flex gap-1 bg-gray-200 p-1 rounded-lg">
                          <button type="button" className="px-3 py-1.5 rounded text-xs font-bold bg-white shadow text-indigo-700">勤務希望日 (事務所)</button>
                        </div>
                      ) : (
                        <div className="flex gap-1 bg-gray-200 p-1 rounded-lg">
                          <button type="button" onClick={() => setDateMode('MAIN')} className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${dateMode==='MAIN' ? 'bg-white shadow text-indigo-700' : 'text-gray-600 hover:text-gray-900'}`}>本番日</button>
                          <button type="button" onClick={() => setDateMode('SETUP')} className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${dateMode==='SETUP' ? 'bg-white shadow text-blue-700' : 'text-gray-600 hover:text-gray-900'}`}>搬入日</button>
                          <button type="button" onClick={() => setDateMode('TEARDOWN')} className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${dateMode==='TEARDOWN' ? 'bg-white shadow text-red-700' : 'text-gray-600 hover:text-gray-900'}`}>搬出日</button>
                        </div>
                      )}
                      <div className="text-[10px] font-bold text-gray-500">{isOffice ? '※日付をクリックして選択します' : '※右側の入力で自動反映されます'}</div>
                    </div>
                    
                    <div className="bg-white border rounded-lg shadow-sm p-3">
                      <div className="flex justify-between items-center mb-2">
                        <button type="button" onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded text-gray-600"><ChevronLeft size={20}/></button>
                        <div className="font-bold text-gray-800">{calendarMonth.getFullYear()}年 {calendarMonth.getMonth() + 1}月</div>
                        <button type="button" onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded text-gray-600"><ChevronRight size={20}/></button>
                      </div>
                      <div className="grid grid-cols-7 text-center text-[10px] font-bold text-gray-500 mb-1">
                        <div className="text-red-500">日</div><div>月</div><div>火</div><div>水</div><div>木</div><div>金</div><div className="text-blue-500">土</div>
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {days.map((d, i) => {
                          if (!d) return <div key={`empty-${i}`} className="h-10"></div>;
                          
                          const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                          const isMain = selectedEvent.dates.includes(dateStr);
                          const isSetup = (selectedEvent.setupDates||[]).includes(dateStr);
                          const isTeardown = (selectedEvent.teardownDates||[]).includes(dateStr);
                          
                          let activeClass = 'bg-white border-transparent hover:border-indigo-300';
                          if (dateMode === 'MAIN' && isMain) activeClass = 'bg-indigo-100 border-indigo-300';
                          else if (dateMode === 'SETUP' && isSetup) activeClass = 'bg-blue-100 border-blue-300';
                          else if (dateMode === 'TEARDOWN' && isTeardown) activeClass = 'bg-red-100 border-red-300';
                          
                          return (
                            <div
                              key={dateStr}
                              onClick={() => {
                                if (isOffice && dateMode === 'MAIN') toggleDate(dateStr);
                              }}
                              className={`h-10 rounded border flex flex-col items-center justify-start py-0.5 relative overflow-hidden transition-colors ${activeClass} ${isOffice && dateMode === 'MAIN' ? 'cursor-pointer hover:bg-indigo-50' : ''}`}
                            >
                              <span className={`text-xs font-bold ${d.getDay()===0 ? 'text-red-500' : d.getDay()===6 ? 'text-blue-500' : 'text-gray-700'}`}>
                                {d.getDate()}
                              </span>
                              <div className="flex gap-1 mt-auto mb-0.5">
                                {isMain && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 shadow-sm"></div>}
                                {isSetup && !isOffice && <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-sm"></div>}
                                {isTeardown && !isOffice && <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-sm"></div>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* 右側: 期間の入力 */}
                  <div className="w-full lg:w-1/2 space-y-4">
                    {isOffice ? (
                      <div className="bg-indigo-50/50 p-3 rounded border border-indigo-200 shadow-sm h-full flex flex-col">
                        <p className="text-xs font-bold text-indigo-900 mb-2 flex justify-between">
                          <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-600"></div> 選択された日程 ({selectedEvent.dates.length}日)</span>
                        </p>
                        <p className="text-xs text-gray-600 mb-3">左のカレンダーの日付をクリックして追加後、日ごとに時間を設定できます。</p>
                        <div className="flex flex-col gap-2 overflow-y-auto max-h-[300px] pr-1">
                          {selectedEvent.dates.map(d => {
                            const sched = selectedEvent.schedules?.find(s => s.date === d) || { openTime: '10:00', closeTime: '18:00' } as any;
                            return (
                              <div key={d} className="bg-white border border-indigo-200 p-2 rounded shadow-sm flex items-center justify-between gap-2">
                                <span className="font-bold text-sm text-indigo-900 shrink-0">{d}</span>
                                <div className="flex items-center gap-1">
                                  <Input 
                                    type="time" 
                                    value={sched.openTime} 
                                    onChange={(e:any) => handleScheduleTimeChange(d, 'openTime', e.target.value)} 
                                    className="mb-0 w-24 text-xs" 
                                  />
                                  <span className="text-gray-500 font-bold">〜</span>
                                  <Input 
                                    type="time" 
                                    value={sched.closeTime} 
                                    onChange={(e:any) => handleScheduleTimeChange(d, 'closeTime', e.target.value)} 
                                    className="mb-0 w-24 text-xs" 
                                  />
                                </div>
                                <button className="text-gray-400 hover:text-red-500 p-1" onClick={() => toggleDate(d)}><X size={16}/></button>
                              </div>
                            );
                          })}
                          {selectedEvent.dates.length === 0 && <div className="text-xs text-gray-400 p-4 text-center border-2 border-dashed border-gray-300 rounded">未選択</div>}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="bg-indigo-50/50 p-3 rounded border border-indigo-200 shadow-sm">
                          <p className="text-xs font-bold text-indigo-900 mb-2 flex justify-between">
                            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-600"></div> 本番日 ({selectedEvent.dates.length}日)</span>
                            <span className="text-[10px] text-gray-500 font-normal">シフト提出の対象</span>
                          </p>
                          <div className="flex items-center gap-2">
                            <Input type="date" className="mb-0 border border-indigo-300 text-gray-900 bg-white text-sm focus:ring-indigo-500" value={tempMainStart} onChange={(e:any) => handleMainDatesChange(e.target.value, tempMainEnd)}/>
                            <span className="font-bold text-gray-600">〜</span>
                            <Input type="date" className="mb-0 border border-indigo-300 text-gray-900 bg-white text-sm focus:ring-indigo-500" value={tempMainEnd} onChange={(e:any) => handleMainDatesChange(tempMainStart, e.target.value)}/>
                          </div>
                        </div>

                        <div className="bg-blue-50/50 p-3 rounded border border-blue-200 shadow-sm">
                          <p className="text-xs font-bold text-blue-900 mb-2 flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> 搬入日</p>
                          <div className="flex items-center gap-2">
                            <Input type="date" className="mb-0 border border-blue-300 text-gray-900 bg-white text-sm focus:ring-blue-500" value={tempSetupStart} onChange={(e:any) => handleSetupDatesChange(e.target.value, tempSetupEnd)}/>
                            <span className="font-bold text-gray-600">〜</span>
                            <Input type="date" className="mb-0 border border-blue-300 text-gray-900 bg-white text-sm focus:ring-blue-500" value={tempSetupEnd} onChange={(e:any) => handleSetupDatesChange(tempSetupStart, e.target.value)}/>
                          </div>
                        </div>

                        <div className="bg-red-50/50 p-3 rounded border border-red-200 shadow-sm">
                          <p className="text-xs font-bold text-red-900 mb-2 flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> 搬出日</p>
                          <div className="flex items-center gap-2">
                            <Input type="date" className="mb-0 border border-red-300 text-gray-900 bg-white text-sm focus:ring-red-500" value={tempTeardownStart} onChange={(e:any) => handleTeardownDatesChange(e.target.value, tempTeardownEnd)}/>
                            <span className="font-bold text-gray-600">〜</span>
                            <Input type="date" className="mb-0 border border-red-300 text-gray-900 bg-white text-sm focus:ring-red-500" value={tempTeardownEnd} onChange={(e:any) => handleTeardownDatesChange(tempTeardownStart, e.target.value)}/>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div className="border border-gray-300 rounded-lg p-4 bg-gray-50 shadow-sm flex flex-col gap-3">
                  <div>
                    <label className="block text-sm font-bold text-gray-900 mb-2 flex justify-between items-center">
                      <span>会場・アクセス情報 / 勤務先</span>
                      {!isOffice && (
                        <Button variant="outline" size="sm" className="flex items-center gap-1 py-1 px-2.5 text-xs font-bold bg-white" onClick={handleGenerateAccess} disabled={isGeneratingAccess}>
                          <Sparkles size={14} /> {isGeneratingAccess ? 'AI生成中...' : 'AIで自動設定'}
                        </Button>
                      )}
                    </label>
                    {isOffice ? (
                      <Select 
                        value={selectedEvent.accessInfo || '【ＡＩビル】東京都中央区築地3-7-5　築地ＡＩビル6階'}
                        onChange={(e:any) => updateEvent({ accessInfo: e.target.value })}
                        options={[
                          { value: '【ＡＩビル】東京都中央区築地3-7-5　築地ＡＩビル6階', label: '【ＡＩビル】東京都中央区築地3-7-5　築地ＡＩビル6階' },
                          { value: '【銀鱗ビル】東京都中央区築地3-4-7　銀鱗ビル3階', label: '【銀鱗ビル】東京都中央区築地3-4-7　銀鱗ビル3階' }
                        ]}
                        className="mb-0"
                      />
                    ) : (
                      <textarea className="w-full border border-gray-300 text-gray-900 bg-white rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[70px] font-medium" placeholder="例: △△公園 南口から徒歩5分" value={selectedEvent.accessInfo || ''} onChange={(e:any) => updateEvent({ accessInfo: e.target.value })} />
                    )}
                  </div>
                  <Input 
                    label="会場最寄り駅" 
                    placeholder="例: 原宿駅" 
                    value={selectedEvent.nearestStation || ''} 
                    onChange={(e:any) => updateEvent({ nearestStation: e.target.value })} 
                    className="mb-0"
                  />
                </div>
                <div className="border border-indigo-200 rounded-lg p-4 bg-indigo-50 shadow-sm">
                  <label className="block text-sm font-bold text-indigo-900 mb-1 flex items-center gap-1.5"><Calendar size={18} className="text-indigo-600"/> 給与振込日</label>
                  <p className="text-[10px] font-bold text-indigo-700 mb-2 bg-white px-2 py-1 rounded border border-indigo-100 inline-block">入力欄をクリックすると、自動で「翌月末・最終平日」が入力されます。</p>
                  <input 
                    type="text" 
                    placeholder="例: 2023年11月15日"
                    className="w-full border border-indigo-300 text-gray-900 bg-white rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none font-bold shadow-inner cursor-pointer" 
                    value={selectedEvent.payday || ''} 
                    onChange={(e:any) => updateEvent({ payday: e.target.value })} 
                    onClick={handlePaydayClick}
                    readOnly={!selectedEvent.payday}
                  />
                </div>
              </div>

              {!isOffice && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-bold text-gray-900 flex items-center gap-1.5"><ImageIcon size={18} className="text-indigo-600"/> マップ・図面のアップロード</label>
                      {selectedEvent.mapImageUrl && <Badge color="green" className="flex items-center gap-1"><CheckCircle size={12}/> 登録済</Badge>}
                    </div>
                    <div className="bg-yellow-50 border border-yellow-200 p-2 rounded mb-2 text-xs font-bold text-yellow-800 flex items-start gap-1">
                      <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                      PDFはブラウザ上でそのまま図面として展開できないため、JPEGやPNGなどの画像ファイルに変換してアップロードしてください。
                    </div>
                    <label className={`border-2 border-dashed ${selectedEvent.mapImageUrl ? 'border-green-400 bg-green-50' : 'border-gray-400 hover:border-indigo-400 bg-white hover:bg-gray-50'} transition-colors p-5 flex flex-col items-center justify-center rounded-lg cursor-pointer min-h-[120px]`}>
                      <Upload size={28} className={selectedEvent.mapImageUrl ? 'text-green-500 mb-2' : 'text-gray-400 mb-2'} />
                      <span className={`text-sm font-bold ${selectedEvent.mapImageUrl ? 'text-green-700' : 'text-indigo-700'}`}>画像(JPEG/PNG)を選択</span>
                      <input type="file" accept="image/*,application/pdf" className="hidden" onChange={handleMapImageUpload} />
                    </label>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-bold text-gray-900 flex items-center gap-1.5"><BookOpen size={18} className="text-indigo-600"/> マニュアルPDF添付</label>
                      {selectedEvent.manualPdfName && <Badge color="green" className="flex items-center gap-1"><CheckCircle size={12}/> 登録済</Badge>}
                    </div>
                    <label className={`border-2 border-dashed ${selectedEvent.manualPdfName ? 'border-green-400 bg-green-50' : 'border-gray-400 hover:border-indigo-400 bg-white hover:bg-gray-50'} transition-colors p-5 flex flex-col items-center justify-center rounded-lg cursor-pointer min-h-[120px] mt-[52px]`}>
                      <Upload size={28} className={selectedEvent.manualPdfName ? 'text-green-500 mb-2' : 'text-gray-400 mb-2'} />
                      <span className={`text-sm font-bold ${selectedEvent.manualPdfName ? 'text-green-700' : 'text-indigo-700'}`}>PDFを選択</span>
                      <input type="file" accept=".pdf" className="hidden" onChange={handleManualPdfUpload} />
                    </label>
                  </div>
                </div>
              )}
            </Card>

            {!isOffice && (
              <Card>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-5 border-b border-gray-200 pb-3 gap-3">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2 text-lg">
                    <Clock size={20} className="text-indigo-600"/> 日別全体スケジュール・ステージ設定
                  </h3>
                  <label className="bg-white border border-gray-300 text-gray-700 px-3 py-2 rounded text-sm font-bold cursor-pointer hover:bg-gray-100 flex items-center gap-2 shadow-sm transition-colors w-full md:w-auto justify-center">
                    {isParsingExcel ? <Sparkles size={16} className="animate-spin text-indigo-600" /> : <FileSpreadsheet size={16} className="text-indigo-600" />}
                    {isParsingExcel ? '一括読込中...' : '全日程のステージをCSVから一括読込'}
                    <input type="file" accept=".csv" className="hidden" onChange={handleStageExcelUploadAll} disabled={isParsingExcel} />
                  </label>
                </div>
                
                <p className="text-sm font-medium text-gray-700 mb-5">
                  各本番日の時間割とステージ予定を設定します。「ベース時間の一括設定」を利用すると便利です。<br/>
                  ※ステージスケジュールは時間軸が上部にあるCSV形式のファイルを取り込めます。
                </p>

                {selectedEvent.dates.length > 0 && (
                  <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-200 mb-6 shadow-sm">
                    <div className="flex justify-between items-center mb-4 border-b border-indigo-200 pb-2">
                      <span className="font-bold text-indigo-900 flex items-center gap-2"><Clock size={18}/> ベース時間の一括設定</span>
                      <Button size="sm" onClick={applyBaseScheduleToAll} className="font-bold py-1.5 px-4 shadow-sm bg-indigo-600 hover:bg-indigo-700">
                        全日程に適用する
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <Input label="集合時間" type="time" className="mb-0 border-indigo-200 bg-white" value={baseSchedule.gatherTime} onChange={(e:any) => setBaseSchedule({...baseSchedule, gatherTime: e.target.value})} />
                      <Input label="OPEN時間" type="time" className="mb-0 border-indigo-200 bg-white" value={baseSchedule.openTime} onChange={(e:any) => setBaseSchedule({...baseSchedule, openTime: e.target.value})} />
                      <Input label="最終入場受付" type="time" className="mb-0 border-indigo-200 bg-white" value={baseSchedule.lastEntryTime} onChange={(e:any) => setBaseSchedule({...baseSchedule, lastEntryTime: e.target.value})} />
                      <Input label="飲食LO" type="time" className="mb-0 border-indigo-200 bg-white" value={baseSchedule.lastOrderTime} onChange={(e:any) => setBaseSchedule({...baseSchedule, lastOrderTime: e.target.value})} />
                      <Input label="CLOSE時間" type="time" className="mb-0 border-indigo-200 bg-white" value={baseSchedule.closeTime} onChange={(e:any) => setBaseSchedule({...baseSchedule, closeTime: e.target.value})} />
                    </div>
                    <p className="text-xs text-indigo-700 mt-3 font-medium bg-white p-2 rounded border border-indigo-100">
                      ※ここで時間を設定して「適用」を押すと、下部の全日程に反映されます。<br/>
                      初日の営業開始時間などが異なる場合は、適用後に下部のリストで個別に修正してください。
                    </p>
                  </div>
                )}
                
                <div className="space-y-6">
                  {selectedEvent.dates.length === 0 && (
                    <div className="text-center font-bold text-gray-500 py-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">本番日程を設定してください</div>
                  )}
                  
                  {selectedEvent.dates.map((dateStr) => {
                    const schedule = selectedEvent.schedules?.find(s => s.date === dateStr) || {
                      date: dateStr, gatherTime: '', openTime: '', lastEntryTime: '', lastOrderTime: '', closeTime: '', stageEvents: []
                    } as DailySchedule;

                    return (
                      <div key={dateStr} className="bg-white border-2 border-gray-200 rounded-xl p-4 shadow-sm overflow-hidden relative">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-gray-400"></div>
                        <div className="font-black text-gray-800 border-b border-gray-200 pb-2 mb-4 text-lg pl-3 flex items-center justify-between">
                          {dateStr}
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6 pl-3">
                          <Input label="集合時間" type="time" className="mb-0 border-gray-300" value={schedule.gatherTime} onChange={(e:any) => handleScheduleTimeChange(dateStr, 'gatherTime', e.target.value)} />
                          <Input label="OPEN時間" type="time" className="mb-0 border-gray-300" value={schedule.openTime} onChange={(e:any) => handleScheduleTimeChange(dateStr, 'openTime', e.target.value)} />
                          <Input label="最終入場受付" type="time" className="mb-0 border-gray-300" value={schedule.lastEntryTime} onChange={(e:any) => handleScheduleTimeChange(dateStr, 'lastEntryTime', e.target.value)} />
                          <Input label="飲食LO" type="time" className="mb-0 border-gray-300" value={schedule.lastOrderTime} onChange={(e:any) => handleScheduleTimeChange(dateStr, 'lastOrderTime', e.target.value)} />
                          <Input label="CLOSE時間" type="time" className="mb-0 border-gray-300" value={schedule.closeTime} onChange={(e:any) => handleScheduleTimeChange(dateStr, 'closeTime', e.target.value)} />
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 ml-3">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-sm font-bold text-gray-800">ステージスケジュール</span>
                          </div>
                          
                          {schedule.stageEvents && schedule.stageEvents.length > 0 ? (
                            <ul className="text-sm space-y-2">
                              {schedule.stageEvents.map((se, i) => (
                                <li key={i} className="flex gap-3 items-center bg-white p-2 rounded border border-gray-200 shadow-sm">
                                  <span className="text-indigo-700 font-mono font-bold bg-indigo-50 px-2.5 py-1 rounded border border-indigo-100">{se.time}</span> 
                                  <span className="font-bold text-gray-800">{se.title}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <div className="text-center text-xs font-bold text-gray-400 py-3">ステージ予定はありません (上部からCSV一括読込が可能です)</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            {!isOffice && (
              <Card>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-5 border-b border-gray-200 pb-3 gap-3">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2 text-lg"><BookOpen size={20} className="text-indigo-600"/> 追加マニュアル・注意事項</h3>
                  <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                    <Button variant="outline" size="sm" className="py-1.5 px-3 text-xs font-bold flex items-center gap-1.5 border-2 border-indigo-600 text-indigo-700 hover:bg-indigo-50 shrink-0 bg-white" onClick={handleGenerateImprovement} disabled={isGeneratingImprovement}>
                      {isGeneratingImprovement ? <Sparkles size={16} className="animate-spin" /> : <Bot size={16} />} 
                      {isGeneratingImprovement ? '分析中...' : `質問ログからAI改善提案 (${selectedEvent.chatLogs?.length || 0}件)`}
                    </Button>
                    <Button size="sm" onClick={() => setShowAddManual(!showAddManual)} className="py-1.5 px-4 text-xs font-bold shrink-0">＋ 手動追加</Button>
                  </div>
                </div>
                
                {showAddManual && (
                  <div className="bg-gray-50 p-5 rounded-lg border-2 mb-5 shadow-sm border-indigo-200">
                    <Input label="タイトル" placeholder="例: 雨天時の対応について" value={newManualTitle} onChange={(e:any) => setNewManualTitle(e.target.value)} />
                    <div className="mb-4">
                      <label className="block text-sm font-bold text-gray-800 mb-2">内容</label>
                      <textarea className="w-full border border-gray-300 text-gray-900 bg-white rounded p-3 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[150px] font-medium" value={newManualContent} onChange={(e) => setNewManualContent(e.target.value)}></textarea>
                    </div>
                    <div className="flex justify-end gap-3">
                      <Button variant="secondary" className="font-bold bg-white border border-gray-300" onClick={() => setShowAddManual(false)}>キャンセル</Button>
                      <Button className="font-bold" onClick={handleAddManualSubmit}>公開する</Button>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {(selectedEvent.additionalManuals || []).map(am => (
                    <div key={am.id} className="bg-yellow-100 border-2 border-yellow-300 p-4 rounded-lg relative shadow-sm">
                      <div className="text-xs font-bold text-yellow-800 absolute top-3 right-3">{am.date}</div>
                      <div className="font-black text-base text-yellow-900 mb-2">{am.title.includes('AI') ? <span className="bg-indigo-600 text-white px-2 py-1 rounded text-xs mr-2 font-bold shadow-sm">AI提案</span> : '【追加】'}{am.title}</div>
                      <div className="text-sm font-medium text-gray-900 whitespace-pre-wrap bg-white/50 p-3 rounded">{am.content}</div>
                    </div>
                  ))}
                  {(!selectedEvent.additionalManuals || selectedEvent.additionalManuals.length === 0) && !showAddManual && (
                    <p className="text-sm font-bold text-gray-500 text-center py-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">追加マニュアルはありません</p>
                  )}
                </div>
              </Card>
            )}

            {!isOffice && (
              <Card>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-5 border-b border-gray-200 pb-3 gap-3">
                  <div>
                    <h3 className="font-bold text-gray-900 flex items-center gap-2 text-lg"><Store size={20} className="text-indigo-600"/> 店舗・ブース設定</h3>
                    <p className="text-xs font-medium text-gray-600 mt-1">シフト配置の単位。初期テンプレートを読み込むと便利です。</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(adminType === 'ALL' || adminType === 'OPERATION') && (
                      <Button variant="secondary" size="sm" onClick={() => handleLoadTemplate('OPERATION')} className="text-xs py-1.5 px-3 font-bold bg-white border border-gray-300 shadow-sm">運営テンプレート追加</Button>
                    )}
                    {(adminType === 'ALL' || adminType === 'FOOD') && (
                      <Button variant="secondary" size="sm" onClick={() => handleLoadTemplate('FOOD')} className="text-xs py-1.5 px-3 font-bold bg-white border border-gray-300 shadow-sm">飲食テンプレート追加</Button>
                    )}
                    <Button variant="outline" size="sm" onClick={handleAddBooth} className="py-1.5 px-3 text-xs font-bold flex items-center gap-1 border-2 bg-white"><Plus size={16}/> 個別追加</Button>
                  </div>
                </div>
                
                <div className="space-y-3">
                  {selectedEvent.booths.map((booth, idx) => {
                    const isReadOnly = (isOperationMode && booth.category !== '運営' && booth.category !== 'その他') || (adminType === 'FOOD' && booth.category !== '飲食' && booth.category !== 'その他');
                    if (isReadOnly) return null;
                    
                    return (
                      <div key={booth.id} className="flex flex-wrap md:flex-nowrap gap-3 items-center p-3 rounded-lg border bg-white border-gray-300 shadow-sm hover:border-indigo-300 transition-colors">
                        <div className="w-full md:w-1/4">
                          <Select 
                            label="大分類" 
                            value={booth.category} 
                            onChange={(e:any) => handleUpdateBooth(booth.id, 'category', e.target.value)}
                            options={['運営', '飲食', '雑貨販売', 'その他']}
                            className="mb-0"
                          />
                        </div>

                        <div className="w-full md:w-2/4">
                          <Input 
                            label={isOperationMode ? "配置・役割" : "ブース・役割名"}
                            value={booth.name} 
                            onChange={(e:any) => handleUpdateBooth(booth.id, 'name', e.target.value)}
                            className="mb-0"
                            placeholder="例: 櫻井ブース"
                          />
                        </div>
                        
                        <div className="w-1/2 md:w-1/4 flex items-center gap-2 pt-6">
                          <label className="flex items-center gap-1.5 text-sm font-bold whitespace-nowrap text-gray-800">
                            <input 
                              type="checkbox" 
                              checked={booth.experienceRequired} 
                              onChange={(e) => handleUpdateBooth(booth.id, 'experienceRequired', e.target.checked)}
                              className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                            /> 経験者優先
                          </label>
                          <button onClick={() => handleDeleteBooth(booth.id)} className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors ml-auto border border-transparent hover:border-red-200">
                            <Trash2 size={20} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {selectedEvent.booths.length === 0 && <p className="text-sm font-bold text-gray-500 py-6 text-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">ブースが登録されていません</p>}
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
