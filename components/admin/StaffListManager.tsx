import React, { useState, useEffect } from 'react';
import { Card, Input, Badge, Button, Modal, Select } from '../ui/common';
import { Search, UserCheck, UserX, Shield, UserPlus, Clock, Trash2, Key, Edit } from 'lucide-react';
import { User, Role } from '../../types';
import { BANK_OPTIONS } from '../../constants';

export default function StaffListManager({ user, customUsers = [], onApproveUser = () => {}, onDeleteUser = () => {}, onAddUser = () => {}, onUpdateOtherUser = () => {} }: any) {
  const [activeTab, setActiveTab] = useState<'staff' | 'admin'>('staff');
  const [searchTerm, setSearchTerm] = useState('');
  
  // 管理者追加用ステート
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminType, setNewAdminType] = useState('ALL');

  // ユーザー編集用ステート
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<User>>({});

  // スタッフデータの整理
  const pendingUsers = customUsers.filter((u: User) => u.role === Role.STAFF && !u.isApproved);
  const allActiveStaff = customUsers.filter((u: User) => u.role === Role.STAFF && u.isApproved);
  
  // 管理者データの整理
  const adminUsers = customUsers.filter((u: User) => u.role === Role.ADMIN);

  const filteredStaff = allActiveStaff.filter((s: User) => 
    s.name.includes(searchTerm) || 
    s.nameKana.includes(searchTerm) || 
    s.code.includes(searchTerm) ||
    (s.email && s.email.includes(searchTerm))
  );

  const handleDelete = (userId: string, userName: string) => {
    if (window.confirm(`${userName} さんを退会（削除）します。本当によろしいですか？`)) {
      onDeleteUser(userId);
    }
  };

  const handleEditClick = (targetUser: User) => {
    setEditingUser(targetUser);
    setEditFormData({ ...targetUser });
  };

  const handleEditSave = () => {
    if (!editingUser) return;
    
    // メールアドレスの重複チェック（自分以外）
    if (editFormData.email) {
      const duplicate = customUsers.find((u: User) => u.email === editFormData.email && u.id !== editingUser.id);
      if (duplicate) {
        alert('このメールアドレスは他のユーザーに既に使用されています。');
        return;
      }
    }

    onUpdateOtherUser(editingUser.id, editFormData);
    alert(`${editFormData.name} さんの情報を更新しました。`);
    setEditingUser(null);
  };

  const handleAddAdminSubmit = () => {
    if (!newAdminEmail || !newAdminPassword || !newAdminName) {
      alert('名前、メールアドレス、パスワードを入力してください。');
      return;
    }
    
    // 既存チェック
    if (customUsers.find((u: User) => u.email === newAdminEmail)) {
      alert('このメールアドレスは既に登録されています。');
      return;
    }
    
    const newAdmin: User = {
      id: `a_${Date.now()}`,
      code: `ADM${Math.floor(Math.random() * 1000)}`,
      role: Role.ADMIN,
      adminType: newAdminType as any,
      isSuperAdmin: false, // 追加時は常に一般管理者
      name: newAdminName,
      nameKana: 'カンリシャ',
      email: newAdminEmail,
      password: newAdminPassword,
      isApproved: true,
      isProfileComplete: true,
      experience: [],
      hourlyRate: 0,
      leaderAllowance: 0,
    };
    
    onAddUser(newAdmin);
    alert(`【管理者追加完了】\n${newAdminName} さんのアカウントを作成しました。\nID(Email): ${newAdminEmail}`);
    
    setNewAdminName('');
    setNewAdminEmail('');
    setNewAdminPassword('');
    setShowAddAdminModal(false);
  };

  const toggleSuperAdmin = (targetId: string, currentStatus: boolean) => {
    if (targetId === user.id) {
      alert('自分自身の権限はここから変更できません。');
      return;
    }
    const action = currentStatus ? '特権管理者から【一般管理者】へ降格' : '一般管理者から【特権管理者】へ昇格';
    if (window.confirm(`このユーザーを${action}しますか？`)) {
      onUpdateOtherUser(targetId, { isSuperAdmin: !currentStatus });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">スタッフ・管理者管理</h2>
          <p className="text-sm text-gray-500 mt-1">登録スタッフの管理と、管理者アカウントの設定を行います。</p>
        </div>
        
        {user.isSuperAdmin && (
          <div className="flex gap-3 items-center w-full md:w-auto">
            <Button 
              className="flex items-center gap-1 font-bold bg-indigo-800 hover:bg-indigo-900 shadow-md" 
              onClick={() => setShowAddAdminModal(true)}
            >
              <UserPlus size={18} /> 管理者アカウントを追加
            </Button>
          </div>
        )}
      </div>

      {user.isSuperAdmin && (
        <div className="flex border-b border-gray-300">
          <button 
            className={`px-6 py-3 font-bold text-sm transition-colors ${activeTab === 'staff' ? 'border-b-4 border-indigo-600 text-indigo-700' : 'text-gray-500 hover:text-gray-800'}`}
            onClick={() => setActiveTab('staff')}
          >アルバイト・スタッフ管理</button>
          <button 
            className={`px-6 py-3 font-bold text-sm transition-colors flex items-center gap-2 ${activeTab === 'admin' ? 'border-b-4 border-indigo-600 text-indigo-700' : 'text-gray-500 hover:text-gray-800'}`}
            onClick={() => setActiveTab('admin')}
          ><Shield size={16}/> 管理者アカウント管理</button>
        </div>
      )}

      {activeTab === 'staff' && (
        <>
          {/* 承認待ちスタッフのリスト表示 */}
          {pendingUsers.length > 0 && (
            <Card className="border-orange-300 bg-orange-50 shadow-sm">
              <h3 className="font-bold text-orange-800 mb-3 flex items-center gap-2">
                <Clock size={20} /> 承認待ちの新規登録スタッフ ({pendingUsers.length}名)
              </h3>
              <p className="text-sm text-orange-700 mb-3 font-medium">承認すると、該当スタッフがアプリにログインできるようになります。</p>
              <div className="space-y-2">
                {pendingUsers.map((u: User) => (
                  <div key={u.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-3 rounded border border-orange-200 shadow-sm gap-3">
                    <div>
                      <div className="font-bold text-gray-900 text-lg mb-1">
                        {u.name} <span className="text-sm font-normal text-gray-500">({u.nameKana})</span>
                      </div>
                      <div className="text-sm font-medium text-gray-700 mb-2">
                        連絡先: {u.phone} / {u.email}
                      </div>
                      <div className="flex items-center gap-2">
                        {u.department === 'OPERATION' && <Badge color="blue">希望: 運営</Badge>}
                        {u.department === 'FOOD_ABE' && <Badge color="red">希望: 飲食(安部)</Badge>}
                        {u.department === 'FOOD_SAKURAI' && <Badge color="red">希望: 飲食(櫻井)</Badge>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto mt-3 sm:mt-0">
                      <Button className="bg-orange-500 hover:bg-orange-600 font-bold shadow flex-1 sm:flex-none flex items-center gap-1 justify-center" onClick={() => onApproveUser(u.id)}>
                        <UserCheck size={18} /> 承認して利用許可
                      </Button>
                      <button 
                        onClick={() => handleDelete(u.id, u.name || '承認待ちスタッフ')}
                        className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors border border-transparent hover:border-red-200"
                        title="申請を拒否（削除）"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card>
            <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-3">
              <div className="relative w-full md:w-1/2">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={20} />
                <input 
                  type="text" 
                  placeholder="氏名・フリガナ・社員コードで検索..." 
                  className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="text-sm font-bold bg-indigo-50 text-indigo-800 px-3 py-2 rounded-lg border border-indigo-100 whitespace-nowrap">
                有効なスタッフ: {allActiveStaff.length} 名
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 text-sm border-b-2 border-gray-300">
                    <th className="p-3 border-b">コード</th>
                    <th className="p-3 border-b">氏名 / カナ</th>
                    <th className="p-3 border-b">所属部門</th>
                    <th className="p-3 border-b">連絡先 (電話)</th>
                    <th className="p-3 border-b">権限設定・経験</th>
                    <th className="p-3 border-b text-center">プロフィール</th>
                    <th className="p-3 border-b text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStaff.map((staff: User) => (
                    <tr key={staff.id} className="border-b hover:bg-gray-50 text-sm">
                      <td className="p-3 font-mono text-gray-500">{staff.code}</td>
                      <td className="p-3">
                        <div className="font-bold text-indigo-700">{staff.name}</div>
                        <div className="text-xs text-gray-400">{staff.nameKana}</div>
                        {staff.email && <div className="text-[10px] text-gray-400 mt-1">{staff.email}</div>}
                      </td>
                      <td className="p-3">
                        {staff.department === 'OPERATION' && <Badge color="blue">運営</Badge>}
                        {staff.department === 'FOOD_ABE' && <Badge color="red">飲食(安部)</Badge>}
                        {staff.department === 'FOOD_SAKURAI' && <Badge color="red">飲食(櫻井)</Badge>}
                        {!staff.department && <Badge color="gray">未設定</Badge>}
                      </td>
                      <td className="p-3">
                        {staff.phone || <span className="text-gray-300">未登録</span>}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-col gap-2 items-start">
                          <span className={`px-2.5 py-1 rounded text-xs font-bold border shadow-sm flex items-center gap-1 ${
                              staff.isLeader 
                                ? 'bg-yellow-100 border-yellow-400 text-yellow-800' 
                                : 'bg-white border-gray-300 text-gray-500'
                            }`}
                          >
                            <Shield size={12} className={staff.isLeader ? 'fill-current' : ''} /> 
                            {staff.isLeader ? 'リーダー権限: ON' : 'リーダー権限: OFF'}
                          </span>
                          <span className="text-xs text-gray-600 truncate max-w-[150px]" title={staff.experience.join(', ')}>
                            {staff.experience.length > 0 ? staff.experience.join(', ') : '経験未登録'}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        {staff.isProfileComplete ? (
                          <span className="text-green-600 flex items-center justify-center gap-1 text-xs font-bold"><UserCheck size={14}/> 完了</span>
                        ) : (
                          <span className="text-yellow-600 flex items-center justify-center gap-1 text-xs font-bold"><UserX size={14}/> 未完了</span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={() => handleEditClick(staff)}
                            className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded transition-colors"
                            title="情報を編集する"
                          >
                            <Edit size={18} />
                          </button>
                          <button 
                            onClick={() => handleDelete(staff.id, staff.name)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                            title="退会させる"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredStaff.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center p-8 text-gray-500 font-bold bg-white">条件に一致するスタッフがいません。</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* 特権管理者専用の管理者アカウント管理タブ */}
      {activeTab === 'admin' && user.isSuperAdmin && (
        <Card>
          <div className="mb-4">
             <p className="text-sm text-gray-600">システムにログイン可能な全管理者の一覧です。特権管理者は全機能へのアクセスと他の管理者の追加・権限変更が可能です。</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-indigo-50 text-indigo-900 text-sm border-b-2 border-indigo-200">
                  <th className="p-3 border-b">管理者氏名</th>
                  <th className="p-3 border-b">ログインID (Email)</th>
                  <th className="p-3 border-b">管轄部門 (デフォルト表示)</th>
                  <th className="p-3 border-b">システム権限レベル</th>
                  <th className="p-3 border-b text-center">操作</th>
                </tr>
              </thead>
              <tbody>
                {adminUsers.map((admin: User) => (
                  <tr key={admin.id} className={`border-b text-sm transition-colors ${admin.isSuperAdmin ? 'bg-indigo-50/30' : 'hover:bg-gray-50'}`}>
                    <td className="p-3 font-bold text-gray-900">{admin.name}</td>
                    <td className="p-3 font-mono text-gray-600">{admin.email}</td>
                    <td className="p-3">
                      {admin.adminType === 'ALL' && <Badge color="blue">全体 (全て)</Badge>}
                      {admin.adminType === 'OPERATION' && <Badge color="green">運営のみ</Badge>}
                      {admin.adminType === 'FOOD' && <Badge color="red">飲食のみ</Badge>}
                    </td>
                    <td className="p-3">
                      {admin.isSuperAdmin ? (
                        <span className="flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-100 px-2.5 py-1 rounded-full border border-indigo-200 w-fit">
                          <Key size={14} /> アドミニストレータ (特権)
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs font-bold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full border border-gray-300 w-fit">
                          <Shield size={14} /> 一般管理者
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                       <div className="flex items-center justify-center gap-2">
                         <button 
                           onClick={() => handleEditClick(admin)}
                           className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded transition-colors"
                           title="情報を編集する"
                         >
                           <Edit size={18} />
                         </button>
                         {admin.id !== user.id && (
                           <>
                             <Button 
                               size="sm" 
                               variant="outline" 
                               onClick={() => toggleSuperAdmin(admin.id, !!admin.isSuperAdmin)}
                               className={`text-xs py-1 px-2 border-2 ${admin.isSuperAdmin ? 'border-gray-400 text-gray-600 hover:bg-gray-100' : 'border-indigo-500 text-indigo-600 hover:bg-indigo-50'}`}
                             >
                               {admin.isSuperAdmin ? '特権を解除' : '特権を付与'}
                             </Button>
                             <button 
                               onClick={() => handleDelete(admin.id, admin.name)}
                               className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                               title="管理者を削除"
                             >
                               <Trash2 size={18} />
                             </button>
                           </>
                         )}
                         {admin.id === user.id && (
                           <span className="text-xs text-gray-400 font-bold px-2">自分自身</span>
                         )}
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ユーザー情報 編集モーダル */}
      <Modal isOpen={!!editingUser} onClose={() => setEditingUser(null)} title={editingUser?.role === Role.ADMIN ? "管理者情報の編集" : "スタッフ情報の編集"}>
        {editingUser && (
          <div className="space-y-4 font-sans">
            <div className="bg-blue-50 text-blue-800 p-3 rounded text-sm font-bold border border-blue-200">
              {editingUser.name} さんの情報を変更します。変更内容は即時反映されます。
              <br/><span className="text-xs text-red-600">※セキュリティの観点からパスワードの表示・編集はできません。</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Input 
                label="社員コード" 
                value={editFormData.code || ''} 
                onChange={(e: any) => setEditFormData({...editFormData, code: e.target.value})} 
              />
              {editingUser.role === Role.STAFF ? (
                <Select 
                  label="管轄部門" 
                  value={editFormData.department || ''} 
                  onChange={(e: any) => setEditFormData({...editFormData, department: e.target.value})}
                  options={[
                    { value: 'OPERATION', label: '運営' },
                    { value: 'FOOD_ABE', label: '飲食 (安部)' },
                    { value: 'FOOD_SAKURAI', label: '飲食 (櫻井)' }
                  ]}
                />
              ) : (
                <Select 
                  label="管轄部門 (管理者)" 
                  value={editFormData.adminType || 'ALL'} 
                  onChange={(e: any) => setEditFormData({...editFormData, adminType: e.target.value})}
                  options={[
                    { value: 'ALL', label: '全体 (すべて)' },
                    { value: 'OPERATION', label: '運営のみ' },
                    { value: 'FOOD', label: '飲食のみ' }
                  ]}
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input 
                label="氏名" 
                value={editFormData.name || ''} 
                onChange={(e: any) => setEditFormData({...editFormData, name: e.target.value})} 
              />
              <Input 
                label="フリガナ" 
                value={editFormData.nameKana || ''} 
                onChange={(e: any) => setEditFormData({...editFormData, nameKana: e.target.value})} 
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input 
                label="ログインID (メールアドレス)" 
                type="email"
                value={editFormData.email || ''} 
                onChange={(e: any) => setEditFormData({...editFormData, email: e.target.value})} 
              />
              <Input 
                label="電話番号 (IDとしても利用)" 
                value={editFormData.phone || ''} 
                onChange={(e: any) => setEditFormData({...editFormData, phone: e.target.value})} 
              />
            </div>

            {editingUser.role === Role.STAFF && (
              <>
                <div className="flex items-center gap-2 mt-2 p-3 bg-gray-50 rounded border border-gray-200">
                  <label className="flex items-center gap-2 font-bold text-gray-800 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={!!editFormData.isLeader} 
                      onChange={(e: any) => setEditFormData({...editFormData, isLeader: e.target.checked})} 
                      className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                    />
                    リーダー権限を付与する
                  </label>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200">
                  <h4 className="font-bold text-gray-800 mb-2">口座情報</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <Select 
                      label="銀行名" 
                      value={editFormData.bankName || ''} 
                      onChange={(e: any) => setEditFormData({...editFormData, bankName: e.target.value})}
                      options={[...BANK_OPTIONS, 'その他']}
                    />
                    <Input 
                      label="支店名" 
                      value={editFormData.branchName || ''} 
                      onChange={(e: any) => setEditFormData({...editFormData, branchName: e.target.value})} 
                    />
                    <Input 
                      label="支店番号" 
                      value={editFormData.branchCode || ''} 
                      onChange={(e: any) => setEditFormData({...editFormData, branchCode: e.target.value})} 
                    />
                    <Select 
                      label="口座種別" 
                      value={editFormData.accountType || '普通'} 
                      onChange={(e: any) => setEditFormData({...editFormData, accountType: e.target.value})}
                      options={['普通', '当座']}
                    />
                    <div className="col-span-2">
                      <Input 
                        label="口座番号" 
                        value={editFormData.accountNumber || ''} 
                        onChange={(e: any) => setEditFormData({...editFormData, accountNumber: e.target.value})} 
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
              <Button variant="secondary" onClick={() => setEditingUser(null)}>キャンセル</Button>
              <Button onClick={handleEditSave} className="font-bold shadow-md">保存する</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* 管理者追加モーダル */}
      <Modal isOpen={showAddAdminModal} onClose={() => setShowAddAdminModal(false)} title="新規管理者の追加">
        <div className="space-y-4">
          <p className="text-sm text-gray-600 mb-4">
            管理者権限を持つアカウントを新規作成します。作成後、対象者にID（メールアドレス）とパスワードをお伝えください。<br/>
            ※新規作成されるアカウントは「一般管理者」となります。特権が必要な場合は、作成後に一覧から付与してください。
          </p>

          <Input 
            label="管理者氏名 *"
            type="text"
            placeholder="例: 山田 太郎"
            value={newAdminName}
            onChange={(e: any) => setNewAdminName(e.target.value)}
          />
          
          <Select 
            label="管轄部門 (初期表示の絞り込み用) *"
            value={newAdminType}
            onChange={(e: any) => setNewAdminType(e.target.value)}
            options={[
              { value: 'ALL', label: '全体 (すべて表示)' },
              { value: 'OPERATION', label: '運営部門リーダー' },
              { value: 'FOOD', label: '飲食部門リーダー' }
            ]}
          />
          
          <Input 
            label="ログインID (メールアドレス) *"
            type="email"
            placeholder="example@bf-c.co.jp"
            value={newAdminEmail}
            onChange={(e: any) => setNewAdminEmail(e.target.value)}
          />
          
          <Input 
            label="ログイン用パスワード *"
            type="password"
            placeholder="8文字以上の英数字"
            value={newAdminPassword}
            onChange={(e: any) => setNewAdminPassword(e.target.value)}
          />
          
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
            <Button variant="secondary" onClick={() => setShowAddAdminModal(false)}>キャンセル</Button>
            <Button className="bg-indigo-800 hover:bg-indigo-900 shadow-md" onClick={handleAddAdminSubmit}>管理者を登録する</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
