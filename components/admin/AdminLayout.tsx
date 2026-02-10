import React, { useState } from 'react';
import AdminDashboard from './AdminDashboard';
import ShiftManager from './ShiftManager';
import PayrollManager from './PayrollManager';
import EventManager from './EventManager';
import AttendanceManager from './AttendanceManager';
import StaffListManager from './StaffListManager';
import { Modal, Input, Button } from '../ui/common';
import { LayoutDashboard, CalendarDays, FileSpreadsheet, LogOut, Settings, Menu, X, Clock, Users, Key } from 'lucide-react';

export default function AdminLayout({ user, events, setEvents, onLogout, customUsers, attendances, setAttendances, onApproveUser, onDeleteUser, onAddUser, onUpdateOtherUser }: any) {
  const [tab, setTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleNavClick = (newTab: string) => {
    setTab(newTab);
    setIsMobileMenuOpen(false);
  };

  const handlePasswordChange = () => {
    if (newPassword.length < 8) {
      setPasswordError('パスワードは8文字以上で設定してください。');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('確認用パスワードと一致しません。');
      return;
    }
    
    onUpdateOtherUser(user.id, { password: newPassword });
    alert('パスワードを変更しました。次回から新しいパスワードでログインしてください。');
    
    setShowPasswordModal(false);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
  };

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden font-sans relative">
      <div className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center fixed top-0 left-0 right-0 z-40 shadow-md">
        <div className="font-bold text-lg tracking-wider">BFCイベントアプリ <span className="text-xs text-indigo-400 font-normal">Admin</span></div>
        <button onClick={() => setIsMobileMenuOpen(true)} className="p-1 hover:bg-slate-800 rounded">
          <Menu size={24} />
        </button>
      </div>

      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-300 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
         <div className="p-4 flex justify-between items-center border-b border-slate-800 md:p-6 md:block">
           <div>
             <div className="text-xl font-bold text-white tracking-wider">
               BFCイベントアプリ
             </div>
             <span className="hidden md:block text-xs font-normal text-indigo-400 mt-1">Admin Console</span>
           </div>
           <button className="md:hidden text-gray-400 hover:text-white p-1" onClick={() => setIsMobileMenuOpen(false)}>
             <X size={24} />
           </button>
         </div>
         
         <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
            <NavItem icon={<LayoutDashboard size={20} />} label="ダッシュボード" isActive={tab==='dashboard'} onClick={()=>handleNavClick('dashboard')} />
            <NavItem icon={<CalendarDays size={20} />} label="シフト・配置 (AI)" isActive={tab==='shift'} onClick={()=>handleNavClick('shift')} />
            <NavItem icon={<Clock size={20} />} label="勤怠・打刻管理" isActive={tab==='attendance'} onClick={()=>handleNavClick('attendance')} />
            <NavItem icon={<Users size={20} />} label="スタッフ・管理者管理" isActive={tab==='staffs'} onClick={()=>handleNavClick('staffs')} />
            <NavItem icon={<Settings size={20} />} label="イベント・募集設定" isActive={tab==='events'} onClick={()=>handleNavClick('events')} />
            <NavItem icon={<FileSpreadsheet size={20} />} label="給与・経理・帳票" isActive={tab==='payroll'} onClick={()=>handleNavClick('payroll')} />
         </nav>

         <div className="p-4 border-t border-slate-800">
           <div className="flex items-center gap-3 mb-4 px-2">
             <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold flex-shrink-0">
               管
             </div>
             <div className="truncate">
               <p className="text-sm font-bold text-white truncate">{user.name}</p>
               <p className="text-xs opacity-70">{user.isSuperAdmin ? '特権管理者' : '一般管理者'}</p>
             </div>
           </div>
           <button onClick={() => setShowPasswordModal(true)} className="w-full flex items-center gap-2 px-2 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors mb-1">
             <Key size={16} /> パスワード変更
           </button>
           <button onClick={onLogout} className="w-full flex items-center gap-2 px-2 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-slate-800 rounded transition-colors">
             <LogOut size={16} /> ログアウト
           </button>
         </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-4 pt-20 md:p-8 md:pt-8 bg-gray-50 w-full">
         {tab === 'dashboard' && <AdminDashboard user={user} events={events} customUsers={customUsers} />}
         {tab === 'shift' && <ShiftManager user={user} events={events} customUsers={customUsers} />}
         {tab === 'attendance' && <AttendanceManager attendances={attendances} setAttendances={setAttendances} />}
         {tab === 'staffs' && <StaffListManager user={user} customUsers={customUsers} onApproveUser={onApproveUser} onDeleteUser={onDeleteUser} onAddUser={onAddUser} onUpdateOtherUser={onUpdateOtherUser} />}
         {tab === 'events' && <EventManager user={user} events={events} setEvents={setEvents} />}
         {tab === 'payroll' && <PayrollManager customUsers={customUsers} />}
      </main>

      <Modal isOpen={showPasswordModal} onClose={() => { setShowPasswordModal(false); setPasswordError(''); }} title="パスワードの変更">
        <div className="space-y-4 font-sans">
          <div className="bg-blue-50 text-blue-800 p-3 rounded text-sm font-bold border border-blue-200 mb-4">
            自分自身のログインパスワードを変更します。
          </div>
          <Input label="新しいパスワード *" type="password" placeholder="8文字以上の英数字" value={newPassword} onChange={(e: any) => { setNewPassword(e.target.value); setPasswordError(''); }} />
          <Input label="新しいパスワード (確認用) *" type="password" placeholder="もう一度入力してください" value={confirmPassword} onChange={(e: any) => { setConfirmPassword(e.target.value); setPasswordError(''); }} error={passwordError} />
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
            <Button variant="secondary" onClick={() => setShowPasswordModal(false)}>キャンセル</Button>
            <Button onClick={handlePasswordChange} className="font-bold shadow-md">変更する</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function NavItem({ icon, label, isActive, onClick }: any) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-indigo-600 text-white font-medium shadow-lg' : 'hover:bg-slate-800 hover:text-white'}`}>
      {icon}
      <span>{label}</span>
    </button>
  );
}
