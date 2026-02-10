import React, { useState } from 'react';
import { Card, Input, Badge } from '../ui/common';
import { DUMMY_STAFF } from '../../constants';
import { Search, UserCheck, UserX, Shield } from 'lucide-react';
import { User } from '../../types';

export default function StaffListManager() {
  const [searchTerm, setSearchTerm] = useState('');
  const [staffList, setStaffList] = useState<User[]>(DUMMY_STAFF);

  const filteredStaff = staffList.filter(s => 
    s.name.includes(searchTerm) || 
    s.nameKana.includes(searchTerm) || 
    s.code.includes(searchTerm)
  );

  const toggleLeader = (staffId: string, currentStatus: boolean | undefined) => {
    setStaffList(prev => prev.map(s => s.id === staffId ? { ...s, isLeader: !currentStatus } : s));
    // 実際にはAPI通信等で権限情報を保存する処理が入ります
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">登録アルバイト・権限管理</h2>
          <p className="text-sm text-gray-500">登録済みスタッフの情報確認と、リーダー権限（現場配置などの閲覧）の設定を行います。</p>
        </div>
        <div className="text-sm bg-white px-3 py-1 rounded shadow-sm border font-bold">
          総登録数: {staffList.length} 名
        </div>
      </div>

      <Card>
        <div className="mb-4 relative w-full md:w-1/2">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="氏名・フリガナ・社員コードで検索..." 
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-gray-100 text-gray-600 text-sm">
                <th className="p-3 border-b">コード</th>
                <th className="p-3 border-b">氏名 / カナ</th>
                <th className="p-3 border-b">所属部門</th>
                <th className="p-3 border-b">連絡先 (電話)</th>
                <th className="p-3 border-b">権限設定・経験</th>
                <th className="p-3 border-b text-center">プロフィール</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.map(staff => (
                <tr key={staff.id} className="border-b hover:bg-gray-50 text-sm">
                  <td className="p-3 font-mono text-gray-500">{staff.code}</td>
                  <td className="p-3">
                    <div className="font-bold text-indigo-700">{staff.name}</div>
                    <div className="text-xs text-gray-400">{staff.nameKana}</div>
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
                      <button 
                        onClick={() => toggleLeader(staff.id, staff.isLeader)}
                        className={`px-2.5 py-1 rounded text-xs font-bold transition-colors border shadow-sm flex items-center gap-1 ${
                          staff.isLeader 
                            ? 'bg-yellow-100 border-yellow-400 text-yellow-800 hover:bg-yellow-200' 
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                        }`}
                      >
                        <Shield size={12} className={staff.isLeader ? 'fill-current' : ''} /> 
                        {staff.isLeader ? 'リーダー権限: ON' : 'リーダー権限: OFF'}
                      </button>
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
                </tr>
              ))}
              {filteredStaff.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center p-8 text-gray-500">条件に一致するスタッフがいません。</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}