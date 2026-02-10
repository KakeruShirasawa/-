import React from 'react';
import { Card, Badge } from '../ui/common';
import { Users, UserCircle } from 'lucide-react';
import { DUMMY_STAFF } from '../../constants';

export default function StaffMembers({ events }: any) {
  // デモ用に最初のイベントを表示
  const activeEvent = events[0];

  return (
    <div className="space-y-4">
      <div className="bg-indigo-600 text-white p-4 rounded-lg shadow-md mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-lg flex items-center gap-2"><Users size={20}/> メンバー配置</h2>
          <p className="text-xs opacity-80">※リーダー権限専用画面です</p>
        </div>
        <Badge color="yellow" className="bg-yellow-400 text-indigo-900">Leader</Badge>
      </div>

      <Card>
        <h3 className="font-bold text-gray-700 mb-3 border-b pb-2">{activeEvent?.name}</h3>
        
        <div className="space-y-4">
          <div className="bg-gray-50 p-3 rounded border">
            <h4 className="font-bold text-sm text-indigo-700 mb-2">運営部門</h4>
            <ul className="space-y-2">
              <li className="flex justify-between items-center text-sm bg-white p-2 rounded shadow-sm border border-gray-100">
                <div className="flex items-center gap-2">
                  <UserCircle size={18} className="text-gray-400" />
                  <span className="font-bold">山田 太郎 (あなた)</span>
                </div>
                <span className="text-gray-500 text-xs">当日券ブース</span>
              </li>
              <li className="flex justify-between items-center text-sm bg-white p-2 rounded shadow-sm border border-gray-100">
                <div className="flex items-center gap-2">
                  <UserCircle size={18} className="text-gray-400" />
                  <span className="font-bold">佐藤 次郎</span>
                </div>
                <span className="text-gray-500 text-xs">インフォメーション</span>
              </li>
            </ul>
          </div>

          <div className="bg-gray-50 p-3 rounded border">
            <h4 className="font-bold text-sm text-red-600 mb-2">飲食部門</h4>
            <ul className="space-y-2">
              <li className="flex justify-between items-center text-sm bg-white p-2 rounded shadow-sm border border-gray-100">
                <div className="flex items-center gap-2">
                  <UserCircle size={18} className="text-gray-400" />
                  <span className="font-bold">鈴木 花子</span>
                </div>
                <span className="text-gray-500 text-xs">ビールテントA</span>
              </li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
