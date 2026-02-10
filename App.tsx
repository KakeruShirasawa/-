import React, { useState, useEffect } from 'react';
import { User, Role, EventData, AttendanceRecord } from './types';
import { INITIAL_EVENTS, INITIAL_ADMIN, TEST_ADMIN, PRE_REGISTERED_STAFF, DUMMY_ATTENDANCES } from './constants';
import Login from './components/Login';
import AdminLayout from './components/admin/AdminLayout';
import StaffLayout from './components/staff/StaffLayout';
import TermsAgreement from './components/TermsAgreement';
import { RefreshCw } from 'lucide-react';

export default function App() {
  const [customUsers, setCustomUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('bfc_custom_users');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [INITIAL_ADMIN, TEST_ADMIN, ...PRE_REGISTERED_STAFF];
  });

  const [events, setEvents] = useState<EventData[]>(() => {
    const saved = localStorage.getItem('bfc_events');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return INITIAL_EVENTS;
  });

  const [submittedEventIds, setSubmittedEventIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('bfc_submitted_events');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return []; // テスト用に初期化
  });

  // 全体で共有する勤怠データ（打刻等）
  const [attendances, setAttendances] = useState<AttendanceRecord[]>(() => {
    const saved = localStorage.getItem('bfc_attendances');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return DUMMY_ATTENDANCES;
  });

  const [user, setUser] = useState<User | null>(null);

  useEffect(() => { localStorage.setItem('bfc_custom_users', JSON.stringify(customUsers)); }, [customUsers]);
  useEffect(() => { localStorage.setItem('bfc_events', JSON.stringify(events)); }, [events]);
  useEffect(() => { localStorage.setItem('bfc_submitted_events', JSON.stringify(submittedEventIds)); }, [submittedEventIds]);
  useEffect(() => { localStorage.setItem('bfc_attendances', JSON.stringify(attendances)); }, [attendances]);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'bfc_custom_users' && e.newValue) setCustomUsers(JSON.parse(e.newValue));
      if (e.key === 'bfc_events' && e.newValue) setEvents(JSON.parse(e.newValue));
      if (e.key === 'bfc_submitted_events' && e.newValue) setSubmittedEventIds(JSON.parse(e.newValue));
      if (e.key === 'bfc_attendances' && e.newValue) setAttendances(JSON.parse(e.newValue));
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleForceRefresh = () => { window.location.reload(); };

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    if (loggedInUser.role === Role.STAFF && loggedInUser.isProfileComplete && events.length > 0) {
      const firstEventId = events[0].id;
      if (!submittedEventIds.includes(firstEventId)) {
        setSubmittedEventIds([...submittedEventIds, firstEventId]);
      }
    }
  };

  const handleLogout = () => {
    setUser(null);
  };

  const handleAddUser = (newUser: User) => {
    setCustomUsers([...customUsers, newUser]);
  };

  const handleApproveUser = (userId: string) => {
    setCustomUsers(customUsers.map(u => u.id === userId ? { ...u, isApproved: true } : u));
  };

  const handleDeleteUser = (userId: string) => {
    setCustomUsers(customUsers.filter(u => u.id !== userId));
  };

  const handleResetPassword = (email: string, newPw: string): boolean => {
    let found = false;
    const newUsers = customUsers.map(u => {
      if (u.email === email && u.role === Role.STAFF) {
        found = true;
        return { ...u, password: newPw, forcePasswordChange: true };
      }
      return u;
    });
    if (found) setCustomUsers(newUsers);
    return found;
  };

  const handleUpdateUser = (updatedUser: Partial<User>) => {
    if (user) {
      const newUserData = { ...user, ...updatedUser };
      setUser(newUserData);
      setCustomUsers(customUsers.map(u => u.id === user.id ? newUserData : u));
    }
  };

  const handleUpdateOtherUser = (userId: string, updates: Partial<User>) => {
    setCustomUsers(customUsers.map(u => u.id === userId ? { ...u, ...updates } : u));
    if (user && user.id === userId) setUser({ ...user, ...updates });
  };

  const handleSubmitShift = (eventId: string, dates: string[], timePrefs: any, transportFee: number, nearestStations: string[]) => {
    // 応募済みイベントに追加
    if (!submittedEventIds.includes(eventId)) {
      setSubmittedEventIds([...submittedEventIds, eventId]);
    }

    if (user) {
      // スタッフの交通費などの情報を更新
      handleUpdateUser({ transportFee, nearestStations });

      const event = events.find(e => e.id === eventId);
      if (event) {
        // 選ばれた日付ごとに予定（AttendanceRecord）を作成する
        const newAttendances: AttendanceRecord[] = dates.map(date => {
          const pref = timePrefs[date];
          let start = '10:00';
          let end = '18:00';

          if (pref) {
            if (pref.type === 'custom') {
              start = pref.start || '10:00';
              end = pref.end || '18:00';
            } else if (pref.type === 'base' && pref.baseId) {
              if (pref.baseId.startsWith('office_')) {
                const sched = event.schedules?.find(s => s.date === date);
                start = sched?.openTime || '10:00';
                end = sched?.closeTime || '18:00';
              } else {
                // 通常・搬入・搬出のベースシフトから探す
                const baseTime = (event.baseTimes || []).find(bt => bt.id === pref.baseId) 
                              || (event.setupBaseTimes || []).find(bt => bt.id === pref.baseId) 
                              || (event.teardownBaseTimes || []).find(bt => bt.id === pref.baseId);
                if (baseTime) {
                  start = baseTime.startTime;
                  end = baseTime.endTime;
                }
              }
            }
          }

          return {
            id: `att_${Date.now()}_${Math.random()}`,
            staffId: user.id,
            staffName: user.name,
            staffCode: user.code,
            staffKana: user.nameKana,
            eventId: event.id,
            eventName: event.name,
            date: date,
            scheduledStart: start,
            scheduledEnd: end,
            clockIn: null,
            clockOut: null,
            breakMinutes: 60,
            status: 'PENDING'
          };
        });

        // 既存の同じ日付の同じイベントの予定を一旦削除（上書きするため）
        const filteredAttendances = attendances.filter(a => !(a.staffId === user.id && a.eventId === eventId && dates.includes(a.date)));
        setAttendances([...filteredAttendances, ...newAttendances]);
      }
    }
  };

  const handleAddChatLog = (eventId: string, question: string) => {
    setEvents(prev => prev.map(e => e.id === eventId ? { ...e, chatLogs: [...(e.chatLogs || []), question] } : e));
  };

  const renderContent = () => {
    if (!user) {
      return <Login onLogin={handleLogin} onRegister={handleAddUser} onResetPassword={handleResetPassword} customUsers={customUsers} />;
    }

    if (user.role === Role.ADMIN) {
      return (
        <AdminLayout 
          user={user} 
          onLogout={handleLogout} 
          events={events} 
          setEvents={setEvents} 
          customUsers={customUsers} 
          attendances={attendances}
          setAttendances={setAttendances}
          onApproveUser={handleApproveUser} 
          onDeleteUser={handleDeleteUser}
          onAddUser={handleAddUser}
          onUpdateOtherUser={handleUpdateOtherUser}
        />
      );
    }

    if (user.role === Role.STAFF && !user.hasAgreedToTerms) {
      return <TermsAgreement onAgree={() => handleUpdateUser({ hasAgreedToTerms: true })} />;
    }

    const manualEvents = events.filter(e => submittedEventIds.includes(e.id));

    return (
      <StaffLayout 
        user={user} 
        onLogout={handleLogout} 
        onUpdateUser={handleUpdateUser} 
        events={events} 
        manualEvents={manualEvents}
        attendances={attendances}
        setAttendances={setAttendances}
        onSubmitShift={handleSubmitShift}
        onAddChatLog={handleAddChatLog}
      />
    );
  };

  return (
    <>
      {renderContent()}
      <button 
        onClick={handleForceRefresh}
        className="fixed bottom-24 md:bottom-6 right-4 z-[9999] bg-gray-900/80 backdrop-blur-sm text-white px-4 py-3 rounded-full shadow-2xl hover:bg-gray-800 transition-all flex items-center gap-2 font-bold text-sm border border-gray-600 hover:scale-105"
        title="最新のデータに同期・更新する"
      >
        <RefreshCw size={18} />
        更新
      </button>
    </>
  );
}
