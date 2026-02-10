import React, { useState, useEffect } from 'react';
import { Card, Button, Input, Select, Badge } from '../ui/common';
import { EventData, Booth, DailySchedule, AdditionalManual } from '../../types';
import { Plus, Trash2, BookOpen, Clock, Store, Upload, Sparkles, X, Calendar, Truck, Image as ImageIcon, FileSpreadsheet, Bot, Globe, ChevronLeft, ChevronRight } from 'lucide-react';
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

  const [showAddManual, setShowAddManual] = useState(false);
  const [newManualTitle, setNewManualTitle] = useState('');
  const [newManualContent, setNewManualContent] = useState('');

  const adminType = user.adminType || 'ALL';
  const isOperationMode = adminType === 'OPERATION';

  const selectedEvent = events.find((e: EventData) => e.id === selectedEventId);

  // 選択イベントが変わった際にカレンダーの月を合わせる
  useEffect(() => {
    if (selectedEvent?.dates?.[0]) {
      setCalendarMonth(new Date(selectedEvent.dates[0]));
    } else {
      setCalendarMonth(new Date());
    }
  }, [selectedEventId]);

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
      schedules: [],
      additionalManuals: [],
      chatLogs: []
    };
    setEvents([...events, newEvent]);
    setSelectedEventId(newId);
  };

  const updateEvent = (updatedData: Partial<EventData>) => {
    setEvents(events.map((e: EventData) => e.id === selectedEventId ? { ...e, ...updatedData } : e));
  };

  const handleNameChange = (e: any) => {
    const newName = e.target.value;
    const updates: Partial<EventData> = { name: newName };
    
    if (newName.includes('オクトーバーフェスト')) {
      updates.eventUrl = 'https://www.oktober-fest.jp/';
    } else if (newName.includes('屋台湾フェス')) {
      updates.eventUrl = 'https://yataiwan-fes.jp/';
    } else if (newName.includes('東京クリスマスマーケット')) {
      updates.eventUrl = 'https://tokyochristmas.net/';
    }
    
    updateEvent(updates);
  };

  const handleRemoveDate = (type: 'MAIN'|'SETUP'|'TEARDOWN', dateToRemove: string) => {
    if (!selectedEvent) return;
    if (type === 'MAIN') {
      updateEvent({ dates: selectedEvent.dates.filter(d => d !== dateToRemove) });
    } else if (type === 'SETUP') {
      updateEvent({ setupDates: (selectedEvent.setupDates||[]).filter(d => d !== dateToRemove) });
    } else if (type === 'TEARDOWN') {
      updateEvent({ teardownDates: (selectedEvent.teardownDates||[]).filter(d => d !== dateToRemove) });
    }
  };

  // カレンダー操作関連
  const prevMonth = () => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
  const nextMonth = () => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));

  const handleCalendarDateClick = (date: Date) => {
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    if (!selectedEvent) return;

    let list: string[] = [];
    let key: keyof EventData = 'dates';
    
    if (dateMode === 'MAIN') {
      list = selectedEvent.dates || [];
      key = 'dates';
    } else if (dateMode === 'SETUP') {
      list = selectedEvent.setupDates || [];
      key = 'setupDates';
    } else if (dateMode === 'TEARDOWN') {
      list = selectedEvent.teardownDates || [];
      key = 'teardownDates';
    }

    const newList = list.includes(dateStr) ? list.filter(d => d !== dateStr) : [...list, dateStr].sort();
    updateEvent({ [key]: newList });
  };

  // カレンダー描画用ロジック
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
      const reader = new FileReader();
      reader.onload = (event) => {
        updateEvent({ mapImageUrl: event.target?.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleScheduleExcelUpload = async (e: any) => {
    const file = e.target.files[0];
    if (file) {
      setIsParsingExcel(true);
      const parsedSchedules = await parseScheduleFromExcel("dummyBase64");
      updateEvent({ schedules: parsedSchedules });
      setIsParsingExcel(false);
      alert('Excelからスケジュールを読み込みました。');
    }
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
    alert('追加マニュアルを公開しました。');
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">募集・イベント設定</h2>
        </div>
        <Button onClick={handleAddEvent} className="flex items-center gap-2 font-bold"><Plus size={18}/> 新規作成</Button>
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
                    onChange={(e:any) => updateEvent({ eventType: e.target.value })}
                    options={[{value: 'EVENT', label: 'イベント'}, {value: 'OFFICE', label: '事務所勤務'}]}
                    className="mb-0 w-36"
                  />
                </div>
              </div>
              
              <Input label="タイトル・イベント名" value={selectedEvent.name} onChange={handleNameChange} />
              <Input label="イベント公式HP (URL)" placeholder="https://..." value={selectedEvent.eventUrl || ''} onChange={(e:any) => updateEvent({ eventUrl: e.target.value })} />
              
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm mb-5">
                <label className="block text-sm font-bold text-gray-900 mb-4 flex items-center gap-1.5"><Calendar size={18} className="text-indigo-600"/> 開催・搬入搬出日程の設定</label>
                
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* 左側: カレンダー */}
                  <div className="w-full lg:w-1/2">
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex gap-1 bg-gray-200 p-1 rounded-lg">
                        <button type="button" onClick={() => setDateMode('MAIN')} className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${dateMode==='MAIN' ? 'bg-white shadow text-indigo-700' : 'text-gray-600 hover:text-gray-900'}`}>本番日</button>
                        <button type="button" onClick={() => setDateMode('SETUP')} className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${dateMode==='SETUP' ? 'bg-white shadow text-blue-700' : 'text-gray-600 hover:text-gray-900'}`}>搬入日</button>
                        <button type="button" onClick={() => setDateMode('TEARDOWN')} className={`px-3 py-1.5 rounded text-xs font-bold transition-colors ${dateMode==='TEARDOWN' ? 'bg-white shadow text-red-700' : 'text-gray-600 hover:text-gray-900'}`}>搬出日</button>
                      </div>
                      <div className="text-xs font-bold text-gray-500 bg-white px-2 py-1 rounded border shadow-sm">クリックで追加/削除</div>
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
                            <button
                              key={dateStr}
                              type="button"
                              onClick={() => handleCalendarDateClick(d)}
                              className={`h-10 rounded border flex flex-col items-center justify-start py-0.5 relative overflow-hidden transition-colors ${activeClass}`}
                            >
                              <span className={`text-xs font-bold ${d.getDay()===0 ? 'text-red-500' : d.getDay()===6 ? 'text-blue-500' : 'text-gray-700'}`}>
                                {d.getDate()}
                              </span>
                              <div className="flex gap-1 mt-auto mb-0.5">
                                {isMain && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 shadow-sm"></div>}
                                {isSetup && <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-sm"></div>}
                                {isTeardown && <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-sm"></div>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* 右側: 選択された日付のリストや開始終了日 */}
                  <div className="w-full lg:w-1/2 space-y-4">
                    <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
                      <p className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1"><Calendar size={14}/> 表示用の開始・終了日</p>
                      <div className="flex items-center gap-2">
                        <Input type="date" className="mb-0 border border-gray-300 text-gray-900 bg-white text-sm" value={selectedEvent.dates[0] || ''} onChange={(e:any) => {
                          const newDates = [...selectedEvent.dates];
                          newDates[0] = e.target.value;
                          updateEvent({ dates: newDates });
                        }}/>
                        <span className="font-bold text-gray-600">〜</span>
                        <Input type="date" className="mb-0 border border-gray-300 text-gray-900 bg-white text-sm" value={selectedEvent.endDate || ''} onChange={(e:any) => updateEvent({ endDate: e.target.value })}/>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
                      <p className="text-xs font-bold text-gray-700 mb-2 flex justify-between">
                        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-indigo-600"></div> 本番日 ({selectedEvent.dates.length}日)</span>
                        <span className="text-[10px] text-gray-500 font-normal">シフト提出の対象日</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                        {selectedEvent.dates.map(d => (
                          <span key={d} className="bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold px-2 py-0.5 rounded text-xs flex items-center gap-1">
                            {d} <button type="button" onClick={() => handleRemoveDate('MAIN', d)}><X size={12} className="text-indigo-400 hover:text-indigo-600"/></button>
                          </span>
                        ))}
                        {selectedEvent.dates.length === 0 && <span className="text-xs text-gray-400">選択されていません</span>}
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded border border-gray-200 shadow-sm">
                      <p className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1"><Truck size={14}/> 搬入日 / 搬出日</p>
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-h-[24px]">
                          <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold mr-1 flex items-center gap-1">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div> 搬入
                          </span>
                          {(selectedEvent.setupDates||[]).map(d => (
                            <span key={d} className="bg-white border border-blue-200 text-blue-800 font-bold px-2 py-0.5 rounded text-xs flex items-center gap-1">
                              {d} <button type="button" onClick={() => handleRemoveDate('SETUP', d)}><X size={12} className="text-blue-400 hover:text-blue-600"/></button>
                            </span>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 min-h-[24px]">
                          <span className="text-[10px] bg-red-100 text-red-800 px-1.5 py-0.5 rounded font-bold mr-1 flex items-center gap-1">
                            <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div> 搬出
                          </span>
                          {(selectedEvent.teardownDates||[]).map(d => (
                            <span key={d} className="bg-white border border-red-200 text-red-800 font-bold px-2 py-0.5 rounded text-xs flex items-center gap-1">
                              {d} <button type="button" onClick={() => handleRemoveDate('TEARDOWN', d)}><X size={12} className="text-red-400 hover:text-red-600"/></button>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div className="border border-gray-300 rounded-lg p-4 bg-gray-50 shadow-sm">
                  <label className="block text-sm font-bold text-gray-900 mb-2 flex justify-between items-center">
                    <span>会場・アクセス情報</span>
                    <Button variant="outline" size="sm" className="flex items-center gap-1 py-1 px-2.5 text-xs font-bold bg-white" onClick={handleGenerateAccess} disabled={isGeneratingAccess}>
                      <Sparkles size={14} /> {isGeneratingAccess ? 'AI生成中...' : 'AIで自動設定'}
                    </Button>
                  </label>
                  <textarea className="w-full border border-gray-300 text-gray-900 bg-white rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[70px] font-medium" placeholder="例: △△公園 南口から徒歩5分" value={selectedEvent.accessInfo || ''} onChange={(e:any) => updateEvent({ accessInfo: e.target.value })} />
                </div>
                <div className="border border-gray-300 rounded-lg p-4 bg-white shadow-sm">
                  <label className="block text-sm font-bold text-gray-900 mb-1 flex items-center gap-1.5"><Calendar size={18} className="text-gray-500"/> 給与振込日</label>
                  <p className="text-xs font-medium text-gray-600 mb-2">アルバイトの明細画面に表示されます。</p>
                  <input 
                    type="text" 
                    placeholder="例: 2023年11月15日"
                    className="w-full border border-gray-300 text-gray-900 bg-gray-50 focus:bg-white rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none font-bold" 
                    value={selectedEvent.payday || ''} 
                    onChange={(e:any) => updateEvent({ payday: e.target.value })} 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2 flex items-center gap-1.5"><ImageIcon size={18} className="text-indigo-600"/> マップ・図面のアップロード</label>
                  <label className="border-2 border-dashed border-gray-400 hover:bg-gray-50 hover:border-indigo-400 transition-colors p-5 flex flex-col items-center justify-center rounded-lg cursor-pointer min-h-[120px] bg-white">
                    <Upload size={28} className="text-gray-400 mb-2" />
                    <span className="text-sm font-bold text-indigo-700">画像(PDF/JPG)を選択</span>
                    <input type="file" accept="image/*,application/pdf" className="hidden" onChange={handleMapImageUpload} />
                  </label>
                  {selectedEvent.mapImageUrl && (
                    <p className="text-sm font-bold text-green-700 mt-2 flex items-center gap-1"><Sparkles size={16}/> 図面設定済</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2 flex items-center gap-1.5"><BookOpen size={18} className="text-indigo-600"/> マニュアルPDF添付</label>
                  <label className="border-2 border-dashed border-gray-400 hover:bg-gray-50 hover:border-indigo-400 transition-colors p-5 flex flex-col items-center justify-center rounded-lg cursor-pointer min-h-[120px] bg-white">
                    <Upload size={28} className="text-gray-400 mb-2" />
                    <span className="text-sm font-bold text-indigo-700">PDFを選択</span>
                    <input type="file" accept=".pdf" className="hidden" />
                  </label>
                </div>
              </div>
            </Card>

            <Card>
              <h3 className="font-bold text-gray-900 mb-3 border-b border-gray-200 pb-2 flex items-center gap-2 justify-between text-lg">
                <div className="flex items-center gap-2"><Clock size={20} className="text-indigo-600"/> 日別全体スケジュール・ステージ設定</div>
              </h3>
              <p className="text-sm font-medium text-gray-700 mb-5">アルバイトの集合時間や、ステージ等のスケジュールを登録します。いつもお使いのExcelスケジュール表をアップロードするとAIが自動で読み込みます。</p>
              
              <div className="flex items-center justify-between mb-5 bg-indigo-50 p-4 rounded-lg border border-indigo-200 shadow-sm">
                <div className="flex items-center gap-2 text-base font-bold text-indigo-900">
                  <FileSpreadsheet size={24} /> Excelから一括登録
                </div>
                <label className="bg-indigo-600 text-white px-4 py-2 rounded font-bold cursor-pointer hover:bg-indigo-700 flex items-center gap-2 transition-colors shadow">
                  {isParsingExcel ? <Sparkles size={18} className="animate-spin" /> : <Upload size={18} />}
                  {isParsingExcel ? 'AI読込中...' : 'ファイルを選択'}
                  <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleScheduleExcelUpload} disabled={isParsingExcel} />
                </label>
              </div>

              {selectedEvent.schedules && selectedEvent.schedules.length > 0 ? (
                <div className="space-y-4">
                  {selectedEvent.schedules.map((sch: DailySchedule, idx: number) => (
                    <div key={idx} className="bg-white border border-gray-300 rounded-lg p-4 shadow-sm">
                      <div className="font-bold text-indigo-800 border-b border-gray-200 pb-2 mb-3 text-lg">{sch.date}</div>
                      <div className="grid grid-cols-3 gap-3 text-sm mb-4 bg-gray-50 p-3 rounded border border-gray-200">
                        <div><span className="text-gray-600 font-bold text-xs block mb-1">集合</span><span className="font-black text-gray-900 text-base">{sch.gatherTime}</span></div>
                        <div><span className="text-gray-600 font-bold text-xs block mb-1">OPEN</span><span className="font-black text-indigo-700 text-base">{sch.openTime}</span></div>
                        <div><span className="text-gray-600 font-bold text-xs block mb-1">CLOSE</span><span className="font-black text-red-700 text-base">{sch.closeTime}</span></div>
                      </div>
                      <div className="text-xs font-bold text-gray-700 mb-2">ステージ・イベント</div>
                      <ul className="text-sm space-y-2">
                        {sch.stageEvents.map((se, i) => (
                          <li key={i} className="flex gap-3 items-center"><span className="text-gray-600 font-mono font-bold bg-gray-100 px-2 py-0.5 rounded border border-gray-200">{se.time}</span> <span className="font-bold text-gray-800">{se.title}</span></li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center font-bold text-gray-500 py-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">スケジュールが登録されていません</div>
              )}
            </Card>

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

            {selectedEvent.eventType === 'EVENT' && (
              <Card>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-5 border-b border-gray-200 pb-3 gap-3">
                  <div>
                    <h3 className="font-bold text-gray-900 flex items-center gap-2 text-lg"><Store size={20} className="text-indigo-600"/> 店舗・ブース設定</h3>
                    <p className="text-xs font-medium text-gray-600 mt-1">シフト配置の単位。初期テンプレートを読み込むと便利です。</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(adminType === 'ALL' || isOperationMode) && (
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
                    
                    return (
                      <div key={booth.id} className={`flex flex-wrap md:flex-nowrap gap-3 items-center p-3 rounded-lg border ${isReadOnly ? 'bg-gray-100 opacity-70 border-gray-300' : 'bg-white border-gray-300 shadow-sm hover:border-indigo-300 transition-colors'}`}>
                        
                        {!isOperationMode && (
                          <div className="w-full md:w-1/4">
                            <Select 
                              label="大分類" 
                              value={booth.category} 
                              onChange={(e:any) => handleUpdateBooth(booth.id, 'category', e.target.value)}
                              options={['運営', '飲食', '雑貨販売', 'その他']}
                              className="mb-0"
                              disabled={isReadOnly}
                            />
                          </div>
                        )}

                        <div className={`w-full ${isOperationMode ? 'md:w-3/4' : 'md:w-2/4'}`}>
                          <Input 
                            label={isOperationMode ? "配置・役割" : "ブース・役割名"}
                            value={booth.name} 
                            onChange={(e:any) => handleUpdateBooth(booth.id, 'name', e.target.value)}
                            className="mb-0"
                            placeholder="例: 櫻井ブース"
                            disabled={isReadOnly}
                          />
                        </div>
                        
                        <div className="w-1/2 md:w-1/4 flex items-center gap-2 pt-6">
                          <label className={`flex items-center gap-1.5 text-sm font-bold whitespace-nowrap ${isReadOnly ? 'text-gray-500' : 'text-gray-800'}`}>
                            <input 
                              type="checkbox" 
                              checked={booth.experienceRequired} 
                              onChange={(e) => handleUpdateBooth(booth.id, 'experienceRequired', e.target.checked)}
                              disabled={isReadOnly}
                              className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                            /> 経験者優先
                          </label>
                          {!isReadOnly && (
                            <button onClick={() => handleDeleteBooth(booth.id)} className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors ml-auto border border-transparent hover:border-red-200">
                              <Trash2 size={20} />
                            </button>
                          )}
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