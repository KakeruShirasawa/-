import React, { useState } from 'react';
import { User, Role, Department } from '../types';
import { Card, Input, Button, Select } from './ui/common';
import { DUMMY_STAFF } from '../constants';
import { Mail, Key, CheckCircle } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [regEmail, setRegEmail] = useState('');
  const [authCode, setAuthCode] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDepartment, setRegDepartment] = useState<Department>('OPERATION');
  
  const [message, setMessage] = useState('');

  const handleAdminLogin = (type: 'ALL' | 'OPERATION' | 'FOOD') => {
    onLogin({
      id: 'a1',
      code: 'ADMIN999',
      role: Role.ADMIN,
      adminType: type,
      name: `管理者(${type === 'ALL' ? '全体' : type === 'OPERATION' ? '運営' : '飲食'})`,
      nameKana: 'カンリシャ',
      experience: [],
      hourlyRate: 0,
      leaderAllowance: 0,
    });
  };

  const handleStaffLogin = () => {
    onLogin(DUMMY_STAFF[0]); 
  };

  const handleResetPassword = () => {
    setMessage('パスワードリセットのリンクを登録されたメールアドレスに送信しました。');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSendCode = () => {
    if (!regEmail) return;
    setMessage('認証コードをメールで送信しました。');
    setRegStep(2);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleVerifyCode = () => {
    if (authCode.length < 4) return;
    setRegStep(3);
  };

  const handleRegisterComplete = () => {
    onLogin({
      id: `s_${Date.now()}`,
      code: `NEW${Math.floor(Math.random() * 1000)}`,
      role: Role.STAFF,
      department: regDepartment,
      isLeader: false,
      name: '',
      nameKana: '',
      experience: [],
      hourlyRate: 1100,
      leaderAllowance: 0,
      isProfileComplete: false,
      hasAgreedToTerms: false, // 規約未同意の状態で生成
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <Card className="w-full max-w-md p-8 shadow-xl">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-indigo-600 mb-2">BFCイベントアプリ</h1>
          <p className="text-gray-500 text-sm">イベントスタッフ一元管理システム</p>
        </div>

        {message && (
          <div className="bg-green-100 text-green-800 p-3 rounded mb-4 text-sm text-center">
            {message}
          </div>
        )}

        <div className="flex border-b mb-6">
          <button 
            className={`flex-1 py-2 font-bold text-center transition-colors ${tab === 'login' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
            onClick={() => { setTab('login'); setMessage(''); }}
          >ログイン</button>
          <button 
            className={`flex-1 py-2 font-bold text-center transition-colors ${tab === 'register' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
            onClick={() => { setTab('register'); setMessage(''); setRegStep(1); }}
          >新規登録</button>
        </div>

        {tab === 'login' && (
          <form onSubmit={(e) => e.preventDefault()}>
            <Input 
              label="メールアドレス / 社員コード" 
              placeholder="入力してください"
              value={email}
              onChange={(e: any) => setEmail(e.target.value)}
            />
            <Input 
              label="パスワード" 
              type="password" 
              placeholder="入力してください"
              value={password}
              onChange={(e: any) => setPassword(e.target.value)}
            />
            
            <Button className="w-full mt-4 py-3 text-lg" onClick={handleStaffLogin}>
              ログイン
            </Button>
            
            <div className="text-right mt-3">
              <button 
                type="button" 
                onClick={handleResetPassword}
                className="text-xs text-indigo-600 hover:underline"
              >
                パスワードを忘れた方はこちら
              </button>
            </div>
          </form>
        )}

        {tab === 'register' && (
          <div className="space-y-4">
            {regStep === 1 && (
              <div className="animate-fade-in">
                <p className="text-sm text-gray-600 mb-4 text-center">希望する部門とメールアドレスを入力してください。</p>
                
                <Select
                  label="希望部門 *"
                  value={regDepartment}
                  onChange={(e: any) => setRegDepartment(e.target.value)}
                  options={[
                    { value: 'OPERATION', label: '運営' },
                    { value: 'FOOD_ABE', label: '飲食 (安部ブース)' },
                    { value: 'FOOD_SAKURAI', label: '飲食 (櫻井ブース)' },
                  ]}
                />

                <Input 
                  label="メールアドレス *" 
                  type="email"
                  placeholder="example@mail.com"
                  value={regEmail}
                  onChange={(e: any) => setRegEmail(e.target.value)}
                />
                <Button className="w-full flex items-center justify-center gap-2 mt-4" onClick={handleSendCode}>
                  <Mail size={18} /> 認証コードを送信する
                </Button>
              </div>
            )}
            
            {regStep === 2 && (
              <div className="animate-fade-in">
                <p className="text-sm text-gray-600 mb-4 text-center">メールに届いた4桁の認証コードを入力してください。</p>
                <div className="text-center mb-4 font-bold text-indigo-700 bg-indigo-50 py-2 rounded">{regEmail}</div>
                <Input 
                  label="認証コード (デモ: 任意の数字)" 
                  placeholder="1234"
                  maxLength={4}
                  className="text-center text-2xl tracking-[0.5em] font-mono py-3"
                  value={authCode}
                  onChange={(e: any) => setAuthCode(e.target.value)}
                />
                <Button className="w-full flex items-center justify-center gap-2 mt-2" onClick={handleVerifyCode}>
                  <Key size={18} /> 認証する
                </Button>
                <button className="text-xs text-indigo-600 underline mt-4 block text-center w-full" onClick={() => setRegStep(1)}>メールアドレスを変更する</button>
              </div>
            )}

            {regStep === 3 && (
              <div className="animate-fade-in">
                <div className="flex flex-col items-center justify-center mb-6 text-green-600">
                  <CheckCircle size={56} className="mb-2" />
                  <p className="font-bold text-lg">メール認証完了</p>
                </div>
                <Input 
                  label="ログイン用パスワードの設定" 
                  type="password"
                  placeholder="8文字以上の英数字"
                  value={regPassword}
                  onChange={(e: any) => setRegPassword(e.target.value)}
                />
                <Button className="w-full mt-4 py-3" onClick={handleRegisterComplete}>
                  登録を完了して利用開始
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="mt-10 pt-6 border-t border-gray-200">
          <p className="text-xs text-gray-500 mb-3 text-center">デモ用ショートカットログイン</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="text-xs py-1.5" onClick={() => handleAdminLogin('ALL')}>管理者(全体)</Button>
            <Button variant="outline" className="text-xs py-1.5" onClick={() => handleAdminLogin('OPERATION')}>管理者(運営)</Button>
            <Button variant="outline" className="text-xs py-1.5" onClick={() => handleAdminLogin('FOOD')}>管理者(飲食)</Button>
            <Button variant="outline" className="text-xs py-1.5" onClick={handleStaffLogin}>スタッフ(リーダー・山田)</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}