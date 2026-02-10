import React, { useState } from 'react';
import { Card, Button } from './ui/common';
import { FileText, ExternalLink, CheckSquare, Square } from 'lucide-react';

export default function TermsAgreement({ onAgree }: { onAgree: () => void }) {
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [agreedRules, setAgreedRules] = useState(false);

  const canProceed = agreedPrivacy && agreedRules;

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4 font-sans">
      <Card className="w-full max-w-md p-6 shadow-xl border-t-4 border-indigo-600">
        <h1 className="text-xl font-bold text-gray-800 mb-2 text-center">利用開始前の確認事項</h1>
        <p className="text-sm text-gray-600 mb-6 text-center">
          BFCイベントアプリをご利用いただく前に、以下の「個人情報保護方針」および「就業規則」を必ずご確認ください。
        </p>

        <div className="space-y-4 mb-8">
          <div className="border border-indigo-100 rounded p-4 bg-indigo-50/30">
            <a 
              href="https://www.bf-c.co.jp/#privacy" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-between text-indigo-700 hover:text-indigo-900 font-bold mb-3 bg-white p-3 rounded shadow-sm border"
            >
              <span className="flex items-center gap-2"><FileText size={18} /> 個人情報保護方針</span>
              <ExternalLink size={16} />
            </a>
            {/* labelタグのデフォルト挙動との競合を避けるため、divタグに変更し全体をクリッカブルにする */}
            <div 
              className="flex items-start gap-2 cursor-pointer mt-2 text-sm text-gray-700"
              onClick={() => setAgreedPrivacy(!agreedPrivacy)}
            >
              <div className={`mt-0.5 flex-shrink-0 transition-colors ${agreedPrivacy ? 'text-indigo-600' : 'text-gray-400'}`}>
                {agreedPrivacy ? <CheckSquare size={20} /> : <Square size={20} />}
              </div>
              <span className="select-none leading-snug">
                個人情報保護方針を確認し、内容に同意します。
              </span>
            </div>
          </div>

          <div className="border border-indigo-100 rounded p-4 bg-indigo-50/30">
            <a 
              href="https://drive.google.com/file/d/14TKonaRG1yIOLgvjTCwwjwNXhUinQGBO/view?usp=drive_link" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-between text-indigo-700 hover:text-indigo-900 font-bold mb-3 bg-white p-3 rounded shadow-sm border"
            >
              <span className="flex items-center gap-2"><FileText size={18} /> 雇用に関する就業規則</span>
              <ExternalLink size={16} />
            </a>
            <div 
              className="flex items-start gap-2 cursor-pointer mt-2 text-sm text-gray-700"
              onClick={() => setAgreedRules(!agreedRules)}
            >
              <div className={`mt-0.5 flex-shrink-0 transition-colors ${agreedRules ? 'text-indigo-600' : 'text-gray-400'}`}>
                {agreedRules ? <CheckSquare size={20} /> : <Square size={20} />}
              </div>
              <span className="select-none leading-snug">
                就業規則を確認し、内容に同意します。
              </span>
            </div>
          </div>
        </div>

        <Button 
          className={`w-full py-4 text-lg font-bold transition-all ${canProceed ? 'bg-indigo-600 hover:bg-indigo-700 shadow-lg' : 'bg-gray-300 text-gray-500'}`}
          disabled={!canProceed} 
          onClick={onAgree}
        >
          同意してアプリを利用する
        </Button>
      </Card>
    </div>
  );
}