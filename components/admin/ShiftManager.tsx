import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, Select, Input } from '../ui/common';
import { DUMMY_STAFF } from '../../constants';
import { generateShiftAllocation } from '../../services/geminiService';
import { EventData, ShiftRequirement, MapPinData } from '../../types';
import { Wand2, Bell, RefreshCw, MapPin, X, AlertTriangle, CheckCircle, Save } from 'lucide-react';

export default function ShiftManager({ user, events }: any) {
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || '');
  const [targetDate, setTargetDate] = useState(events[0]?.dates[0] || '');
  const [phase, setPhase] = useState<'PLAN' | 'TODAY' | 'ACTUAL'>('PLAN');
  const [isGenerating, setIsGenerating] = useState(false);
  
  // 図面上のピンの状態 (全日付・フェーズで共有するベースデータ)
  const [allPins, setAllPins] = useState<MapPinData[]>([]);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  
  // AI学習用の実績データ保存ステート
  const [actualAllocations, setActualAllocations] = useState<any[]>([]);
  
  // 手動追加用ステート
  const [selectedStaffToAdd, setSelectedStaffToAdd] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);

  const selectedEvent = events.find((e: EventData) => e.id === selectedEventId);
  const adminType = user.adminType || 'ALL';

  const getAvailableBooths = () => {
    if (!selectedEvent) return [];
    return selectedEvent.booths.filter(b => {
      if (adminType === 'OPERATION') return b.category === '運営' || b.category === 'その他';
      if (adminType === 'FOOD') return b.category === '飲食' || b.category === 'その他';
      return true;
    });
  };

  const availableBooths = getAvailableBooths();
  
  // 現在選択中の日付のピン
  const currentPins = allPins.filter(p => p.date === targetDate);

  useEffect(() => {
    setTargetDate(selectedEvent?.dates[0] || '');
    setAllPins([]);
    setSelectedPinId(null);
  }, [selectedEventId]);

  useEffect(() => {
    setSelectedPinId(null);
    setSelectedStaffToAdd('');
  }, [targetDate, phase]);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || !targetDate) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    const newPin: MapPinData = {
      id: `pin_${Date.now()}`,
      date: targetDate,
      x,
      y,
      requiredCount: 1,
      allocatedStaff: []
    };
    setAllPins([...allPins, newPin]);
    setSelectedPinId(newPin.id);
  };

  const handleUpdatePin = (id: string, field: keyof MapPinData, value: any) => {
    setAllPins(allPins.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const handleDeletePin = (id: string) => {
    setAllPins(allPins.filter(p => p.id !== id));
    if (selectedPinId === id) setSelectedPinId(null);
  };

  const handleAddStaffToPin = (pinId: string) => {
    if (!selectedStaffToAdd) return;
    const staff = DUMMY_STAFF.find(s => s.id === selectedStaffToAdd);
    if (!staff) return;

    const pin = allPins.find(p => p.id === pinId);
    if (pin && !pin.allocatedStaff.find(s => s.id === staff.id)) {
      handleUpdatePin(pinId, 'allocatedStaff', [...pin.allocatedStaff, { id: staff.id, name: staff.name }]);
    }
    setSelectedStaffToAdd('');
  };

  const handleRemoveStaffFromPin = (pinId: string, staffId: string) => {
    const pin = allPins.find(p => p.id === pinId);
    if (pin) {
      handleUpdatePin(pinId, 'allocatedStaff', pin.allocatedStaff.filter(s => s.id !== staffId));
    }
  };

  const handleGenerate = async () => {
    if (currentPins.length === 0) return alert('図面上にピンを配置して必要人数を設定してください。');
    setIsGenerating(true);

    const requirements: ShiftRequirement[] = currentPins.map(p => {
      const booth = availableBooths.find(b => b.id === p.boothId);
      const posName = booth ? booth.name : (p.customName || '指定なし');
      return {
        boothId: p.id, 
        position: posName,
        requiredCount: p.requiredCount,
        experienceRequired: booth ? booth.experienceRequired : false
      };
    });

    let targetStaff = [...DUMMY_STAFF];
    if (phase === 'TODAY') {
      targetStaff = targetStaff.filter(s => s.id !== 's2'); // 鈴木花子(s2)を除外
    }

    const pastData = actualAllocations.length > 0 ? actualAllocations : undefined;
    const result = await generateShiftAllocation(targetStaff, requirements, pastData);
    
    const updatedPins = allPins.map(p => {
      if (p.date !== targetDate) return p;
      const allocated = result.filter(r => r.boothId === p.id).map(r => ({ id: r.staffId, name: r.name }));
      return { ...p, allocatedStaff: allocated };
    });

    setAllPins(updatedPins);
    setIsGenerating(false);
  };

  const handleAction = () => {
    if (phase === 'PLAN') {
      alert('事前の仮シフト配置を確定し、対象スタッフに通知しました。');
    } else if (phase === 'TODAY') {
      alert('当日の出勤状況を反映した最終シフトを確定し、朝礼用データに連携しました。');
    } else {
      const currentActuals = currentPins.map(p => {
        const bth = availableBooths.find(b => b.id === p.boothId);
        return {
          date: p.date,
          boothName: bth ? bth.name : p.customName,
          allocatedStaff: p.allocatedStaff.map(s => s.name)
        };
      });
      
      setActualAllocations(prev => {
        const filtered = prev.filter(a => a.date !== targetDate);
        return [...filtered, ...currentActuals];
      });
      
      alert('本日の配置実績を保存しました！\nこの実績データは、AIが翌日以降の配置を提案する際の学習データとして活用されます。');
    }
  };

  if (!selectedEvent) return <div>イベントを作成してください</div>;

  const totalRequired = currentPins.reduce((sum, p) => sum + p.requiredCount, 0);
  const totalAllocated = currentPins.reduce((sum, p) => sum + p.allocatedStaff.length, 0);
  const totalShortage = totalRequired - totalAllocated;

  const mapImage = selectedEvent.mapImageUrl || "https://placehold.co/800x500/e2e8f0/94a3b8?text=No+Map+Image";

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">シフト・配置管理 (図面AI)</h2>
          <p className="text-sm font-medium text-gray-600 mt-1">
            フェーズに合わせてAIが最適な配置を提案します。手動で調整した実績はAIに学習させることができます。
          </p>
        </div>
        <div className="flex gap-4 items-center">
          <Select 
            value={selectedEventId} 
            onChange={(e:any) => setSelectedEventId(e.target.value)} 
            options={events.map((e: EventData) => ({ value: e.id, label: e.name }))} 
            className="mb-0 w-48"
          />
          <Select 
            value={targetDate} 
            onChange={(e:any) => setTargetDate(e.target.value)} 
            options={selectedEvent.dates} 
            className="mb-0 w-36 font-bold text-indigo-900 bg-indigo-50 border-indigo-200"
          />
        </div>
      </div>

      <div className="flex bg-white rounded-lg shadow-sm border border-gray-200 p-1 overflow-x-auto">
        <button 
          className={`flex-1 min-w-[200px] py-3 font-bold text-sm rounded transition-colors flex justify-center items-center gap-2 ${phase === 'PLAN' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`} 
          onClick={() => setPhase('PLAN')}
        >
          <span className="bg-white/30 w-6 h-6 rounded-full flex items-center justify-center text-xs text-inherit">1</span>
          事前仮配置 (予定)
        </button>
        <button 
          className={`flex-1 min-w-[200px] py-3 font-bold text-sm rounded transition-colors flex justify-center items-center gap-2 ${phase === 'TODAY' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`} 
          onClick={() => setPhase('TODAY')}
        >
          <span className="bg-white/30 w-6 h-6 rounded-full flex items-center justify-center text-xs text-inherit">2</span>
          当日配置 (出勤状況反映)
        </button>
        <button 
          className={`flex-1 min-w-[200px] py-3 font-bold text-sm rounded transition-colors flex justify-center items-center gap-2 ${phase === 'ACTUAL' ? 'bg-green-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`} 
          onClick={() => setPhase('ACTUAL')}
        >
          <span className="bg-white/30 w-6 h-6 rounded-full flex items-center justify-center text-xs text-inherit">3</span>
          業務終了後の実績入力
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="lg:col-span-2">
          <Card className="h-full">
            <div className="flex justify-between items-center mb-4 border-b border-gray-200 pb-3">
              <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                <span className="bg-indigo-600 text-white px-3 py-1 rounded text-sm shadow-sm">{targetDate}</span>
                {phase === 'PLAN' && 'の予定配置図'}
                {phase === 'TODAY' && 'の当日配置図'}
                {phase === 'ACTUAL' && 'の最終実績図'}
              </h3>
              <div className="flex gap-3 items-center">
                <div className="text-sm font-bold bg-gray-100 px-3 py-1.5 rounded border border-gray-300 text-gray-800">
                  配置: <span className={totalAllocated < totalRequired ? "text-red-600 text-lg" : "text-green-700 text-lg"}>{totalAllocated}</span> / {totalRequired} 名
                </div>
                {totalShortage > 0 && (
                  <div className="text-sm font-bold bg-red-100 text-red-800 px-3 py-1.5 rounded flex items-center gap-1 border border-red-300 animate-pulse shadow-sm">
                    <AlertTriangle size={16} /> 不足 {totalShortage}名
                  </div>
                )}
              </div>
            </div>
            
            <p className="text-xs font-medium text-gray-600 mb-3 bg-gray-50 p-2 rounded inline-block border border-gray-200">※画像上をクリックしてピンを追加してください。ドラッグで移動はできませんが、再クリックで選択・削除可能です。</p>

            <div 
              className="relative w-full h-[500px] bg-gray-200 rounded-lg overflow-hidden cursor-crosshair border-4 border-dashed border-gray-400 bg-contain bg-no-repeat bg-center"
              style={{ backgroundImage: `url(${mapImage})` }}
              onClick={handleMapClick}
              ref={containerRef}
            >
              {currentPins.map(pin => {
                const isSelected = selectedPinId === pin.id;
                const isShortage = pin.allocatedStaff.length < pin.requiredCount;
                
                const bth = availableBooths.find(b => b.id === pin.boothId);
                const displayName = bth ? bth.name : pin.customName || '未設定';

                return (
                  <div 
                    key={pin.id} 
                    className={`absolute flex flex-col items-center transform -translate-x-1/2 -translate-y-full transition-transform hover:scale-110 ${isSelected ? 'z-20 scale-110' : 'z-10'}`}
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                    onClick={(e) => { e.stopPropagation(); setSelectedPinId(pin.id); }}
                  >
                    <div className={`px-2 py-1 rounded text-xs font-bold shadow-xl flex flex-col items-center mb-1 border-2 ${isShortage ? 'bg-white border-red-600 text-red-900' : 'bg-green-700 border-green-700 text-white'}`}>
                      <span className="whitespace-nowrap font-black">{displayName}</span>
                      <span className="text-sm border-t border-current mt-0.5 pt-0.5 w-full text-center">{pin.allocatedStaff.length}/{pin.requiredCount}</span>
                      {isShortage && <span className="text-[10px] text-white bg-red-600 px-1.5 mt-1 rounded font-bold">不足 {pin.requiredCount - pin.allocatedStaff.length}名</span>}
                    </div>
                    <MapPin size={36} className={`drop-shadow-lg ${isSelected ? 'text-indigo-600 filter drop-shadow-[0_0_8px_rgba(79,70,229,0.8)]' : isShortage ? 'text-red-500' : 'text-green-600'}`} fill="currentColor" />
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-1 space-y-4">
          <Card className="min-h-[250px]">
            <h3 className="font-bold text-gray-900 mb-4 border-b border-gray-200 pb-2 text-lg">
              {phase === 'ACTUAL' ? '実績・担当者の手動調整' : 'ピンの設定と手動調整'}
            </h3>
            
            {selectedPinId ? (() => {
              const pin = currentPins.find(p => p.id === selectedPinId);
              if (!pin) return null;
              const isShortage = pin.allocatedStaff.length < pin.requiredCount;

              return (
                <div className="space-y-4">
                  <Select 
                    label="ブース・用途" 
                    value={pin.boothId || 'custom'}
                    onChange={(e:any) => {
                      if(e.target.value === 'custom') {
                        handleUpdatePin(pin.id, 'boothId', '');
                      } else {
                        handleUpdatePin(pin.id, 'boothId', e.target.value);
                      }
                    }}
                    options={[
                      ...availableBooths.map(b => ({ value: b.id, label: `【${b.category}】${b.name}` })),
                      { value: 'custom', label: 'その他手入力 (控室・巡回等)' }
                    ]}
                  />
                  {!pin.boothId && (
                    <Input 
                      label="名称 (控室・巡回など)" 
                      value={pin.customName || ''}
                      onChange={(e:any) => handleUpdatePin(pin.id, 'customName', e.target.value)}
                      placeholder="例: スタッフ控室"
                    />
                  )}
                  <div className="flex items-center justify-between bg-gray-50 p-3 rounded border border-gray-200">
                    <label className="text-sm font-bold text-gray-800">必要人数</label>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number" 
                        min="1"
                        className="border border-gray-300 rounded-lg w-20 p-2 text-right text-gray-900 font-bold bg-white focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" 
                        value={pin.requiredCount}
                        onChange={(e) => handleUpdatePin(pin.id, 'requiredCount', Number(e.target.value))}
                      />
                      <span className="font-bold text-gray-700">名</span>
                    </div>
                  </div>
                  
                  <div className={`p-4 rounded-lg border-2 shadow-sm ${isShortage ? 'bg-red-50 border-red-300' : 'bg-gray-50 border-gray-300'}`}>
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-sm font-bold text-gray-900">割り当て済スタッフ</span>
                      <span className={`text-sm font-bold px-2.5 py-1 rounded ${isShortage ? 'bg-red-200 text-red-900 border border-red-300' : 'bg-green-200 text-green-900 border border-green-300'}`}>
                        {pin.allocatedStaff.length}/{pin.requiredCount}名
                      </span>
                    </div>
                    <ul className="space-y-2 mb-4">
                      {pin.allocatedStaff.map(s => (
                        <li key={s.id} className="text-sm font-bold flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-gray-300 shadow-sm group text-gray-800">
                          {s.name}
                          <button 
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded transition-colors"
                            onClick={() => handleRemoveStaffFromPin(pin.id, s.id)}
                            title="この人を外す"
                          >
                            <X size={16} />
                          </button>
                        </li>
                      ))}
                      {pin.allocatedStaff.length === 0 && <li className="text-sm text-gray-500 font-medium py-2 text-center bg-white rounded border border-dashed border-gray-300">未配置</li>}
                    </ul>

                    <div className="border-t border-gray-300 pt-3 mt-3">
                      <label className="block text-xs font-bold text-gray-700 mb-2">スタッフを手動追加</label>
                      <div className="flex gap-2">
                        <Select 
                          value={selectedStaffToAdd}
                          onChange={(e:any) => setSelectedStaffToAdd(e.target.value)}
                          options={DUMMY_STAFF.filter(s => !pin.allocatedStaff.find(as => as.id === s.id)).map(s => ({ value: s.id, label: s.name }))}
                          className="mb-0 flex-1 text-sm py-1"
                        />
                        <Button variant="secondary" size="sm" className="px-3 py-2 text-sm font-bold border border-gray-400 bg-white" onClick={() => handleAddStaffToPin(pin.id)}>追加</Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-gray-200">
                    <button className="text-red-600 font-bold text-sm flex items-center gap-1 hover:text-red-800 hover:underline p-2" onClick={() => handleDeletePin(pin.id)}>
                      <X size={16}/> このピンを削除
                    </button>
                  </div>
                </div>
              );
            })() : (
              <div className="text-center font-bold text-gray-500 p-10 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                図面上のピンをクリックして<br/>詳細設定を行います。
              </div>
            )}
          </Card>

          <Card>
            <div className="space-y-4">
              {phase !== 'ACTUAL' && (
                <Button className="w-full flex justify-center items-center gap-2 py-4 text-lg font-bold shadow-md" onClick={handleGenerate} disabled={isGenerating || currentPins.length === 0}>
                  {isGenerating ? <RefreshCw className="animate-spin" size={24}/> : <Wand2 size={24} />} 
                  {isGenerating ? 'AIが思考中...' : phase === 'TODAY' ? '出勤状況を考慮してAI再配置' : 'AIで事前の仮配置を生成'}
                </Button>
              )}
              
              {currentPins.length > 0 && totalAllocated > 0 && (
                <Button 
                  className={`w-full flex justify-center items-center gap-2 py-4 text-lg font-bold shadow-md ${phase === 'ACTUAL' ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-indigo-700 hover:bg-indigo-800 text-white'}`} 
                  onClick={handleAction}
                >
                  {phase === 'ACTUAL' ? <Save size={24} /> : <Bell size={24} />} 
                  {phase === 'PLAN' && '仮シフトを確定して通知'}
                  {phase === 'TODAY' && '当日シフトを確定して連携'}
                  {phase === 'ACTUAL' && '実績を保存してAIに学習させる'}
                </Button>
              )}
            </div>
            
            {currentPins.length > 0 && totalShortage > 0 && (
              <div className="mt-5 p-4 bg-red-50 text-red-900 border-2 border-red-300 rounded-lg shadow-sm font-bold flex flex-col gap-2">
                <div className="flex items-center gap-2 text-lg"><AlertTriangle size={24} className="text-red-600"/> 人員が不足しています</div>
                <p className="text-sm font-medium mt-1 text-red-800">必要人数に満たないブースがあります。<br/>急募を送信するか、手動でスタッフを追加してください。</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}