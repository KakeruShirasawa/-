import React, { useState, useEffect } from 'react';
import { Card, Button, Badge, Select, Modal } from '../ui/common';
import { Search, CheckCircle, Edit3, UserCheck, Play, Square, UserCircle, MonitorSmartphone, X, Clock } from 'lucide-react';
import { AttendanceRecord } from '../../types';

export default function AttendanceManager({ attendances, setAttendances }: { attendances: AttendanceRecord[], setAttendances: any }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  
  const [selectedStaffRecord, setSelectedStaffRecord] = useState<AttendanceRecord | null>(null);

  const [isKioskMode, setIsKioskMode] = useState(false);
  const [kioskSearchTerm, setKioskSearchTerm] = useState('');
  const [kioskMessage, setKioskMessage] = useState('');

  const filteredData = (attendances || []).filter(a => {
    const searchLower = searchTerm.toLowerCase();
    const matchName = a.staffName.toLowerCase().includes(searchLower) || 
                      (a.staffKana && a.staffKana.includes(searchLower)) ||
                      a.staffCode.toLowerCase().includes(searchLower);
    const matchStatus = statusFilter === 'ALL' || a.status === statusFilter;
    return matchName && matchStatus;
  });

  const kioskFilteredData = (attendances || []).filter(a => {
    if (!kioskSearchTerm) return false; 
    const searchLower = kioskSearchTerm.toLowerCase();
    return a.staffName.toLowerCase().includes(searchLower) || 
           (a.staffKana && a.staffKana.includes(searchLower)) ||
           a.staffCode.toLowerCase().includes(searchLower);
  });

  useEffect(() => {
    if (kioskMessage) {
      const timer = setTimeout(() => setKioskMessage(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [kioskMessage]);

  const handleApprove = (id: string, e?: React.MouseEvent) => {
    if(e) e.stopPropagation();
    setAttendances((prev: AttendanceRecord[]) => prev.map(a => a.id === id ? { ...a, status: 'APPROVED' } : a));
    if(selectedStaffRecord?.id === id) {
      setSelectedStaffRecord(prev => prev ? { ...prev, status: 'APPROVED' } : null);
    }
  };

  const handleClockIn = (id: string, e?: React.MouseEvent, isKiosk = false) => {
    if(e) e.stopPropagation();
    const now = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    setAttendances((prev: AttendanceRecord[]) => prev.map(a => a.id === id ? { ...a, clockIn: now, status: 'PENDING' } : a));
    
    if (isKiosk) {
      const record = attendances.find(a => a.id === id);
      setKioskMessage(`${record?.staffName} さんの「出勤」を打刻しました。 (${now})`);
      setSelectedStaffRecord(null);
      setKioskSearchTerm('');
    } else if (selectedStaffRecord?.id === id) {
      setSelectedStaffRecord(prev => prev ? { ...prev, clockIn: now, status: 'PENDING' } : null);
    }
  };

  const handleClockOut = (id: string, e?: React.MouseEvent, isKiosk = false) => {
    if(e) e.stopPropagation();
    const now = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    setAttendances((prev: AttendanceRecord[]) => prev.map(a => a.id === id ? { ...a, clockOut: now, status: 'SUBMITTED' } : a));
    
    if (isKiosk) {
      const record = attendances.find(a => a.id === id);
      setKioskMessage(`${record?.staffName} さんの「退勤」を打刻しました。お疲れ様でした！ (${now})`);
      setSelectedStaffRecord(null);
      setKioskSearchTerm('');
    } else if(selectedStaffRecord?.id === id) {
      setSelectedStaffRecord(prev => prev ? { ...prev, clockOut: now, status: 'SUBMITTED' } : null);
    }
  };

  if (isKioskMode) {
    return (
      <div className="fixed inset-0 z-[100] bg-gray-100 flex flex-col font-sans overflow-hidden">
        <div className="bg-indigo-700 text-white p-4 shadow-md flex justify-between items-center">
          <div className="flex items-center gap-3">
            <MonitorSmartphone size={28} />
            <h1 className="text-xl font-bold tracking-widest">BFCタイムレコーダー (共有端末)</h1>
          </div>
          <div className="text-lg font-mono font-bold bg-indigo-800 px-4 py-1.5 rounded-lg shadow-inner">
            {new Date().toLocaleDateString('ja-JP')} <Clock size={16} className="inline mb-1 mx-1"/> {new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>

        {kioskMessage && (
          <div className="bg-green-500 text-white text-center py-4 text-xl font-bold shadow-lg animate-fade-in relative z-10">
            <CheckCircle className="inline mr-2 mb-1" size={24} /> {kioskMessage}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-8 flex flex-col items-center">
          <div className="w-full max-w-3xl">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">名前(カタカナ)を検索して、打刻してください</h2>
            
            <div className="relative w-full mb-8">
              <Search className="absolute left-4 top-4 text-gray-400" size={32} />
              <input 
                type="text" 
                placeholder="例: ヤマダ" 
                className="w-full pl-16 pr-6 py-5 text-2xl border-2 border-indigo-200 rounded-2xl focus:ring-4 focus:ring-indigo-500 outline-none text-gray-900 bg-white shadow-lg font-bold"
                value={kioskSearchTerm}
                onChange={(e) => setKioskSearchTerm(e.target.value)}
                autoFocus
              />
            </div>

            {kioskSearchTerm.length > 0 && (
              <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
                {kioskFilteredData.length > 0 ? (
                  <ul className="divide-y divide-gray-100">
                    {kioskFilteredData.map(record => (
                      <li 
                        key={record.id} 
                        className="p-6 hover:bg-indigo-50 cursor-pointer transition-colors flex justify-between items-center"
                        onClick={() => setSelectedStaffRecord(record)}
                      >
                        <div className="flex items-center gap-4">
                          <UserCircle size={48} className="text-gray-400" />
                          <div>
                            <div className="text-sm font-bold text-gray-500">{record.staffKana}</div>
                            <div className="text-2xl font-black text-gray-900">{record.staffName}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 inline-block mb-1">
                            {record.eventName}
                          </div>
                          <div className="font-mono text-gray-500 font-bold">
                            予定: {record.scheduledStart} - {record.scheduledEnd}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="p-10 text-center text-xl font-bold text-gray-500">
                    該当するスタッフが見つかりません
                  </div>
                )}
              </div>
            )}
            
            {!kioskSearchTerm && (
              <div className="text-center mt-10 text-gray-400 font-bold flex flex-col items-center">
                <Search size={64} className="mb-4 opacity-50" />
                <p className="text-xl">検索ボックスに名前のフリガナを入力してください</p>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 bg-gray-200 text-right">
          <button 
            onClick={() => setIsKioskMode(false)}
            className="text-gray-500 hover:text-gray-800 text-sm font-bold flex items-center gap-1 ml-auto transition-colors px-3 py-2 rounded-lg hover:bg-gray-300"
          >
            <X size={16} /> 管理画面に戻る
          </button>
        </div>

        {selectedStaffRecord && (
          <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col">
              <div className="bg-indigo-50 p-6 text-center relative border-b border-indigo-100">
                <button 
                  className="absolute top-4 right-4 p-2 bg-white rounded-full text-gray-500 hover:bg-gray-200 shadow-sm"
                  onClick={() => setSelectedStaffRecord(null)}
                >
                  <X size={24} />
                </button>
                <div className="text-lg font-bold text-gray-500 mb-1">{selectedStaffRecord.staffKana}</div>
                <div className="text-4xl font-black text-indigo-900">{selectedStaffRecord.staffName} <span className="text-2xl text-gray-600 font-bold ml-1">さんの打刻</span></div>
              </div>

              <div className="p-10 flex justify-center gap-8 bg-gray-50">
                <button 
                  className={`flex flex-col items-center justify-center w-56 h-56 rounded-[2.5rem] shadow-xl transition-all ${
                    selectedStaffRecord.clockIn 
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-4 border-gray-300' 
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105 active:scale-95 border-4 border-indigo-800'
                  }`}
                  disabled={!!selectedStaffRecord.clockIn}
                  onClick={(e) => handleClockIn(selectedStaffRecord.id, e, true)}
                >
                  <Play size={80} className={`mb-4 ${!selectedStaffRecord.clockIn ? 'fill-current text-white' : ''}`} />
                  <span className="text-4xl font-black">出勤</span>
                  {selectedStaffRecord.clockIn && <span className="text-lg mt-3 font-bold">{selectedStaffRecord.clockIn} 打刻済</span>}
                </button>

                <button 
                  className={`flex flex-col items-center justify-center w-56 h-56 rounded-[2.5rem] shadow-xl transition-all ${
                    (!selectedStaffRecord.clockIn || selectedStaffRecord.clockOut)
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-4 border-gray-300' 
                      : 'bg-red-600 text-white hover:bg-red-700 hover:scale-105 active:scale-95 border-4 border-red-800'
                  }`}
                  disabled={!selectedStaffRecord.clockIn || !!selectedStaffRecord.clockOut}
                  onClick={(e) => handleClockOut(selectedStaffRecord.id, e, true)}
                >
                  <Square size={70} className={`mb-4 ${selectedStaffRecord.clockIn && !selectedStaffRecord.clockOut ? 'fill-current text-white' : ''}`} />
                  <span className="text-4xl font-black">退勤</span>
                  {selectedStaffRecord.clockOut && <span className="text-lg mt-3 font-bold">{selectedStaffRecord.clockOut} 打刻済</span>}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">勤怠・打刻管理</h2>
          <p className="text-sm font-medium text-gray-600 mt-1">管理者がスタッフの出退勤を記録します。名前をクリックして大きく打刻できます。カタカナ検索対応。</p>
        </div>
        <Button 
          className="flex items-center gap-2 font-bold bg-indigo-800 hover:bg-indigo-900 shadow-md whitespace-nowrap"
          onClick={() => { setIsKioskMode(true); setKioskSearchTerm(''); }}
        >
          <MonitorSmartphone size={20} /> 共有端末タイムレコーダー起動
        </Button>
      </div>

      <Card>
        <div className="flex flex-col md:flex-row gap-4 mb-6 border-b border-gray-200 pb-5">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={20} />
            <input 
              type="text" 
              placeholder="スタッフ名 (カタカナ可) または コードで検索..." 
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900 bg-white placeholder-gray-400 font-medium shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="w-full md:w-56">
            <Select 
              value={statusFilter}
              onChange={(e:any) => setStatusFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'すべてのステータス' },
                { value: 'PENDING', label: '打刻中 / 未出勤' },
                { value: 'SUBMITTED', label: '承認待ち(申請中)' },
                { value: 'APPROVED', label: '承認済み' }
              ]}
              className="mb-0"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-300 shadow-sm">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-gray-200 text-gray-800 text-sm font-bold border-b-2 border-gray-300">
                <th className="p-3 border-b">日付 / イベント</th>
                <th className="p-3 border-b">スタッフ名 / カナ</th>
                <th className="p-3 border-b text-center">クイック打刻</th>
                <th className="p-3 border-b">打刻実績 (出 - 退)</th>
                <th className="p-3 border-b">ステータス / 操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map(record => (
                <tr 
                  key={record.id} 
                  className="border-b border-gray-200 hover:bg-indigo-50 text-sm cursor-pointer transition-colors bg-white"
                  onClick={() => setSelectedStaffRecord(record)}
                >
                  <td className="p-3">
                    <div className="font-bold text-gray-900">{record.date}</div>
                    <div className="text-xs font-medium text-gray-600 mt-0.5">{record.eventName}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-bold text-indigo-800 underline underline-offset-2 decoration-indigo-200 hover:text-indigo-600">{record.staffName}</div>
                    <div className="text-xs font-medium text-gray-600 mt-0.5">{record.staffKana || '-'}</div>
                  </td>
                  <td className="p-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className={`flex items-center gap-1 py-1.5 px-3 text-xs font-bold ${record.clockIn ? 'opacity-50 cursor-not-allowed bg-gray-100 border-gray-300 text-gray-500' : 'border-indigo-600 text-indigo-700 hover:bg-indigo-100 bg-white'}`}
                        disabled={!!record.clockIn}
                        onClick={(e:any) => handleClockIn(record.id, e)}
                      >
                        <Play size={14} className={record.clockIn ? '' : 'fill-current'}/> 出勤
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className={`flex items-center gap-1 py-1.5 px-3 text-xs font-bold ${(!record.clockIn || record.clockOut) ? 'opacity-50 cursor-not-allowed bg-gray-100 border-gray-300 text-gray-500' : 'border-red-600 text-red-700 hover:bg-red-100 bg-white'}`}
                        disabled={!record.clockIn || !!record.clockOut}
                        onClick={(e:any) => handleClockOut(record.id, e)}
                      >
                        <Square size={14} className={(!record.clockIn || record.clockOut) ? '' : 'fill-current'}/> 退勤
                      </Button>
                    </div>
                  </td>
                  <td className="p-3 font-mono font-bold text-gray-800">
                    {record.clockIn || '--:--'} - {record.clockOut || '--:--'}
                    <span className="text-xs font-medium text-gray-600 ml-2">(休: {record.breakMinutes}分)</span>
                  </td>
                  <td className="p-3">
                    <div onClick={(e)=> e.stopPropagation()}>
                      {record.status === 'APPROVED' && <Badge color="green" className="flex items-center gap-1 w-fit"><CheckCircle size={14}/> 承認済</Badge>}
                      {record.status === 'PENDING' && record.clockIn && <Badge color="gray">打刻中</Badge>}
                      {record.status === 'PENDING' && !record.clockIn && <Badge color="gray">未出勤</Badge>}
                      {record.status === 'SUBMITTED' && (
                        <div className="flex flex-col gap-2 items-start">
                          {record.requestNote && <span className="text-xs font-bold text-red-800 bg-red-100 px-2 py-1 rounded border border-red-200 max-w-[200px] truncate" title={record.requestNote}>修: {record.requestNote}</span>}
                          <div className="flex items-center gap-2">
                            <Badge color="yellow">承認待ち</Badge>
                            <Button size="sm" className="py-1 px-3 text-xs flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white font-bold" onClick={() => handleApprove(record.id)}>
                              <UserCheck size={14}/> 承認
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center p-10 text-gray-600 font-bold bg-white">条件に一致する記録がありません。</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={!!selectedStaffRecord} onClose={() => setSelectedStaffRecord(null)} title="個別打刻パネル" fullScreen={false}>
        {selectedStaffRecord && (
          <div className="space-y-6 text-center py-4 bg-white">
            <div className="bg-gray-100 p-5 rounded-2xl inline-block border border-gray-300 min-w-[300px] shadow-sm">
              <div className="text-sm font-bold text-gray-600 mb-1">{selectedStaffRecord.staffKana}</div>
              <div className="text-3xl font-black text-indigo-900 flex items-center justify-center gap-3">
                <UserCircle size={32} className="text-indigo-400" />
                {selectedStaffRecord.staffName}
              </div>
              <div className="text-sm font-bold text-gray-700 mt-3 bg-white py-1 px-2 rounded border border-gray-200 inline-block">{selectedStaffRecord.date} {selectedStaffRecord.eventName}</div>
              <div className="font-mono mt-2 text-gray-800 font-bold bg-gray-200 py-1 px-3 rounded inline-block ml-2">
                予定: {selectedStaffRecord.scheduledStart} - {selectedStaffRecord.scheduledEnd}
              </div>
            </div>

            <div className="flex justify-center gap-6 mt-8">
              <button 
                className={`flex flex-col items-center justify-center w-40 h-40 rounded-3xl shadow-xl transition-all ${
                  selectedStaffRecord.clockIn 
                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed border-4 border-gray-300' 
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-[1.02] active:scale-95 border-4 border-indigo-700'
                }`}
                disabled={!!selectedStaffRecord.clockIn}
                onClick={() => handleClockIn(selectedStaffRecord.id)}
              >
                <Play size={56} className={`mb-2 ${!selectedStaffRecord.clockIn ? 'fill-current text-white' : ''}`} />
                <span className="text-2xl font-black">出勤</span>
                {selectedStaffRecord.clockIn && <span className="text-sm mt-2 font-bold">{selectedStaffRecord.clockIn} 打刻済</span>}
              </button>

              <button 
                className={`flex flex-col items-center justify-center w-40 h-40 rounded-3xl shadow-xl transition-all ${
                  (!selectedStaffRecord.clockIn || selectedStaffRecord.clockOut)
                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed border-4 border-gray-300' 
                    : 'bg-red-600 text-white hover:bg-red-700 hover:scale-[1.02] active:scale-95 border-4 border-red-700'
                }`}
                disabled={!selectedStaffRecord.clockIn || !!selectedStaffRecord.clockOut}
                onClick={() => handleClockOut(selectedStaffRecord.id)}
              >
                <Square size={48} className={`mb-2 ${selectedStaffRecord.clockIn && !selectedStaffRecord.clockOut ? 'fill-current text-white' : ''}`} />
                <span className="text-2xl font-black">退勤</span>
                {selectedStaffRecord.clockOut && <span className="text-sm mt-2 font-bold">{selectedStaffRecord.clockOut} 打刻済</span>}
              </button>
            </div>

            {selectedStaffRecord.requestNote && (
              <div className="text-sm text-left bg-red-50 p-4 rounded-lg text-red-900 inline-block mt-6 border-2 border-red-200 shadow-sm max-w-[80%]">
                <strong className="flex items-center gap-1 mb-1"><Edit3 size={16}/> スタッフからの修正依頼:</strong>
                <p className="font-medium whitespace-pre-wrap">{selectedStaffRecord.requestNote}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
