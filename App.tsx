import React, { useState } from 'react';
import { User, Role, EventData } from './types';
import { INITIAL_EVENTS } from './constants';
import Login from './components/Login';
import AdminLayout from './components/admin/AdminLayout';
import StaffLayout from './components/staff/StaffLayout';
import TermsAgreement from './components/TermsAgreement';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [events, setEvents] = useState<EventData[]>(INITIAL_EVENTS);
  const [submittedEventIds, setSubmittedEventIds] = useState<string[]>([]); // 提出済みイベントの管理

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    // デモ用: 既存スタッフの場合は最初のイベントを提出済みとしておく
    if (loggedInUser.isProfileComplete) {
      setSubmittedEventIds([INITIAL_EVENTS[0].id]);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setSubmittedEventIds([]);
  };

  const handleUpdateUser = (updatedUser: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...updatedUser });
    }
  };

  const handleSubmitShift = (eventId: string) => {
    if (!submittedEventIds.includes(eventId)) {
      setSubmittedEventIds([...submittedEventIds, eventId]);
    }
  };

  // チャットボットへの質問をイベントのログに追加する
  const handleAddChatLog = (eventId: string, question: string) => {
    setEvents(prev => prev.map(e => {
      if (e.id === eventId) {
        return { ...e, chatLogs: [...(e.chatLogs || []), question] };
      }
      return e;
    }));
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  if (user.role === Role.ADMIN) {
    return <AdminLayout user={user} onLogout={handleLogout} events={events} setEvents={setEvents} />;
  }

  // スタッフ権限の場合、利用規約・就業規則の同意チェック
  if (user.role === Role.STAFF && !user.hasAgreedToTerms) {
    return <TermsAgreement onAgree={() => handleUpdateUser({ hasAgreedToTerms: true })} />;
  }

  // スタッフには、提出済みのイベントのみマニュアルとして見せる
  const manualEvents = events.filter(e => submittedEventIds.includes(e.id));

  return (
    <StaffLayout 
      user={user} 
      onLogout={handleLogout} 
      onUpdateUser={handleUpdateUser} 
      events={events} 
      manualEvents={manualEvents}
      onSubmitShift={handleSubmitShift}
      onAddChatLog={handleAddChatLog}
    />
  );
}