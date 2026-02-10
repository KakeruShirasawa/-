import React, { useState, useEffect } from 'react';
import { Card, Input, Select, Button, Badge } from '../ui/common';
import { BANK_OPTIONS, EXPERIENCE_OPTIONS } from '../../constants';
import { validateProfile } from '../../services/geminiService';
import { AlertTriangle, Check, Info, X, FileText, ExternalLink } from 'lucide-react';

export default function StaffProfile({ user, onUpdateUser }: any) {
  const [formData, setFormData] = useState({
    name: user.name || '',
    nameKana: user.nameKana || '',
    postalCode: user.postalCode || '',
    address: user.address || '',
    nearestStations: user.nearestStations && user.nearestStations.length > 0 ? user.nearestStations : [''],
    phone: user.phone || '',
    bankName: user.bankName || '',
    bankNameOther: '',
    branchName: user.branchName || '',
    branchCode: user.branchCode || '',
    accountType: user.accountType || '普通',
    accountNumber: user.accountNumber || '',
    experience: user.experience || [],
  });

  useEffect(() => {
    if (user.bankName && !BANK_OPTIONS.includes(user.bankName)) {
      setFormData(prev => ({ ...prev, bankName: 'その他', bankNameOther: user.bankName }));
    }
  }, [user]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [aiWarnings, setAiWarnings] = useState<string[]>([]);
  const [isValidating, setIsValidating] = useState(false);
  const [validationSuccess, setValidationSuccess] = useState(false);
  const [isSearchingZip, setIsSearchingZip] = useState(false);

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleStationChange = (index: number, value: string) => {
    const newStations = [...formData.nearestStations];
    newStations[index] = value;
    handleChange('nearestStations', newStations);
  };

  const addStation = () => {
    handleChange('nearestStations', [...formData.nearestStations, '']);
  };

  const removeStation = (index: number) => {
    const newStations = formData.nearestStations.filter((_: any, i: number) => i !== index);
    handleChange('nearestStations', newStations.length > 0 ? newStations : ['']);
  };

  const handlePostalCodeChange = async (e: any) => {
    const val = e.target.value;
    handleChange('postalCode', val);
    
    // ハイフンを取り除いて7桁の数字かチェック
    const cleanVal = val.replace(/-/g, '');
    if (cleanVal.length === 7) {
      setIsSearchingZip(true);
      try {
        const response = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${cleanVal}`);
        const data = await response.json();
        if (data.status === 200 && data.results && data.results.length > 0) {
          const result = data.results[0];
          // 都道府県 + 市区町村 + 町域 を結合
          const addressStr = `${result.address1}${result.address2}${result.address3}`;
          handleChange('address', addressStr);
        }
      } catch (err) {
        console.error("郵便番号検索エラー:", err);
      } finally {
        setIsSearchingZip(false);
      }
    }
  };

  const handleExpChange = (exp: string) => {
    setFormData(prev => {
      const current = prev.experience;
      if (current.includes(exp)) {
        return { ...prev, experience: current.filter((e: string) => e !== exp) };
      } else {
        return { ...prev, experience: [...current, exp] };
      }
    });
  };

  const handleAICheck = async () => {
    setIsValidating(true);
    setValidationSuccess(false);
    setErrors({});
    setAiWarnings([]);
    
    const finalBankName = formData.bankName === 'その他' ? formData.bankNameOther : formData.bankName;
    const dataToCheck = { ...formData, bankName: finalBankName };
    
    const result = await validateProfile(dataToCheck);
    
    if (!result.isValid && result.errors.length > 0) {
      const newErrors: Record<string, string> = {};
      const warnings: string[] = [];
      result.errors.forEach(e => {
        newErrors[e.field] = e.message;
        warnings.push(e.message);
      });
      setErrors(newErrors);
      setAiWarnings(warnings);
    } else {
      setValidationSuccess(true);
    }
    setIsValidating(false);
  };

  const handleSave = () => {
    const requiredFields = ['name', 'nameKana', 'phone', 'bankName', 'branchName', 'accountNumber'];
    let hasError = false;
    const newErrors: Record<string, string> = {};
    
    requiredFields.forEach(f => {
      if (!(formData as any)[f]) {
        newErrors[f] = '必須項目です';
        hasError = true;
      }
    });
    if (formData.bankName === 'その他' && !formData.bankNameOther) {
      newErrors['bankNameOther'] = '銀行名を入力してください';
      hasError = true;
    }

    if (hasError) {
      setErrors(newErrors);
      setAiWarnings([]); // 必須エラーが出た場合はAI警告を隠す
      alert('必須項目が入力されていません。赤字の箇所を確認してください。');
      return;
    }

    const finalBankName = formData.bankName === 'その他' ? formData.bankNameOther : formData.bankName;
    
    // 空文字の最寄り駅はフィルターして取り除く
    const cleanStations = formData.nearestStations.filter(s => s.trim() !== '');

    onUpdateUser({
      ...formData,
      nearestStations: cleanStations,
      bankName: finalBankName,
      isProfileComplete: true
    });
    setAiWarnings([]);
    alert('プロフィールを保存しました。');
  };

  return (
    // 保存ボタンが下部に固定されるため、隠れないように pb-48 を追加して最下部に余裕を持たせる
    <div className="space-y-4 pb-48">
      <div className="flex justify-between items-end mb-2">
        <h2 className="font-bold text-lg text-gray-800">個人情報の登録・更新</h2>
        <Badge color="blue">社員コード: {user.code}</Badge>
      </div>

      {!user.isProfileComplete && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 text-sm text-yellow-800 flex gap-2 rounded">
          <Info className="flex-shrink-0 mt-0.5" size={18} />
          <p>シフトを提出するには、基本情報と口座情報の登録が必須です。入力後、保存してください。</p>
        </div>
      )}

      <Card>
        <h3 className="font-bold mb-4 text-gray-700 border-b pb-2">基本情報</h3>
        <Input label="氏名 *" value={formData.name} onChange={(e: any) => handleChange('name', e.target.value)} error={errors.name} />
        <Input label="フリガナ *" value={formData.nameKana} onChange={(e: any) => handleChange('nameKana', e.target.value)} error={errors.nameKana} />
        
        <div className="mb-4">
          <div className="flex items-end gap-2">
            <Input 
              label="郵便番号" 
              placeholder="1234567 (ハイフンなし)"
              value={formData.postalCode} 
              onChange={handlePostalCodeChange} 
              error={errors.postalCode} 
              className="w-full"
            />
            {isSearchingZip && <span className="text-xs text-indigo-600 mb-6 whitespace-nowrap animate-pulse">検索中...</span>}
          </div>
          
          <label className="block text-sm font-medium text-gray-700 mb-1">住所</label>
          <p className="text-xs text-red-500 mb-1">※アパート・マンション名、部屋番号までしっかりご記入ください</p>
          <textarea
            className={`w-full border rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[80px] ${errors.address ? 'border-red-500' : 'border-gray-300'}`}
            placeholder="東京都〇〇区〇〇 1-2-3 メゾン〇〇 101号室"
            value={formData.address}
            onChange={(e) => handleChange('address', e.target.value)}
          />
          {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address}</p>}
        </div>

        <Input label="電話番号 *" type="tel" value={formData.phone} onChange={(e: any) => handleChange('phone', e.target.value)} error={errors.phone} />
      </Card>

      <Card>
        <h3 className="font-bold mb-4 text-gray-700 border-b pb-2">アクセス情報・経路登録</h3>
        <p className="text-xs text-gray-500 mb-3">現場への移動時間を考慮するため、よく使う経路を登録してください。</p>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">最寄り駅</label>
          <p className="text-xs text-gray-500 mb-2">複数ある場合は「追加」ボタンから入力してください。</p>
          {formData.nearestStations.map((station, index) => (
            <div key={index} className="flex gap-2 mb-2 items-center">
              <input
                className="flex-1 border border-gray-300 rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="例: 新宿駅"
                value={station}
                onChange={(e) => handleStationChange(index, e.target.value)}
              />
              {formData.nearestStations.length > 1 && (
                <button 
                  onClick={() => removeStation(index)}
                  className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                >
                  <X size={20} />
                </button>
              )}
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addStation} className="text-xs py-1 mt-1">＋ 最寄り駅を追加</Button>
        </div>
      </Card>

      <Card>
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="font-bold text-gray-700">給与振込口座</h3>
          <span className="text-xs text-red-500 font-bold bg-red-50 px-2 py-1 rounded">※必ずご本人の名義を登録してください</span>
        </div>
        <Select label="銀行名 *" options={BANK_OPTIONS} value={formData.bankName} onChange={(e: any) => handleChange('bankName', e.target.value)} error={errors.bankName} />
        {formData.bankName === 'その他' && (
          <Input label="その他の銀行名 *" placeholder="銀行名を入力してください" value={formData.bankNameOther} onChange={(e: any) => handleChange('bankNameOther', e.target.value)} error={errors.bankNameOther} />
        )}
        <div className="flex gap-2">
          <Input label="支店名 *" className="w-1/2" value={formData.branchName} onChange={(e: any) => handleChange('branchName', e.target.value)} error={errors.branchName} />
          <Input label="支店番号" className="w-1/2" value={formData.branchCode} onChange={(e: any) => handleChange('branchCode', e.target.value)} error={errors.branchCode} />
        </div>
        <div className="flex gap-2">
          <Select label="口座種別" className="w-1/3" options={['普通', '当座']} value={formData.accountType} onChange={(e: any) => handleChange('accountType', e.target.value)} />
          <Input label="口座番号 *" className="w-2/3" placeholder="7桁の数字" value={formData.accountNumber} onChange={(e: any) => handleChange('accountNumber', e.target.value)} error={errors.accountNumber} />
        </div>
      </Card>

      <Card>
        <h3 className="font-bold mb-4 text-gray-700 border-b pb-2">経験・スキル</h3>
        <p className="text-xs text-gray-500 mb-3">経験のある業務にチェックを入れてください。シフト配置の参考にします。</p>
        <div className="grid grid-cols-2 gap-2">
          {EXPERIENCE_OPTIONS.map(exp => (
            <label key={exp} className="flex items-center space-x-2 text-sm bg-gray-50 p-2 rounded border cursor-pointer hover:bg-indigo-50">
              <input 
                type="checkbox" 
                checked={formData.experience.includes(exp)}
                onChange={() => handleExpChange(exp)}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span className="leading-tight text-gray-800 font-medium">{exp}</span>
            </label>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="font-bold mb-4 text-gray-700 border-b pb-2">利用規約・就業規則の確認</h3>
        <p className="text-xs text-gray-500 mb-3">入社時に同意いただいた規約等は以下からいつでもご確認いただけます。</p>
        <div className="space-y-3">
          <a 
            href="https://www.bf-c.co.jp/#privacy" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center justify-between text-indigo-700 hover:text-indigo-900 bg-indigo-50 p-3 rounded border border-indigo-100 transition-colors"
          >
            <span className="flex items-center gap-2 text-sm font-bold"><FileText size={16} /> 個人情報保護方針</span>
            <ExternalLink size={16} />
          </a>
          <a 
            href="https://drive.google.com/file/d/14TKonaRG1yIOLgvjTCwwjwNXhUinQGBO/view?usp=drive_link" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center justify-between text-indigo-700 hover:text-indigo-900 bg-indigo-50 p-3 rounded border border-indigo-100 transition-colors"
          >
            <span className="flex items-center gap-2 text-sm font-bold"><FileText size={16} /> 雇用に関する就業規則</span>
            <ExternalLink size={16} />
          </a>
        </div>
      </Card>

      <div className="sticky bottom-20 bg-white/90 backdrop-blur p-4 border-t rounded-t-xl shadow-lg -mx-4 px-4 z-20">
        {validationSuccess && (
          <div className="mb-3 text-sm text-green-700 flex items-center gap-1 bg-green-50 p-2 rounded">
            <Check size={16} /> AIチェック完了：問題は見つかりませんでした。
          </div>
        )}

        {aiWarnings.length > 0 && (
          <div className="mb-3 text-sm text-orange-700 flex flex-col gap-1 bg-orange-50 p-3 rounded border border-orange-200">
            <div className="flex items-center gap-1 font-bold">
              <AlertTriangle size={16} className="flex-shrink-0" />
              AIによる確認事項があります
            </div>
            <ul className="list-disc ml-5 text-xs">
              {aiWarnings.map((warn, i) => <li key={i}>{warn}</li>)}
            </ul>
            <p className="text-xs mt-2 font-bold text-orange-800 bg-orange-100 p-1.5 rounded inline-block w-fit">
              ※会社指定口座などで内容に間違いがない場合は、無視して保存できます。
            </p>
          </div>
        )}

        {Object.keys(errors).length > 0 && aiWarnings.length === 0 && (
          <div className="mb-3 text-sm text-red-600 flex items-start gap-1 bg-red-50 p-2 rounded border border-red-200">
            <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-bold">入力内容に不備があります</p>
              <ul className="list-disc ml-4 text-xs mt-1">
                {Object.values(errors).map((err, i) => <li key={i}>{err}</li>)}
              </ul>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button variant="outline" className="w-1/3 text-xs flex flex-col items-center justify-center py-2 leading-tight" onClick={handleAICheck} disabled={isValidating}>
            {isValidating ? 'チェック中...' : 'AIで\n入力チェック'}
          </Button>
          <Button 
            className={`w-2/3 text-lg transition-colors ${aiWarnings.length > 0 ? 'bg-orange-500 hover:bg-orange-600' : ''}`} 
            onClick={handleSave}
          >
            {aiWarnings.length > 0 ? '無視して保存する' : '保存して完了'}
          </Button>
        </div>
      </div>
    </div>
  );
}