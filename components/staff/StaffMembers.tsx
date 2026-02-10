import React from 'react';
import { Card, Badge } from '../ui/common';
import { Users, UserCircle } from 'lucide-react';

export default function StaffMembers({ events }: any) {
  const activeEvent = events && events.length > 0 ? events[0] : null;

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
        <h3 className="font-bold text-gray-700 mb-3 border-b pb-2">{activeEvent ? activeEvent.name : 'イベント未選択'}</h3>
        
        <div className="space-y-4">
          <div className="text-center p-8 bg-gray-50 rounded border-2 border-dashed border-gray-300 text-gray-500">
            <Users size={32} className="mx-auto mb-2 text-gray-400" />
            <p className="font-bold text-sm">現在配置されているメンバーはいません。</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
