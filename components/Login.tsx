import React, { useState, useEffect } from 'react';
import { User, Role, Department } from '../types';
import { Card, Input, Button, Select, Modal } from './ui/common';
import { Shield, User as UserIcon, Clock, Mail, Key, CheckCircle, Copy, Info } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
  onRegister: (user: User) => void;
  onResetPassword: (email: string, newPw: string) => boolean;
  customUsers: User[];
}

export default function Login({ onLogin, onRegister, onResetPassword, customUsers }: LoginProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loginMode, setLoginMode] = useState<'staff' | 'admin'>('staff');

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  
  const [regSei, setRegSei] = useState('');
  const [regMei, setRegMei] = useState('');
  const [regSeiKana, setRegSeiKana] = useState('');
  const [regMeiKana, setRegMeiKana] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDepartment, setRegDepartment] = useState<Department>('OPERATION');
  
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetErrorMsg, setResetErrorMsg] = useState('');
  const [resetSuccessData, setResetSuccessData] = useState<{email: string, newPw: string} | null>(null);

  const [message, setMessage] = useState<React.ReactNode>('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const savedId = localStorage.getItem('bfc_saved_loginId');
    const savedPw = localStorage.getItem('bfc_saved_password');
    const savedMode = localStorage.getItem('bfc_saved_mode');
    if (savedId && savedPw) {
      setLoginId(savedId);
      setPassword(savedPw);
      setRememberMe(true);
      if (savedMode === 'admin') setLoginMode('admin');
    }
  }, []);

  const handleSetError = (msg: string) => {
    setErrorMsg(msg);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginId || !password) {
      handleSetError('ログインID(メール/電話番号)とパスワードを入力してください。');
      return;
    }
    setErrorMsg('');

    let foundUser: User | undefined;

    if (loginMode === 'admin') {
      foundUser = customUsers.find(u => u.role === Role.ADMIN && u.email === loginId && u.password === password);
    } else {
      foundUser = customUsers.find(u => 
        u.role === Role.STAFF && 
        (u.email === loginId || u.phone === loginId) && 
        u.password === password
      );
    }

    if (foundUser) {
      if (loginMode === 'staff' && !foundUser.isApproved) {
        handleSetError('あなたのアカウントは現在「管理者の承認待ち」です。管理者が承認するまでログインできません。');
        return;
      }

      if (rememberMe) {
        localStorage.setItem('bfc_saved_loginId', loginId);
        localStorage.setItem('bfc_saved_password', password);
        localStorage.setItem('bfc_saved_mode', loginMode);
      } else {
        localStorage.removeItem('bfc_saved_loginId');
        localStorage.removeItem('bfc_saved_password');
        localStorage.removeItem('bfc_saved_mode');
      }

      onLogin(foundUser);
    } else {
      handleSetError(loginMode === 'admin' ? '管理者IDまたはパスワードが間違っています。' : 'メールアドレス/電話番号またはパスワードが間違っています。');
    }
  };

  const handleResetPasswordClick = () => {
    setShowResetModal(true);
    setResetEmail('');
    setResetErrorMsg('');
    setResetSuccessData(null);
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      setResetErrorMsg('登録されているメールアドレスを入力してください。');
      return;
    }
    
    const newGeneratedPassword = `bfc${Math.floor(1000 + Math.random() * 9000)}`;
    const isSuccess = onResetPassword(resetEmail, newGeneratedPassword);
    
    if (isSuccess) {
      setResetSuccessData({ email: resetEmail, newPw: newGeneratedPassword });
      setResetErrorMsg('');
    } else {
      setResetErrorMsg('入力されたメールアドレスは登録されていません。');
    }
  };

  const copyToClipboard = () => {
    if (resetSuccessData) {
      navigator.clipboard.writeText(resetSuccessData.newPw);
      alert('パスワードをコピーしました。ログイン画面で貼り付けてください。');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setMessage('');

    if (!regSei || !regMei || !regSeiKana || !regMeiKana || !regPhone || !regEmail || !regPassword) {
      handleSetError('すべての項目（氏名・フリガナ・電話番号・メール・パスワード）を入力してください。');
      return;
    }

    if (regPassword.length < 8) {
      handleSetError('パスワードは8文字以上で設定してください。');
      return;
    }

    if (customUsers.find(u => u.email === regEmail)) {
      handleSetError('このメールアドレスは既に登録されています。ログインをお試しください。');
      return;
    }
    if (customUsers.find(u => u.phone === regPhone)) {
      handleSetError('この電話番号は既に登録されています。');
      return;
    }

    const fullName = `${regSei} ${regMei}`;
    const fullKana = `${regSeiKana} ${regMeiKana}`;

    const newUser: User = {
      id: `s_${Date.now()}`,
      code: `NEW${Math.floor(Math.random() * 1000)}`,
      role: Role.STAFF,
      department: regDepartment,
      isLeader: false,
      name: fullName,
      nameKana: fullKana,
      phone: regPhone,
      experience: [],
      hourlyRate: 1100,
      leaderAllowance: 0,
      isProfileComplete: false,
      hasAgreedToTerms: false,
      isApproved: false,
      email: regEmail,
      password: regPassword,
    };

    onRegister(newUser);
    
    setMessage(
      <div className="text-left">
        <p className="font-bold mb-2">登録申請が完了しました！</p>
        <p className="text-sm mb-3">本来は管理者の承認後に利用可能になりますが、デモ環境のため以下の手順ですぐに承認してテストできます。</p>
        <div className="bg-white/50 p-2 rounded border border-green-200 text-xs">
          <strong className="block text-indigo-700">【デモ用承認手順】</strong>
          1. 「管理者の方はこちら」から管理者としてログイン<br/>
          　 ID: kshirasawa@bf-c.co.jp<br/>
          　 PW: BFC0778bfc0778<br/>
          2. メニュー「スタッフ管理」から今登録したアカウントを【承認】する<br/>
          3. ログアウトし、スタッフとして再ログインする
        </div>
      </div>
    );
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTab('login');
    setLoginMode('staff');
    setLoginId(regEmail);
    setPassword('');
    setRegSei(''); setRegMei(''); setRegSeiKana(''); setRegMeiKana('');
    setRegPhone(''); setRegEmail(''); setRegPassword('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4 font-sans">
      <Card className="w-full max-w-md p-8 shadow-xl">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-indigo-600 mb-2">BFCイベントアプリ</h1>
          <p className="text-gray-500 text-sm">イベントスタッフ一元管理システム</p>
        </div>

        {message && (
          <div className="bg-green-50 border border-green-300 text-green-800 p-4 rounded mb-4 text-sm flex items-start gap-3 shadow-sm">
            <CheckCircle size={24} className="flex-shrink-0 text-green-600 mt-1" />
            <div>{message}</div>
          </div>
        )}
        {errorMsg && (
          <div className="bg-red-50 border border-red-300 text-red-700 p-3 rounded mb-4 text-sm font-bold text-center">
            {errorMsg}
          </div>
        )}

        <div className="flex border-b mb-6">
          <button 
            className={`flex-1 py-3 font-bold text-center transition-colors ${tab === 'login' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
            onClick={() => { setTab('login'); setMessage(''); setErrorMsg(''); setLoginMode('staff'); }}
          >ログイン</button>
          <button 
            className={`flex-1 py-3 font-bold text-center transition-colors ${tab === 'register' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
            onClick={() => { setTab('register'); setMessage(''); setErrorMsg(''); }}
          >新規登録</button>
        </div>

        {tab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="animate-fade-in">
            {loginMode === 'admin' && (
              <div className="mb-4 text-center bg-indigo-50 text-indigo-800 py-2 rounded-lg font-bold flex items-center justify-center gap-2 border border-indigo-200">
                <Shield size={18} /> 管理者ログイン
              </div>
            )}
            
            <Input 
              label={loginMode === 'admin' ? "管理者ID (メールアドレス)" : "ログインID (メール または 登録電話番号)"} 
              placeholder={loginMode === 'admin' ? "example@mail.com" : "例: 09012345678"}
              value={loginId}
              onChange={(e: any) => setLoginId(e.target.value)}
              className="py-3"
            />
            <Input 
              label="パスワード" 
              type="password" 
              placeholder="パスワード"
              value={password}
              onChange={(e: any) => setPassword(e.target.value)}
              className="py-3"
            />

            <div className="flex items-center mt-2 mb-6">
              <label className="flex items-center gap-2 cursor-pointer p-1">
                <input 
                  type="checkbox" 
                  checked={rememberMe} 
                  onChange={(e) => setRememberMe(e.target.checked)} 
                  className="w-5 h-5 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                />
                <span className="text-sm text-gray-700 font-medium select-none">ログイン情報を保存する</span>
              </label>
            </div>
            
            <Button type="submit" className={`w-full py-4 text-lg font-bold shadow-md ${loginMode === 'admin' ? 'bg-indigo-800 hover:bg-indigo-900' : ''}`}>
              ログイン
            </Button>
            
            <div className="flex flex-col items-center mt-8 space-y-5">
              <button 
                type="button" 
                onClick={handleResetPasswordClick}
                className="text-sm text-gray-500 font-bold hover:text-indigo-600 hover:underline transition-colors"
              >
                パスワードを忘れた方 / ログインができない方
              </button>

              <div className="w-full border-t border-gray-200 pt-5 text-center">
                {loginMode === 'staff' ? (
                  <button 
                    type="button" 
                    onClick={() => { setLoginMode('admin'); setErrorMsg(''); }}
                    className="text-sm text-indigo-600 font-bold hover:text-indigo-800 flex items-center justify-center gap-1 mx-auto bg-indigo-50 px-4 py-2 rounded-full transition-colors"
                  >
                    <Shield size={16} /> 管理者の方はこちら
                  </button>
                ) : (
                  <button 
                    type="button" 
                    onClick={() => { setLoginMode('staff'); setErrorMsg(''); }}
                    className="text-sm text-gray-700 font-bold hover:text-gray-900 flex items-center justify-center gap-1 mx-auto bg-gray-100 px-4 py-2 rounded-full transition-colors"
                  >
                    <UserIcon size={16} /> スタッフログインに戻る
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4 animate-fade-in">
            <div className="bg-blue-50 border border-blue-200 text-blue-800 p-3 rounded text-sm font-bold mb-4 shadow-sm flex items-start gap-2">
              <Info size={20} className="flex-shrink-0 mt-0.5" />
              <p>新しくスタッフとしての登録申請を行います。<span className="text-red-600 font-normal">※登録後、管理者が承認することでアプリが利用可能になります。</span></p>
            </div>
            
            <Select
              label="希望部門 *"
              value={regDepartment}
              onChange={(e: any) => setRegDepartment(e.target.value)}
              options={[
                { value: 'OPERATION', label: '運営' },
                { value: 'FOOD_ABE', label: '飲食 (安部ブース)' },
                { value: 'FOOD_SAKURAI', label: '飲食 (櫻井ブース)' },
              ]}
              className="py-2"
            />

            <div className="grid grid-cols-2 gap-3">
              <Input label="姓 *" type="text" placeholder="例: 山田" value={regSei} onChange={(e: any) => setRegSei(e.target.value)} />
              <Input label="名 *" type="text" placeholder="例: 太郎" value={regMei} onChange={(e: any) => setRegMei(e.target.value)} />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Input label="セイ *" type="text" placeholder="例: ヤマダ" value={regSeiKana} onChange={(e: any) => setRegSeiKana(e.target.value)} />
              <Input label="メイ *" type="text" placeholder="例: タロウ" value={regMeiKana} onChange={(e: any) => setRegMeiKana(e.target.value)} />
            </div>

            <Input label="電話番号 *" type="tel" placeholder="例: 09012345678" value={regPhone} onChange={(e: any) => setRegPhone(e.target.value)} />
            <Input label="メールアドレス *" type="email" placeholder="example@mail.com" value={regEmail} onChange={(e: any) => setRegEmail(e.target.value)} />
            <Input label="ログイン用パスワードの設定 *" type="password" placeholder="8文字以上の英数字" value={regPassword} onChange={(e: any) => setRegPassword(e.target.value)} />

            <Button type="submit" className="w-full mt-4 font-bold py-4 text-lg shadow-lg">
              登録を申請する
            </Button>
          </form>
        )}
      </Card>

      <Modal isOpen={showResetModal} onClose={() => { setShowResetModal(false); setResetSuccessData(null); }} title="パスワードの再発行・リセット">
        {resetSuccessData ? (
          <div className="space-y-4 text-center pb-4">
            <div className="flex justify-center mb-4"><CheckCircle size={64} className="text-green-500" /></div>
            <h3 className="font-bold text-xl text-gray-800">新しいパスワードを発行しました</h3>
            <p className="text-sm text-gray-600 mb-4 bg-gray-50 p-2 rounded">（※本来はメールで送信されますが、デモ環境のため画面上に直接表示しています）</p>
            
            <div className="bg-indigo-50 border-2 border-indigo-200 rounded-xl p-6 shadow-sm mb-6">
              <span className="block text-sm font-bold text-indigo-800 mb-2">新しいログインパスワード</span>
              <div className="flex items-center justify-center gap-3">
                <span className="text-4xl font-black text-indigo-900 tracking-wider font-mono bg-white px-4 py-2 rounded-lg border border-indigo-100">{resetSuccessData.newPw}</span>
                <button onClick={copyToClipboard} className="p-3 bg-white border border-indigo-200 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors shadow-sm" title="パスワードをコピー">
                  <Copy size={24} />
                </button>
              </div>
              <p className="text-xs font-bold text-red-600 mt-4">
                ※この画面を閉じると二度と表示されません。必ずコピーまたはメモしてください。<br/>
                （ログイン後にご自身で任意のパスワードに変更できます）
              </p>
            </div>

            <Button className="w-full py-4 text-lg font-bold" onClick={() => { setShowResetModal(false); setLoginId(resetSuccessData.email); setPassword(resetSuccessData.newPw); setResetSuccessData(null); }}>
              ログイン画面に戻る
            </Button>
          </div>
        ) : (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            <div className="bg-indigo-50 border border-indigo-200 text-indigo-800 p-3 rounded-lg text-sm font-medium mb-4 flex gap-2">
              <Key size={20} className="flex-shrink-0 mt-0.5" />
              <p>メールアドレスを入力してください。システムが新しいパスワードを自動発行し、画面に表示します。</p>
            </div>
            {resetErrorMsg && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm font-bold border border-red-200 text-center">{resetErrorMsg}</div>}
            <Input label="ご登録のメールアドレス" type="email" placeholder="example@mail.com" value={resetEmail} onChange={(e: any) => setResetEmail(e.target.value)} className="py-3" />
            <Button type="submit" className="w-full flex items-center justify-center gap-2 font-bold py-4 text-lg mt-4 shadow-md">
              新しいパスワードを発行する
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
