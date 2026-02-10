import React, { useState, useEffect } from 'react';
import { Card, Badge, Button, Modal, Input } from '../ui/common';
import { EventData } from '../../types';
import { MapPin, BookOpen, AlertCircle, Download, MessageCircle, Sparkles, Send, HelpCircle, Globe, ExternalLink } from 'lucide-react';
import { askManualBot } from '../../services/geminiService';

export default function StaffManual({ events, onAddChatLog }: { events: EventData[], onAddChatLog: (eventId: string, question: string) => void }) {
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  
  // チャットボット用ステート
  const [showChat, setShowChat] = useState(false);
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: 'user'|'bot', text: string}[]>([]);
  const [isAsking, setIsAsking] = useState(false);

  useEffect(() => {
    if (events.length > 0 && !selectedEventId) {
      setSelectedEventId(events[0].id);
    }
  }, [events]);

  if (events.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4 text-gray-500">
        <BookOpen size={48} className="text-gray-300" />
        <p>現在、マニュアルが公開されている応募済みイベントはありません。</p>
        <p className="text-xs">シフトを提出すると、該当イベントのマニュアルが閲覧可能になります。</p>
      </div>
    );
  }

  const selectedEvent = events.find(e => e.id === selectedEventId);

  const handleAskBot = async () => {
    if (!question.trim() || !selectedEvent) return;
    
    const newQ = question;
    setChatHistory(prev => [...prev, { role: 'user', text: newQ }]);
    setQuestion('');
    setIsAsking(true);

    // 管理者側の改善分析用にログを保存
    if (onAddChatLog) {
      onAddChatLog(selectedEvent.id, newQ);
    }

    const answer = await askManualBot(newQ, selectedEvent.manualText || '', selectedEvent.additionalManuals || []);
    
    setChatHistory(prev => [...prev, { role: 'bot', text: answer }]);
    setIsAsking(false);
  };

  return (
    <div className="space-y-4 relative pb-16">
      <h2 className="font-bold text-lg mb-2">会場アクセス・マニュアル</h2>
      
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {events.map((ev) => (
          <button
            key={ev.id}
            onClick={() => {
              setSelectedEventId(ev.id);
              setChatHistory([]); // イベント切り替えでチャット履歴リセット
            }}
            className={`px-4 py-2 rounded-full whitespace-nowrap text-sm font-bold transition-colors ${
              selectedEventId === ev.id ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-gray-600 border'
            }`}
          >
            {ev.name}
          </button>
        ))}
      </div>

      {selectedEvent && (
        <>
          {/* AIアシスタント起動用の目立つバナー */}
          <Card className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg border-none">
            <div className="flex items-start gap-4">
              <div className="bg-white/20 p-3 rounded-full flex-shrink-0 mt-1">
                <MessageCircle size={28} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2 mb-1">
                  <Sparkles size={18} className="text-yellow-300" />
                  AI接客アシスタント
                </h3>
                <p className="text-xs text-indigo-100 mb-3 leading-relaxed">
                  お客様からの質問で分からないことがあれば、AIがマニュアルから回答を即座に探してご案内をサポートします！
                </p>
                {/* Buttonコンポーネントのスタイル競合を避けるため、直接buttonタグを使用 */}
                <button 
                  className="bg-white text-indigo-700 hover:bg-gray-100 font-bold w-full flex justify-center items-center gap-2 py-2.5 rounded shadow-md transition-colors"
                  onClick={() => setShowChat(true)}
                >
                  <HelpCircle size={18} /> お客様の質問をAIに聞く
                </button>
              </div>
            </div>
          </Card>

          {selectedEvent.eventUrl && (
            <Card className="bg-indigo-50 border-indigo-200">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Globe size={20} className="text-indigo-600" />
                  <span className="font-bold text-indigo-900 text-sm">イベント公式HP</span>
                </div>
                <a 
                  href={selectedEvent.eventUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="bg-white border border-indigo-300 text-indigo-700 font-bold text-xs py-1.5 px-3 rounded hover:bg-indigo-100 flex items-center gap-1 transition-colors shadow-sm"
                >
                  サイトを見る <ExternalLink size={14} />
                </a>
              </div>
            </Card>
          )}

          <Card>
            <h3 className="font-bold text-gray-700 flex items-center gap-2 mb-4 border-b pb-2">
              <MapPin size={18} className="text-red-500" /> 会場アクセス
            </h3>
            <div className="bg-gray-50 p-3 rounded mb-4">
              <p className="font-bold mb-1">{selectedEvent.name} 会場</p>
              <p className="text-sm text-gray-600">{selectedEvent.accessInfo}</p>
            </div>
            {/* マップ画像表示 */}
            {selectedEvent.mapImageUrl ? (
              <div className="w-full bg-gray-100 rounded overflow-hidden shadow-inner">
                 <img src={selectedEvent.mapImageUrl} alt="会場マップ" className="w-full h-auto object-contain max-h-64" />
              </div>
            ) : (
              <div className="w-full h-40 bg-gray-200 rounded flex items-center justify-center text-gray-400 text-sm overflow-hidden">
                <span>マップ画像が登録されていません</span>
              </div>
            )}
          </Card>

          <Card>
            <h3 className="font-bold text-gray-700 flex items-center gap-2 mb-4 border-b pb-2">
              <BookOpen size={18} className="text-blue-500" /> 業務マニュアル
            </h3>
            
            {selectedEvent.manualPdfName && (
              <div className="mb-4 bg-indigo-50 border border-indigo-100 p-3 rounded flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <BookOpen size={20} className="text-indigo-600" />
                  <span className="text-sm font-bold text-indigo-800">{selectedEvent.manualPdfName}</span>
                </div>
                <Button variant="outline" size="sm" className="flex items-center gap-1 py-1 px-2 text-xs bg-white">
                  <Download size={14} /> ダウンロード
                </Button>
              </div>
            )}

            <div className="prose prose-sm text-gray-700 bg-gray-50 p-3 rounded border">
              <p className="whitespace-pre-wrap">{selectedEvent.manualText}</p>
            </div>

            {selectedEvent.additionalManuals && selectedEvent.additionalManuals.length > 0 && (
              <div className="mt-6 space-y-3">
                <h4 className="font-bold flex items-center gap-1 text-yellow-600 border-b pb-1"><AlertCircle size={16}/> 追加の注意事項・連絡</h4>
                {selectedEvent.additionalManuals.map(am => (
                  <div key={am.id} className="bg-yellow-50 border border-yellow-200 p-3 rounded shadow-sm relative">
                    <div className="text-[10px] text-gray-500 absolute top-2 right-2">{am.date}</div>
                    <div className="font-bold text-sm text-yellow-800 mb-1">{am.title}</div>
                    <div className="text-xs text-gray-700 whitespace-pre-wrap">{am.content}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* 右下フローティングチャットボタン */}
          <button 
            className="fixed bottom-20 right-4 bg-indigo-600 text-white p-4 rounded-full shadow-2xl flex items-center justify-center hover:bg-indigo-700 hover:scale-105 transition-all z-40"
            onClick={() => setShowChat(true)}
          >
            <MessageCircle size={24} />
          </button>
        </>
      )}

      {/* AIチャットボットモーダル */}
      <Modal isOpen={showChat} onClose={() => setShowChat(false)} title="AI接客アシスタント" fullScreen={true}>
        <div className="flex flex-col h-full bg-gray-50 font-sans pb-16">
          <div className="bg-indigo-600 text-white p-4 shadow-md flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full">
              <Sparkles size={20} className="text-yellow-300" />
            </div>
            <div>
              <div className="font-bold">AI接客アシスタント</div>
              <div className="text-xs opacity-90">お客様からの質問への回答をAIがサポートします</div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="flex gap-2">
              <div className="bg-white border p-3 rounded-2xl rounded-tl-sm text-sm text-gray-700 shadow-sm max-w-[85%] leading-relaxed">
                お疲れ様です！お客様からどんな質問を受けましたか？<br/>
                マニュアルや注意事項を元にご案内方法をお答えします！<br/>
                <span className="text-xs text-gray-500 mt-2 block">例：「トイレはどこですか？」「ビールのサイズは何がありますか？」など</span>
              </div>
            </div>

            {chatHistory.map((chat, i) => (
              <div key={i} className={`flex gap-2 ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-3 rounded-2xl text-sm shadow-sm max-w-[85%] whitespace-pre-wrap ${
                  chat.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-sm' 
                    : 'bg-white border text-gray-700 rounded-tl-sm'
                }`}>
                  {chat.text}
                </div>
              </div>
            ))}
            {isAsking && (
               <div className="flex gap-2 justify-start">
                 <div className="bg-white border p-3 rounded-2xl rounded-tl-sm text-sm text-gray-700 shadow-sm flex gap-1 items-center h-10">
                   <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                   <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                   <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                 </div>
               </div>
            )}
          </div>

          <div className="bg-white p-3 border-t flex gap-2 items-center shadow-[0_-5px_15px_rgba(0,0,0,0.05)]">
            <input 
              type="text" 
              className="flex-1 border bg-gray-50 rounded-full px-4 py-3 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-colors"
              placeholder="お客様からの質問を入力してください"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAskBot()}
            />
            <button 
              className={`p-3 rounded-full flex items-center justify-center transition-colors shadow-sm ${question.trim() ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
              onClick={handleAskBot}
              disabled={!question.trim() || isAsking}
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}