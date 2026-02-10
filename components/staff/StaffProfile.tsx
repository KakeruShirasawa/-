import React, { useState, useEffect } from 'react';
import { Card, Input, Select, Button, Badge } from '../ui/common';
import { BANK_OPTIONS, EXPERIENCE_OPTIONS } from '../../constants';
import { validateProfile } from '../../services/geminiService';
import { AlertTriangle, Check, Info, FileText, ExternalLink, X, Plus } from 'lucide-react';

export default function StaffProfile({ user, onUpdateUser }: any) {
  const splitName = (fullName: string) => {
    if (!fullName) return { sei: '', mei: '' };
    const parts = fullName.split(/[ 　]+/);
    if (parts.length >= 2) {
      return { sei: parts[0], mei: parts.slice(1).join(' ') };
    }
    return { sei: fullName, mei: '' };
  };

  const initialName = splitName(user.name);
  const initialKana = splitName(user.nameKana);

  const [formData, setFormData] = useState({
    code: user.code || '',
    sei: initialName.sei,
    mei: initialName.mei,
    seiKana: initialKana.sei,
    meiKana: initialKana.mei,
    occupation: user.occupation || '',
    schoolGrade: user.schoolGrade || '',
    postalCode: user.postalCode || '',
    address: user.address || '',
    phone: user.phone || '',
    nearestStations: user.nearestStations && user.nearestStations.length > 0 ? user.nearestStations : [''],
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
    setValidationSuccess(false);
    setAiWarnings([]);
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handlePostalCodeChange = async (e: any) => {
    const val = e.target.value;
    handleChange('postalCode', val);
    
    const cleanVal = val.replace(/-/g, '');
    if (cleanVal.length === 7) {
      setIsSearchingZip(true);
      try {
        const response = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${cleanVal}`);
        const data = await response.json();
        if (data.status === 200 && data.results && data.results.length > 0) {
          const result = data.results[0];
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
      let newExp;
      if (current.includes(exp)) {
        newExp = current.filter((e: string) => e !== exp);
      } else {
        newExp = [...current, exp];
      }
      setValidationSuccess(false);
      setAiWarnings([]);
      return { ...prev, experience: newExp };
    });
  };

  const runManualValidation = () => {
    const requiredFields = ['code', 'sei', 'mei', 'seiKana', 'meiKana', 'phone', 'bankName', 'branchName', 'branchCode', 'accountNumber', 'occupation'];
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
    
    const isStudent = ['高校生', '専門・短大生', '大学生', '大学院生'].includes(formData.occupation);
    if (isStudent && !formData.schoolGrade) {
      newErrors['schoolGrade'] = '必須項目です';
      hasError = true;
    }

    setErrors(newErrors);

    if (hasError) {
      setTimeout(() => {
        const errorKeys = Object.keys(newErrors);
        if (errorKeys.length > 0) {
          const firstErrorId = `field-${errorKeys[0]}`;
          const el = document.getElementById(firstErrorId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.focus();
          }
        }
      }, 100);
    }
    return !hasError;
  };

  const handleAICheck = async () => {
    if (!runManualValidation()) {
      alert('必須項目が入力されていません。赤字の箇所を確認してください。');
      return;
    }

    setIsValidating(true);
    setValidationSuccess(false);
    setAiWarnings([]);
    
    const finalBankName = formData.bankName === 'その他' ? formData.bankNameOther : formData.bankName;
    const fullName = `${formData.sei} ${formData.mei}`;
    const fullKana = `${formData.seiKana} ${formData.meiKana}`;
    
    const dataToCheck = { ...formData, name: fullName, nameKana: fullKana, bankName: finalBankName };
    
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
      setIsValidating(false);

      setTimeout(() => {
        if (result.errors.length > 0) {
          const el = document.getElementById(`field-${result.errors[0].field}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);

    } else {
      setValidationSuccess(true);
      setIsValidating(false);

      onUpdateUser({
        ...formData,
        name: fullName,
        nameKana: fullKana,
        bankName: finalBankName,
        isProfileComplete: true
      });
      alert('プロフィールの登録・更新が完了しました。');
    }
  };

  const handleSaveWithWarnings = () => {
    const finalBankName = formData.bankName === 'その他' ? formData.bankNameOther : formData.bankName;
    const fullName = `${formData.sei} ${formData.mei}`;
    const fullKana = `${formData.seiKana} ${formData.meiKana}`;

    onUpdateUser({
      ...formData,
      name: fullName,
      nameKana: fullKana,
      bankName: finalBankName,
      isProfileComplete: true
    });
    setAiWarnings([]);
    alert('プロフィールの登録・更新が完了しました。');
  };

  return (
    <div className="space-y-4 pb-48">
      <div className="flex justify-between items-end mb-2">
        <h2 className="font-bold text-lg text-gray-800">個人情報の登録・更新</h2>
        <Badge color="blue">プロフィール設定</Badge>
      </div>

      {!user.isProfileComplete && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 text-sm text-yellow-800 flex gap-2 rounded">
          <Info className="flex-shrink-0 mt-0.5" size={18} />
          <p>シフトを提出するには、基本情報と口座情報の登録が必須です。不足している項目を入力後、保存してください。</p>
        </div>
      )}

      <Card>
        <h3 className="font-bold mb-4 text-gray-700 border-b pb-2">基本情報</h3>
        <div className="mb-4 w-full">
          <label className="block text-sm font-bold text-gray-800 mb-1">社員コード</label>
          <input
            className="w-full border rounded p-2 outline-none text-gray-500 bg-gray-200 border-gray-300 font-mono cursor-not-allowed"
            value={formData.code}
            readOnly
            disabled
            title="社員コードは管理者によって付与されるため変更できません"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <Input id="field-sei" label="姓 *" placeholder="例: 山田" value={formData.sei} onChange={(e: any) => handleChange('sei', e.target.value)} error={errors.sei} />
          <Input id="field-mei" label="名 *" placeholder="例: 太郎" value={formData.mei} onChange={(e: any) => handleChange('mei', e.target.value)} error={errors.mei} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input id="field-seiKana" label="セイ *" placeholder="例: ヤマダ" value={formData.seiKana} onChange={(e: any) => handleChange('seiKana', e.target.value)} error={errors.seiKana} />
          <Input id="field-meiKana" label="メイ *" placeholder="例: タロウ" value={formData.meiKana} onChange={(e: any) => handleChange('meiKana', e.target.value)} error={errors.meiKana} />
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <Select 
            id="field-occupation"
            label="職業・属性 *" 
            value={formData.occupation} 
            onChange={(e:any) => handleChange('occupation', e.target.value)} 
            options={['高校生', '専門・短大生', '大学生', '大学院生', 'フリーター', '社会人', 'その他']} 
            error={errors.occupation} 
          />
          {['高校生', '専門・短大生', '大学生', '大学院生'].includes(formData.occupation) && (
            <Select 
              id="field-schoolGrade"
              label="学年 *" 
              value={formData.schoolGrade} 
              onChange={(e:any) => handleChange('schoolGrade', e.target.value)} 
              options={['1年', '2年', '3年', '4年', '5年', '6年']} 
              error={errors.schoolGrade} 
            />
          )}
        </div>

        <Input id="field-phone" label="電話番号 *" type="tel" value={formData.phone} onChange={(e: any) => handleChange('phone', e.target.value)} error={errors.phone} />
        
        <div className="border-t border-gray-100 mt-4 pt-4">
          <div className="flex items-end gap-2">
            <Input 
              id="field-postalCode"
              label="郵便番号" 
              placeholder="1234567 (ハイフンなし)"
              value={formData.postalCode} 
              onChange={handlePostalCodeChange} 
              error={errors.postalCode} 
              className="w-full"
            />
            {isSearchingZip && <span className="text-xs text-indigo-600 mb-6 whitespace-nowrap animate-pulse">検索中...</span>}
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">住所</label>
            <p className="text-xs text-red-500 mb-1">※アパート・マンション名、部屋番号までしっかりご記入ください</p>
            <textarea
              id="field-address"
              className={`w-full border rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none min-h-[80px] ${errors.address ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="東京都〇〇区〇〇 1-2-3 メゾン〇〇 101号室"
              value={formData.address}
              onChange={(e) => handleChange('address', e.target.value)}
            />
            {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address}</p>}
          </div>

          <div className="mb-4 border-t border-gray-100 pt-4">
            <label className="block text-sm font-bold text-gray-800 mb-1">最寄り駅 (複数可)</label>
            {formData.nearestStations.map((station: string, idx: number) => (
              <div key={idx} className="flex items-center gap-2 mb-2">
                <input 
                  className="w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900 bg-white"
                  placeholder="例: 新宿駅"
                  value={station}
                  onChange={(e) => {
                    const newStations = [...formData.nearestStations];
                    newStations[idx] = e.target.value;
                    handleChange('nearestStations', newStations);
                  }}
                />
                {formData.nearestStations.length > 1 && (
                  <button type="button" onClick={() => {
                    const newStations = formData.nearestStations.filter((_, i) => i !== idx);
                    handleChange('nearestStations', newStations);
                  }} className="text-red-500 hover:bg-red-50 p-2 rounded transition-colors"><X size={20}/></button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => handleChange('nearestStations', [...formData.nearestStations, ''])} className="text-sm font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 mt-1 bg-indigo-50 px-3 py-1.5 rounded transition-colors w-fit">
              <Plus size={16}/> 最寄り駅を追加
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="font-bold text-gray-700">給与振込口座</h3>
          <span className="text-xs text-red-500 font-bold bg-red-50 px-2 py-1 rounded">※必ずご本人の名義を登録してください</span>
        </div>
        <Select id="field-bankName" label="銀行名 *" options={BANK_OPTIONS} value={formData.bankName} onChange={(e: any) => handleChange('bankName', e.target.value)} error={errors.bankName} />
        {formData.bankName === 'その他' && (
          <Input id="field-bankNameOther" label="その他の銀行名 *" placeholder="銀行名を入力してください" value={formData.bankNameOther} onChange={(e: any) => handleChange('bankNameOther', e.target.value)} error={errors.bankNameOther} />
        )}
        <div className="flex gap-2">
          <Input id="field-branchName" label="支店名 *" className="w-1/2" value={formData.branchName} onChange={(e: any) => handleChange('branchName', e.target.value)} error={errors.branchName} />
          <Input id="field-branchCode" label="支店番号 *" className="w-1/2" placeholder="数字3桁" value={formData.branchCode} onChange={(e: any) => handleChange('branchCode', e.target.value)} error={errors.branchCode} />
        </div>
        <div className="flex gap-2">
          <Select id="field-accountType" label="口座種別" className="w-1/3" options={['普通', '当座']} value={formData.accountType} onChange={(e: any) => handleChange('accountType', e.target.value)} />
          <Input id="field-accountNumber" label="口座番号 *" className="w-2/3" placeholder="7桁の数字" value={formData.accountNumber} onChange={(e: any) => handleChange('accountNumber', e.target.value)} error={errors.accountNumber} />
        </div>
      </Card>

      <Card>
        <h3 className="font-bold mb-4 text-gray-700 border-b pb-2">経験・スキル</h3>
        <p className="text-xs text-gray-500 mb-3">経験のある業務にチェックを入れてください。シフト配置の参考にします。</p>
        <div className="flex flex-wrap gap-2">
          {EXPERIENCE_OPTIONS.map(exp => (
            <label key={exp} className="flex items-center space-x-2 text-sm bg-gray-50 p-2 rounded border cursor-pointer hover:bg-indigo-50 flex-1 min-w-[45%]">
              <input 
                type="checkbox" 
                checked={formData.experience.includes(exp)}
                onChange={() => handleExpChange(exp)}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span className="leading-tight text-gray-800 font-medium whitespace-nowrap">{exp}</span>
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
            <Check size={16} /> 保存完了：プロフィールの登録・更新が完了しました。
          </div>
        )}

        {aiWarnings.length > 0 && (
          <div className="mb-3 text-sm text-orange-700 flex flex-col gap-1 bg-orange-50 p-3 rounded border border-orange-200">
            <div className="flex items-center gap-1 font-bold">
              <AlertTriangle size={16} className="flex-shrink-0" />
              入力内容に不自然な点があります
            </div>
            <ul className="list-disc ml-5 text-xs font-medium">
              {aiWarnings.map((warn, i) => <li key={i}>{warn}</li>)}
            </ul>
            <p className="text-xs mt-2 font-bold text-orange-800 bg-orange-100 p-1.5 rounded inline-block w-fit">
              ※間違いがない場合は、警告を無視して保存できます。
            </p>
          </div>
        )}

        {!validationSuccess && aiWarnings.length === 0 ? (
          <Button 
            className="w-full text-lg py-3 shadow-md" 
            onClick={handleAICheck} 
            disabled={isValidating}
          >
            {isValidating ? 'チェック中...' : 'AIで入力内容をチェックして保存'}
          </Button>
        ) : aiWarnings.length > 0 ? (
          <Button 
            className="w-full text-lg py-3 shadow-md bg-orange-500 hover:bg-orange-600 transition-colors" 
            onClick={handleSaveWithWarnings}
          >
            警告を無視して保存する
          </Button>
        ) : null}
      </div>
    </div>
  );
}
