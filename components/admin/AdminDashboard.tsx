import React, { useState } from 'react';
import { Card, Button, Modal, Badge } from '../ui/common';
import { Users, CalendarCheck, Clock, TrendingUp, Smartphone, Stethoscope, Megaphone, Shield, Play, Square, Bot, Sparkles, MessageCircle, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { EventData, User, Role } from '../../types';
import { DUMMY_ABSENCES } from '../../constants';

// リリース用初期データ（0円）
const costDataAll = [
  { name: '運営', cost: 0, color: '#3b82f6' },
  { name: '飲食', cost: 0, color: '#ef4444' },
  { name: '雑貨', cost: 0, color: '#eab308' },
];

export default function AdminDashboard({ user, events, customUsers = [] }: any) {
  const [showMobileAttendance, setShowMobileAttendance] = useState(false);
  const [showRecruitModal, setShowRecruitModal] = useState(false);
  const activeEvent = events && events.length > 0 ? events[0] : null;
  const adminType = user.adminType || 'ALL';

  // 承認済みスタッフかつ Role が STAFF の人のみを有効なスタッフとする（管理者は除外）
  const activeStaff = customUsers.filter((u: User) => u.isApproved && u.role === Role.STAFF);

  const costData = costDataAll.filter(d => {
    if (adminType === 'OPERATION') return d.name === '運営';
    if (adminType === 'FOOD') return d.name === '飲食';
    return true;
  });
  const totalCost = costData.reduce((sum, d) => sum + d.cost, 0);

  const availableBooths = activeEvent?.booths.filter((b: any) => {
    if (adminType === 'OPERATION') return b.category === '運営';
    if (adminType === 'FOOD') return b.category === '飲食';
    return true;
  }) || [];

  const handleSendUrgentRecruit = () => {
    alert('スタッフ全員に急募案内のプッシュ通知とアプリ内メッセージを送信しました。');
    setShowRecruitModal(false);
  };

  const handleMobileClockIn = (staffName: string) => {
    alert(`${staffName} の出勤打刻を行いました。`);
  };

  const handleMobileClockOut = (staffName: string) => {
    alert(`${staffName} の退勤打刻を行いました。`);
  };

  const chatLogs = activeEvent?.chatLogs || [];
  const questionCount = chatLogs.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">ダッシュボード</h2>
          <p className="text-sm font-medium text-gray-600 mt-1">
            {adminType === 'OPERATION' && '運営部門の状況を表示しています'}
            {adminType === 'FOOD' && '飲食部門の状況を表示しています'}
            {adminType === 'ALL' && '全体の状況を表示しています'}
          </p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Button 
            variant="outline" 
            className="flex-1 md:flex-none flex items-center justify-center gap-2 border-2 border-red-500 text-red-700 hover:bg-red-50 font-bold bg-white" 
            onClick={() => setShowRecruitModal(true)}
          >
            <Megaphone size={18} /> 急募・不足案内
          </Button>
          <Button 
            variant="outline" 
            className="flex-1 md:flex-none flex items-center justify-center gap-2 border-2 border-indigo-600 text-indigo-700 font-bold bg-white hover:bg-indigo-50" 
            onClick={() => setShowMobileAttendance(true)}
          >
            <Smartphone size={18} /> 朝礼用出欠表・打刻
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 出勤予定などを activeStaff.length に連動させて動的に */}
        <StatCard icon={<Users />} title="総登録スタッフ" value={`${activeStaff.length}名`} color="bg-blue-600" />
        <StatCard icon={<Clock />} title="打刻漏れ" value="0件" color="bg-red-600" />
        <StatCard icon={<CalendarCheck />} title="未確定シフト" value="0日分" color="bg-yellow-500" />
        <StatCard icon={<TrendingUp />} title="管轄の人件費(概算)" value={`¥${totalCost.toLocaleString()}`} color="bg-green-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <Card className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2 border-b border-gray-200 pb-2">
            <h3 className="font-bold text-gray-800 text-lg">配置（大分類）別 予想人件費</h3>
            {activeEvent && <span className="text-sm font-bold text-indigo-800 bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded">イベント: {activeEvent.name}</span>}
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-6 py-4">
            <div className="w-full sm:w-1/2 h-48 sm:h-64 flex items-center justify-center text-gray-400 font-bold">
              データがありません
            </div>
            <div className="w-full sm:w-1/2 flex flex-col justify-center space-y-3 px-2 sm:px-4">
              {costData.map(d => (
                <div key={d.name} className="flex items-center gap-2 bg-gray-50 p-2 rounded border border-gray-200">
                  <div className="w-4 h-4 rounded-full flex-shrink-0" style={{backgroundColor: d.color}}></div>
                  <span className="text-sm font-bold text-gray-800">{d.name}</span>
                  <span className="font-bold ml-auto text-gray-900 text-lg">¥{d.cost.toLocaleString()}</span>
                </div>
              ))}
              <div className="border-t-2 border-gray-300 pt-3 mt-3 flex justify-between font-black text-xl text-gray-900">
                <span>合計</span>
                <span>¥{totalCost.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </Card>
        
        <div className="space-y-6">
          <Card>
            <h3 className="font-bold text-red-700 flex items-center gap-2 mb-4 border-b border-red-200 pb-2 text-lg"><Stethoscope size={20}/> 遅刻・欠席連絡</h3>
            <ul className="space-y-3">
              {DUMMY_ABSENCES.map(abs => (
                <li key={abs.id} className="p-3 bg-red-50 rounded border border-red-200 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-red-600"></div>
                  <div className="flex justify-between items-start mb-2 pl-2">
                    <span className="font-bold text-red-900 text-base">{abs.staffName}</span>
                    <Badge color="red">{abs.type === 'LATE' ? '遅延' : '欠席'}</Badge>
                  </div>
                  <p className="text-sm font-medium text-red-800 mb-2 pl-2 bg-white/50 p-2 rounded">{abs.reason}</p>
                  {abs.routeInfo && <p className="text-xs text-red-900 font-bold bg-white w-fit px-2 py-1 rounded border border-red-200 ml-2">路線: {abs.routeInfo}</p>}
                  <p className="text-xs text-gray-600 font-medium mt-2 text-right">{abs.date} {abs.createdAt} 受信</p>
                </li>
              ))}
              {DUMMY_ABSENCES.length === 0 && (
                <li className="text-sm text-gray-500 text-center py-4">現在連絡はありません。</li>
              )}
            </ul>
          </Card>

          <Card className="border-indigo-200 bg-gradient-to-b from-white to-indigo-50/30">
            <h3 className="font-bold text-indigo-900 flex items-center gap-2 mb-3 border-b border-indigo-200 pb-2 text-lg">
              <Bot size={20} className="text-indigo-600"/> スタッフからのAI質問分析
            </h3>
            
            {questionCount > 0 ? (
              <div className="space-y-4">
                <div className="flex justify-between items-end bg-white p-3 rounded border border-indigo-100 shadow-sm">
                  <div className="text-xs font-bold text-gray-600">累計質問回数</div>
                  <div className="text-2xl font-black text-indigo-700">{questionCount}<span className="text-sm text-gray-500 ml-1">回</span></div>
                </div>

                <div>
                  <div className="text-xs font-bold text-gray-700 mb-2">頻出キワード (お客様の要望傾向)</div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="bg-orange-100 text-orange-800 border border-orange-200 px-2 py-1 rounded text-xs font-bold">トイレ・設備 (42%)</span>
                    <span className="bg-blue-100 text-blue-800 border border-blue-200 px-2 py-1 rounded text-xs font-bold">雨天対応 (25%)</span>
                    <span className="bg-gray-100 text-gray-700 border border-gray-200 px-2 py-1 rounded text-xs font-bold">サイズ・メニュー (15%)</span>
                    <span className="bg-gray-100 text-gray-700 border border-gray-200 px-2 py-1 rounded text-xs font-bold">アクセス (10%)</span>
                  </div>
                </div>

                <div className="bg-indigo-100/50 p-3 rounded-lg border border-indigo-200 relative">
                  <div className="absolute top-3 right-3 text-indigo-300"><Sparkles size={20}/></div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-indigo-900 mb-2">
                    <AlertTriangle size={16} className="text-yellow-600"/> AIからの現場改善インサイト
                  </div>
                  <p className="text-xs leading-relaxed text-indigo-900 font-medium">
                    「トイレの場所」に関する質問が最も多く寄せられています。入口付近や各交差点に<strong>案内サイン（矢印POP）を増設</strong>するか、列整理スタッフへの<strong>事前共有を強化</strong>することを推奨します。
                  </p>
                </div>
                
                <div className="text-right">
                  <Button variant="outline" size="sm" className="text-xs py-1.5 px-3 bg-white">
                    <MessageCircle size={14} className="mr-1 inline" /> 質問ログの詳細を見る
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-gray-500">
                <MessageCircle size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-sm font-bold">まだ質問データがありません</p>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* 募集中のシフト一覧を追加 */}
      <Card className="mt-6">
        <h3 className="font-bold text-gray-800 text-lg mb-4 border-b border-gray-200 pb-2 flex items-center gap-2">
          <CalendarCheck size={20} className="text-indigo-600" />
          募集中のシフト（イベント・事務所作業）一覧
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-gray-100 text-gray-600 text-sm border-b-2 border-gray-300">
                <th className="p-3 border-b">種別</th>
                <th className="p-3 border-b">タイトル / イベント名</th>
                <th className="p-3 border-b">日程</th>
                <th className="p-3 border-b">場所 / アクセス</th>
              </tr>
            </thead>
            <tbody>
              {events && events.length > 0 ? events.map((ev: EventData) => (
                <tr key={ev.id} className="border-b hover:bg-gray-50 text-sm transition-colors">
                  <td className="p-3">
                    <Badge color={ev.eventType === 'OFFICE' ? 'gray' : 'blue'}>
                      {ev.eventType === 'OFFICE' ? '事務所作業' : 'イベント'}
                    </Badge>
                  </td>
                  <td className="p-3 font-bold text-gray-900">{ev.name}</td>
                  <td className="p-3 font-mono text-gray-700">
                    {ev.dates.length > 0 
                      ? `${ev.dates[0]} ${ev.dates.length > 1 ? `〜 ${ev.dates[ev.dates.length - 1]}` : ''}` 
                      : '未設定'}
                  </td>
                  <td className="p-3 text-gray-600 truncate max-w-[200px]" title={ev.accessInfo || ''}>
                    {ev.accessInfo || '未設定'}
                  </td>
                </tr>
              )) : (
                <tr>
                   <td colSpan={4} className="text-center p-6 text-gray-500 font-bold">現在募集中のシフトはありません。</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal isOpen={showMobileAttendance} onClose={() => setShowMobileAttendance(false)} title="朝礼用出欠表・打刻" fullScreen={true}>
        <div className="max-w-md mx-auto bg-gray-100 min-h-full pb-20 font-sans shadow-2xl border-x border-gray-300">
          <div className="bg-indigo-700 text-white p-6 rounded-b-2xl shadow-lg mb-6 text-center">
            <p className="text-sm font-bold opacity-90 mb-1">{new Date().toLocaleDateString('ja-JP')} 予定</p>
            <h2 className="text-2xl font-black tracking-wide">{activeEvent?.name || 'イベント未設定'}</h2>
            <div className="flex justify-center gap-4 mt-5">
              <div className="bg-indigo-900/50 px-5 py-3 rounded-xl border border-indigo-400/30 shadow-inner">
                <span className="block text-xs font-bold opacity-90 mb-1">予定</span>
                <span className="font-black text-2xl">{activeStaff.length}名</span>
              </div>
              <div className="bg-indigo-900/50 px-5 py-3 rounded-xl border border-indigo-400/30 shadow-inner">
                <span className="block text-xs font-bold opacity-90 mb-1">出勤済</span>
                <span className="font-black text-2xl">0名</span>
              </div>
            </div>
          </div>

          <div className="space-y-3 px-4">
            {activeStaff.length === 0 ? (
              <div className="text-center p-8 bg-white rounded-lg border border-dashed border-gray-300 text-gray-500">
                出勤予定のスタッフがいません。
              </div>
            ) : (
              activeStaff.map((staff: User, idx: number) => {
                const hasAbsence = false;
                const isClockedIn = false; 
                
                return (
                  <div key={staff.id} className={`bg-white p-4 rounded-xl shadow-sm border flex flex-col gap-3 relative overflow-hidden ${hasAbsence ? 'border-red-400 bg-red-50' : 'border-gray-200'}`}>
                    <div className={`absolute left-0 top-0 bottom-0 w-2 ${hasAbsence ? 'bg-red-500' : isClockedIn ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                    <div className="flex justify-between items-center pl-3">
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-lg text-gray-900">{staff.name}</span>
                        {hasAbsence ? (
                          <Badge color="red">遅延連絡あり</Badge>
                        ) : isClockedIn ? (
                          <Badge color="green">出勤済</Badge>
                        ) : (
                          <Badge color="gray">未出勤</Badge>
                        )}
                      </div>
                      <span className="text-xs font-bold text-gray-700 font-mono bg-gray-100 px-2 py-1 rounded border border-gray-200">未設定</span>
                    </div>
                    
                    {hasAbsence && (
                      <div className="pl-3 text-xs font-bold text-red-800 bg-red-100 p-2 rounded border border-red-200 ml-3 w-fit">
                        理由: 電車遅延のため (山手線)
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-gray-200 pl-3">
                      <div className="flex items-center gap-2 w-[55%]">
                        <span className="text-[11px] font-bold text-gray-600 whitespace-nowrap bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">配置</span>
                        <select className="text-xs border border-gray-300 bg-white rounded font-bold text-indigo-800 outline-none flex-1 focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-sm w-full truncate py-1.5 px-2">
                          {availableBooths.map((b: any) => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="flex gap-2 w-[45%] justify-end">
                        <Button size="sm" variant="outline" className={`py-1.5 px-2.5 text-xs font-bold flex items-center gap-1 shadow-sm border-2 ${isClockedIn ? 'bg-gray-100 border-gray-300 text-gray-500 opacity-60' : 'border-indigo-600 text-indigo-700 bg-white hover:bg-indigo-50'}`} disabled={isClockedIn} onClick={() => handleMobileClockIn(staff.name)}>
                          <Play size={14} className={isClockedIn ? '' : 'fill-current'}/> 出勤
                        </Button>
                        <Button size="sm" variant="outline" className={`py-1.5 px-2.5 text-xs font-bold shadow-sm border-2 ${!isClockedIn ? 'bg-gray-100 border-gray-300 text-gray-500 opacity-60' : 'border-red-600 text-red-700 bg-white hover:bg-red-50'}`} disabled={!isClockedIn} onClick={() => handleMobileClockOut(staff.name)}>
                          <Square size={14} className={!isClockedIn ? '' : 'fill-current'}/> 退勤
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>

      <Modal isOpen={showRecruitModal} onClose={() => setShowRecruitModal(false)} title="急募・不足案内の送信">
        <div className="space-y-4">
          <p className="text-sm font-medium text-gray-700">スタッフのアプリ内ホーム画面に不足案内を表示し、プッシュ通知を送ります。</p>
          <div className="bg-red-50 p-4 rounded-lg border border-red-200 shadow-sm">
            <label className="block text-sm font-bold text-red-900 mb-2">通知メッセージ *</label>
            <textarea 
              className="w-full border border-red-300 rounded p-3 text-gray-900 bg-white focus:ring-2 focus:ring-red-500 outline-none min-h-[100px] font-medium"
              placeholder="例: 10月3日の遅番が2名足りません！入れる方はシフト追加お願いします！"
              defaultValue="〇月〇日の〇〇が〇名足りません。入れる方は至急ご提出ください！"
            />
          </div>
          <Button className="w-full flex justify-center items-center gap-2 py-3 text-lg font-bold bg-red-600 hover:bg-red-700" onClick={handleSendUrgentRecruit}>
            <Megaphone size={20} /> 全スタッフへ送信する
          </Button>
        </div>
      </Modal>

    </div>
  );
}

function StatCard({ icon, title, value, color }: { icon: React.ReactNode, title: string, value: string, color: string }) {
  return (
    <Card className="flex items-center gap-4 border border-gray-200">
      <div className={`p-4 rounded-xl text-white shadow-md ${color}`}>
        {icon}
      </div>
      <div>
        <h3 className="text-xs font-bold text-gray-600 mb-1">{title}</h3>
        <p className="text-2xl font-black text-gray-900">{value}</p>
      </div>
    </Card>
  );
}
