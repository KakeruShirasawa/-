import React, { useState } from 'react';
import StaffHome from './StaffHome';
import StaffShift from './StaffShift';
import StaffAttendance from './StaffAttendance';
import StaffPayslip from './StaffPayslip';
import StaffManual from './StaffManual';
import StaffMembers from './StaffMembers';
import StaffProfile from './StaffProfile';
import { Modal, Input, Button } from '../ui/common';
import { Home, Calendar, User, LogOut, FileText, BookOpen, Clock, Users, ShieldAlert, Key } from 'lucide-react';
import { AttendanceRecord } from '../../types';

export default function StaffLayout({ user, events, manualEvents, attendances, setAttendances, onLogout, onUpdateUser, onSubmitShift, onAddChatLog }: any) {
  const [tab, setTab] = useState('home');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleForcePasswordChange = () => {
    if (newPassword.length < 8) {
      setPasswordError('パスワードは8文字以上で設定してください。');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('確認用パスワードと一致しません。');
      return;
    }
    onUpdateUser({ password: newPassword, forcePasswordChange: false });
    alert('パスワードを変更しました。アプリをご利用いただけます。');
  };

  // スタッフによるGPS連携・自己打刻処理
  const handleClockAction = (type: 'IN' | 'OUT', recordId: string) => {
    const now = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    setAttendances((prev: AttendanceRecord[]) => prev.map(a => {
      if (a.id === recordId) {
        if (type === 'IN') return { ...a, clockIn: now, status: 'PENDING' };
        if (type === 'OUT') return { ...a, clockOut: now, status: 'SUBMITTED' };
      }
      return a;
    }));
  };

  return (
    <div className="max-w-md mx-auto bg-gray-50 h-screen flex flex-col relative shadow-xl overflow-hidden">
      <Modal isOpen={user.forcePasswordChange} onClose={() => {}} title="パスワードの初期設定">
        <div className="space-y-4">
          <div className="bg-yellow-50 text-yellow-800 p-4 rounded-lg text-sm font-bold flex items-start gap-2 border border-yellow-200">
            <ShieldAlert size={20} className="mt-0.5 flex-shrink-0" />
            <p>セキュリティ保護のため、初期パスワードからの変更をお願いします。新しいパスワードを設定してください。</p>
          </div>
          <Input label="新しいパスワード *" type="password" placeholder="8文字以上の英数字" value={newPassword} onChange={(e: any) => setNewPassword(e.target.value)} />
          <Input label="新しいパスワード (確認用) *" type="password" placeholder="もう一度入力してください" value={confirmPassword} onChange={(e: any) => setConfirmPassword(e.target.value)} error={passwordError} />
          <Button className="w-full mt-4 py-4 text-lg font-bold shadow-md" onClick={handleForcePasswordChange}>
            パスワードを設定して開始する
          </Button>
        </div>
      </Modal>

      <header className="bg-indigo-600 text-white p-4 flex justify-between items-center z-10 shadow-md">
         <div>
           <h1 className="font-bold tracking-tight text-lg">BFCイベントアプリ</h1>
           <div className="flex items-center gap-2 mt-0.5">
             <p className="text-xs opacity-90">{user.name} さん</p>
             {user.isLeader && <span className="text-[10px] bg-yellow-400 text-indigo-900 px-1.5 py-0.5 rounded font-bold">Leader</span>}
           </div>
         </div>
         <button onClick={onLogout} className="p-2.5 bg-indigo-700 rounded-full hover:bg-indigo-800 transition-colors shadow-inner" title="ログアウト">
            <LogOut size={18} />
         </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 pb-24">
         {tab === 'home' && <StaffHome user={user} events={events} attendances={attendances} onClockAction={handleClockAction} onGoToAttendance={()=>setTab('attendance')} />}
         {tab === 'shift' && <StaffShift user={user} events={events} manualEvents={manualEvents} onGoToProfile={() => setTab('profile')} onSubmitShift={onSubmitShift} />}
         {tab === 'attendance' && <StaffAttendance attendances={attendances} user={user} />}
         {tab === 'manual' && <StaffManual events={manualEvents} onAddChatLog={onAddChatLog} />}
         {tab === 'members' && <StaffMembers events={manualEvents} />}
         {tab === 'payslip' && <StaffPayslip events={events} />}
         {tab === 'profile' && <StaffProfile user={user} onUpdateUser={onUpdateUser} />}
      </main>

      <nav className="absolute bottom-0 w-full bg-white border-t flex overflow-x-auto p-2 pb-6 z-10 shadow-[0_-10px_20px_rgba(0,0,0,0.05)] scrollbar-hide">
         <div className="flex justify-start min-w-max w-full px-1 gap-1">
           <NavItem icon={<Home size={22} />} label="ホーム" isActive={tab==='home'} onClick={() => setTab('home')} />
           <NavItem icon={<Calendar size={22} />} label="シフト" isActive={tab==='shift'} onClick={() => setTab('shift')} />
           <NavItem icon={<Clock size={22} />} label="打刻・予定" isActive={tab==='attendance'} onClick={() => setTab('attendance')} />
           <NavItem icon={<BookOpen size={22} />} label="マニュアル" isActive={tab==='manual'} onClick={() => setTab('manual')} />
           {user.isLeader && (
             <NavItem icon={<Users size={22} />} label="メンバー" isActive={tab==='members'} onClick={() => setTab('members')} />
           )}
           <NavItem icon={<FileText size={22} />} label="明細" isActive={tab==='payslip'} onClick={() => setTab('payslip')} />
           <NavItem icon={<User size={22} />} label="設定" isActive={tab==='profile'} onClick={() => setTab('profile')} />
         </div>
      </nav>
    </div>
  );
}

function NavItem({ icon, label, isActive, onClick }: any) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center w-[4.8rem] pt-2 pb-1.5 rounded-xl transition-all flex-shrink-0 ${isActive ? 'text-indigo-600 font-bold bg-indigo-50' : 'text-gray-400 hover:bg-gray-50'}`}>
      <div className={isActive ? 'mb-1 transform scale-110 transition-transform' : 'mb-1 transition-transform'}>
        {icon}
      </div>
      <span style={{ fontSize: '0.65rem' }} className="whitespace-nowrap tracking-wider">{label}</span>
    </button>
  );
}
