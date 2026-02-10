import React, { useState } from 'react';
import { Card, Button, Modal } from '../ui/common';
import { DUMMY_STAFF } from '../../constants';
import { FileSpreadsheet, Download, Upload, FileText, Send, Eye, CheckSquare, Square, Clock } from 'lucide-react';

export default function PayrollManager() {
  const [activeTab, setActiveTab] = useState('export');
  const [isProcessingPdf, setIsProcessingPdf] = useState(false);
  const [progress, setProgress] = useState(0);
  const [processedPdfs, setProcessedPdfs] = useState<any[]>([]);
  const [checkedPdfs, setCheckedPdfs] = useState<string[]>([]);
  const [previewPdf, setPreviewPdf] = useState<any>(null);
  
  // 公開日時の状態管理
  const [publishDateTime, setPublishDateTime] = useState('');

  const downloadTransferExcel = () => {
    const header = "社員コード,氏名(半角カナ),銀行名,支店番号,口座種別,口座番号\n";
    const rows = DUMMY_STAFF.map(s => {
      const kana = s.nameKana.replace(/　/g, ' ').replace(/ /g, ' ');
      return `${s.code},${kana},${s.bankName},${s.branchCode},${s.accountType},${s.accountNumber}`;
    }).join("\n");
    
    const blob = new Blob([header + rows], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transfer_list.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePdfUpload = (e: any) => {
    if (e.target.files.length === 0) return;
    setIsProcessingPdf(true);
    setProgress(0);
    
    const timer = setInterval(() => {
      setProgress(p => {
        if (p >= 100) {
          clearInterval(timer);
          setIsProcessingPdf(false);
          setProcessedPdfs(DUMMY_STAFF.map(s => ({
            id: s.id,
            name: s.name,
            code: s.code,
            filename: `${s.name}_10月度給与明細.pdf`
          })));
          return 100;
        }
        return p + 10;
      });
    }, 300);
  };

  const toggleCheck = (id: string) => {
    setCheckedPdfs(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const toggleAllChecks = () => {
    if (checkedPdfs.length === processedPdfs.length) {
      setCheckedPdfs([]);
    } else {
      setCheckedPdfs(processedPdfs.map(p => p.id));
    }
  };

  const handleSendPayslips = () => {
    if (checkedPdfs.length === 0) return alert('配信する明細を選択してください。');

    if (publishDateTime) {
      const dateObj = new Date(publishDateTime);
      const formattedDate = `${dateObj.getMonth() + 1}月${dateObj.getDate()}日 ${dateObj.getHours()}:${dateObj.getMinutes().toString().padStart(2, '0')}`;
      alert(`選択した ${checkedPdfs.length} 名の給与明細を、${formattedDate} に公開予約しました。\n（設定された日時にアプリへ表示され、プッシュ通知が飛びます）`);
    } else {
      alert(`選択した ${checkedPdfs.length} 名に給与明細を即時公開し、プッシュ通知を送信しました。`);
    }

    // 送信済みのものをリストから消すなどの処理
    setProcessedPdfs(prev => prev.filter(p => !checkedPdfs.includes(p.id)));
    setCheckedPdfs([]);
    setPublishDateTime(''); // リセット
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">給与・経理・帳票管理</h2>

      <div className="flex border-b mb-6">
        <button 
          className={`px-4 py-2 font-bold ${activeTab === 'export' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500'}`}
          onClick={() => setActiveTab('export')}
        >帳票・データ出力</button>
        <button 
          className={`px-4 py-2 font-bold ${activeTab === 'pdf' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500'}`}
          onClick={() => setActiveTab('pdf')}
        >給与明細PDF分割・配信</button>
      </div>

      {activeTab === 'export' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="flex flex-col h-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-green-100 text-green-700 p-3 rounded-lg"><FileSpreadsheet size={24} /></div>
              <div>
                <h3 className="font-bold text-lg">社労士提出用データ</h3>
                <p className="text-xs text-gray-500">勤怠データ、通勤費自動計算を含むシート</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-6 flex-1">
              Google Maps API を用いて算出した通勤費、深夜労働時間、総労働時間などが自動計算されたスプレッドシート（Excel形式）を出力します。
            </p>
            <Button className="w-full flex justify-center items-center gap-2 bg-green-600 hover:bg-green-700">
              <Download size={18} /> Excel形式でダウンロード
            </Button>
          </Card>

          <Card className="flex flex-col h-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-blue-100 text-blue-700 p-3 rounded-lg"><FileSpreadsheet size={24} /></div>
              <div>
                <h3 className="font-bold text-lg">経理用振込シート</h3>
                <p className="text-xs text-gray-500">銀行振込システム取り込み用フォーマット</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-6 flex-1">
              氏名の半角カナ変換（姓と名の間に半角スペース）、口座情報などが全銀協フォーマット等に合わせて整理されたExcelデータを出力します。
            </p>
            <Button className="w-full flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700" onClick={downloadTransferExcel}>
              <Download size={18} /> Excel形式でダウンロード
            </Button>
          </Card>
        </div>
      )}

      {activeTab === 'pdf' && (
        <Card>
          <div className="mb-6">
            <h3 className="font-bold text-lg mb-2">給与明細PDF（結合ファイル）のアップロード</h3>
            <p className="text-sm text-gray-600 mb-4">
              社労士から送られてきた複数人分の給与明細PDFをアップロードしてください。AIが社員番号を読み取り、自動で1人1人のPDFに分割・リネームします。
            </p>
            
            <label className="border-2 border-dashed border-indigo-300 bg-indigo-50 hover:bg-indigo-100 transition-colors p-10 flex flex-col items-center justify-center rounded-lg cursor-pointer">
              <Upload size={32} className="text-indigo-500 mb-3" />
              <span className="font-bold text-indigo-700">PDFファイルを選択、またはドラッグ＆ドロップ</span>
              <span className="text-xs text-gray-500 mt-1">※モックのため、どんなファイルを選択してもデモが進行します</span>
              <input type="file" accept=".pdf" className="hidden" onChange={handlePdfUpload} />
            </label>
          </div>

          {isProcessingPdf && (
            <div className="mb-6">
              <div className="flex justify-between text-sm font-bold text-indigo-700 mb-1">
                <span>AIによる文字認識・分割処理中...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
              </div>
            </div>
          )}

          {processedPdfs.length > 0 && !isProcessingPdf && (
            <div className="mt-8 border-t pt-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-4 gap-4">
                <div>
                  <h3 className="font-bold text-lg text-green-700 flex items-center gap-2 mb-1">
                    <CheckCircle size={20} /> 分割完了 ({processedPdfs.length}件)
                  </h3>
                  <p className="text-sm text-gray-500">内容を確認し、問題なければ配信日時を指定して送信してください。</p>
                </div>
                
                <div className="flex flex-col items-end gap-2 w-full md:w-auto bg-indigo-50 p-3 rounded-lg border border-indigo-100 shadow-sm">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full">
                    <div className="flex items-center gap-1 text-indigo-900 font-bold whitespace-nowrap">
                      <Clock size={16} className="text-indigo-600" />
                      <span className="text-sm">公開日時:</span>
                    </div>
                    <input
                      type="datetime-local"
                      className="w-full sm:w-auto flex-1 border border-indigo-200 rounded p-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none text-gray-800 bg-white"
                      value={publishDateTime}
                      onChange={(e) => setPublishDateTime(e.target.value)}
                    />
                  </div>
                  <div className="w-full text-right mb-1">
                    <span className="text-[10px] text-gray-500">※未指定の場合は「今すぐ」公開されます</span>
                  </div>
                  <Button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 w-full justify-center" onClick={handleSendPayslips} disabled={checkedPdfs.length === 0}>
                    <Send size={16} /> {publishDateTime ? '指定日時に公開予約' : '今すぐ公開して通知'} ({checkedPdfs.length}件)
                  </Button>
                </div>
              </div>
              
              <div className="bg-gray-50 rounded border p-4 max-h-96 overflow-y-auto mt-2">
                <div className="flex justify-between items-center mb-2 px-2 border-b pb-2">
                  <button onClick={toggleAllChecks} className="flex items-center gap-2 text-sm text-gray-600 hover:text-indigo-600">
                    {checkedPdfs.length === processedPdfs.length ? <CheckSquare size={18}/> : <Square size={18}/>}
                    すべて選択
                  </button>
                </div>
                <ul className="space-y-2">
                  {processedPdfs.map((pdf) => {
                    const isChecked = checkedPdfs.includes(pdf.id);
                    return (
                      <li key={pdf.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-white p-3 border rounded shadow-sm text-sm gap-2">
                        <div className="flex items-center gap-3">
                          <button onClick={() => toggleCheck(pdf.id)} className={`text-${isChecked ? 'indigo-600' : 'gray-400'}`}>
                            {isChecked ? <CheckSquare size={20} /> : <Square size={20} />}
                          </button>
                          <FileText size={18} className="text-red-500" />
                          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
                            <span className="font-mono text-gray-500">{pdf.code}</span>
                            <span className="font-bold">{pdf.name}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 w-full sm:w-auto pl-10 sm:pl-0">
                          <span className="text-indigo-600 text-xs truncate max-w-[150px]">{pdf.filename}</span>
                          <button onClick={() => setPreviewPdf(pdf)} className="text-xs flex items-center gap-1 text-gray-600 hover:text-indigo-600 border px-2 py-1 rounded ml-auto">
                            <Eye size={14} /> 確認
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </Card>
      )}

      <Modal isOpen={!!previewPdf} onClose={() => setPreviewPdf(null)} title={`${previewPdf?.name} さんの明細プレビュー`}>
        <div className="bg-gray-200 p-8 flex justify-center items-center min-h-[400px]">
          <div className="bg-white p-8 w-full max-w-sm shadow-md text-center border">
            <h3 className="font-bold text-lg border-b pb-2 mb-4">給与明細書</h3>
            <p className="mb-2 text-left">{previewPdf?.code}</p>
            <p className="font-bold text-xl text-left mb-6">{previewPdf?.name} 殿</p>
            
            <table className="w-full text-sm text-left mb-6 border-collapse">
              <tbody>
                <tr className="border-b"><th className="p-2 bg-gray-50 w-1/2">基本給</th><td className="p-2 text-right">¥25,000</td></tr>
                <tr className="border-b"><th className="p-2 bg-gray-50">交通費</th><td className="p-2 text-right">¥1,000</td></tr>
                <tr className="border-b"><th className="p-2 bg-gray-50">控除額</th><td className="p-2 text-right text-red-600">-¥500</td></tr>
                <tr><th className="p-2 bg-gray-100 font-bold">差引支給額</th><td className="p-2 text-right font-bold text-lg">¥25,500</td></tr>
              </tbody>
            </table>
            
            <Button onClick={() => { toggleCheck(previewPdf.id); setPreviewPdf(null); }} className="w-full">
              確認完了 (チェックを入れる)
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

const CheckCircle = ({ size = 24, className = "" }: any) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
);
