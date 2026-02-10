import React, { useState } from 'react';
import StaffHome from './StaffHome';
import StaffShift from './StaffShift';
import StaffAttendance from './StaffAttendance';
import StaffPayslip from './StaffPayslip';
import StaffManual from './StaffManual';
import StaffMembers from './StaffMembers';
import StaffProfile from './StaffProfile';
import { Home, Calendar, User, LogOut, FileText, BookOpen, Clock, Users } from 'lucide-react';

export default function StaffLayout({ user, events, manualEvents, onLogout, onUpdateUser, onSubmitShift, onAddChatLog }: any) {
  const [tab, setTab] = useState('home');

  return (
    <div className="max-w-md mx-auto bg-gray-50 h-screen flex flex-col relative shadow-xl overflow-hidden">
      <header className="bg-indigo-600 text-white p-4 flex justify-between items-center z-10 shadow-md">
         <div>
           <h1 className="font-bold tracking-tight">BFCイベントアプリ</h1>
           <div className="flex items-center gap-2">
             <p className="text-xs opacity-80">{user.name} さん</p>
             {user.isLeader && <span className="text-[10px] bg-yellow-400 text-indigo-900 px-1.5 py-0.5 rounded font-bold">Leader</span>}
           </div>
         </div>
         <button onClick={onLogout} className="p-2 bg-indigo-700 rounded-full hover:bg-indigo-800 transition-colors">
            <LogOut size={18} />
         </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 pb-24">
         {tab === 'home' && <StaffHome user={user} events={events} />}
         {tab === 'shift' && <StaffShift user={user} events={events} manualEvents={manualEvents} onGoToProfile={() => setTab('profile')} onSubmitShift={onSubmitShift} />}
         {tab === 'attendance' && <StaffAttendance />}
         {tab === 'manual' && <StaffManual events={manualEvents} onAddChatLog={onAddChatLog} />}
         {tab === 'members' && <StaffMembers events={manualEvents} />}
         {tab === 'payslip' && <StaffPayslip events={events} />}
         {tab === 'profile' && <StaffProfile user={user} onUpdateUser={onUpdateUser} />}
      </main>

      {/* スクロール可能なナビゲーション (タブが多い場合用) */}
      <nav className="absolute bottom-0 w-full bg-white border-t flex overflow-x-auto p-2 pb-6 z-10 shadow-[0_-5px_15px_rgba(0,0,0,0.05)] scrollbar-hide">
         <div className="flex justify-around min-w-max w-full px-2 gap-2">
           <NavItem icon={<Home size={22} />} label="ホーム" isActive={tab==='home'} onClick={() => setTab('home')} />
           <NavItem icon={<Calendar size={22} />} label="シフト" isActive={tab==='shift'} onClick={() => setTab('shift')} />
           <NavItem icon={<Clock size={22} />} label="勤怠・予定" isActive={tab==='attendance'} onClick={() => setTab('attendance')} />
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
    <button onClick={onClick} className={`flex flex-col items-center w-[4.5rem] pt-2 pb-1 rounded-lg transition-colors flex-shrink-0 ${isActive ? 'text-indigo-600 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}>
      <div className={isActive ? 'bg-indigo-100 p-1.5 rounded-full mb-1' : 'mb-1'}>
        {icon}
      </div>
      <span style={{ fontSize: '0.65rem' }} className="whitespace-nowrap">{label}</span>
    </button>
  );
}