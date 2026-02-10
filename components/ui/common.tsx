import React from 'react';
import { X } from 'lucide-react';

export const Button = ({ children, variant = 'primary', className = '', ...props }: any) => {
  const baseStyle = "px-4 py-2 rounded font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
  const variants: any = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700",
    secondary: "bg-gray-200 text-gray-900 hover:bg-gray-300",
    outline: "border-2 border-indigo-600 text-indigo-700 hover:bg-indigo-50",
    danger: "bg-red-600 text-white hover:bg-red-700"
  };
  
  return (
    <button className={`${baseStyle} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export const Input = React.forwardRef(({ className = '', label, error, ...props }: any, ref) => {
  return (
    <div className="mb-4 w-full">
      {label && <label className="block text-sm font-bold text-gray-800 mb-1">{label}</label>}
      <input
        ref={ref}
        className={`w-full border rounded p-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-gray-900 bg-white placeholder-gray-400 ${error ? 'border-red-500 bg-red-50' : 'border-gray-300'} ${className}`}
        {...props}
      />
      {error && <p className="text-red-600 text-sm mt-1 font-medium">{error}</p>}
    </div>
  );
});

export const Select = React.forwardRef(({ className = '', label, error, options = [], ...props }: any, ref) => {
  return (
    <div className="mb-4 w-full">
      {label && <label className="block text-sm font-bold text-gray-800 mb-1">{label}</label>}
      <select
        ref={ref}
        className={`w-full border rounded p-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-gray-900 bg-white ${error ? 'border-red-500' : 'border-gray-300'} ${className}`}
        {...props}
      >
        <option value="">選択してください</option>
        {options.map((opt: string | {value: string, label: string}) => {
          if (typeof opt === 'string') {
            return <option key={opt} value={opt}>{opt}</option>;
          }
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
      {error && <p className="text-red-600 text-sm mt-1 font-medium">{error}</p>}
    </div>
  );
});

export const Card = ({ children, className = '' }: any) => {
  return (
    <div className={`bg-white rounded-lg shadow border border-gray-100 p-4 ${className}`}>
      {children}
    </div>
  );
};

export const Badge = ({ children, color = 'blue', className = '' }: any) => {
  const colors: any = {
    blue: 'bg-blue-100 text-blue-900 border border-blue-200',
    green: 'bg-green-100 text-green-900 border border-green-200',
    red: 'bg-red-100 text-red-900 border border-red-200',
    yellow: 'bg-yellow-100 text-yellow-900 border border-yellow-300',
    gray: 'bg-gray-100 text-gray-900 border border-gray-300',
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-bold ${colors[color]} ${className}`}>
      {children}
    </span>
  );
};

export const Modal = ({ isOpen, onClose, title, children, fullScreen = false }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className={`bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden ${fullScreen ? 'w-full h-full' : 'w-full max-w-lg max-h-[90vh]'}`}>
        <div className="flex justify-between items-center p-4 border-b border-gray-300 bg-gray-50">
          <h2 className="font-bold text-lg text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-200 rounded-full transition-colors text-gray-600">
            <X size={20} />
          </button>
        </div>
        <div className="p-4 overflow-y-auto flex-1 bg-white">
          {children}
        </div>
      </div>
    </div>
  );
};