/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { InventoryItem, ItemDetails } from '../types';
import { sound } from '../utils/audio';

interface InventoryProps {
  items: InventoryItem[];
  selectedItem: InventoryItem | null;
  onSelectItem: (item: InventoryItem | null) => void;
}

export const ITEM_DATABASE: Record<InventoryItem, ItemDetails> = {
  valve_handle: {
    id: 'valve_handle',
    name: '铸铁阀门手轮',
    description: '一个厚重的红色铁轮。用来调节管道内高压蒸汽或积水的排放。',
    iconName: 'valve',
  },
  steel_rod: {
    id: 'steel_rod',
    name: '硬化钢钎阻停杆',
    description: '一根极坚硬的粗钢棒，用来卡住松动的运转设备。',
    iconName: 'rod',
  },
  crowbar: {
    id: 'crowbar',
    name: '重型弯角翘棒',
    description: '一根锈迹斑斑却极其结实的起钉撬棍。常用于撬开封死的机械部件。',
    iconName: 'crowbar',
  },
  key: {
    id: 'key',
    name: '铜齿机械钥匙',
    description: '一枚带有咬合槽的古典机械钥匙，可用来解开机房保密锁。',
    iconName: 'key',
  },
  cables: {
    id: 'cables',
    name: '接线柱跨接电缆',
    description: '一组包裹着黄铜绝缘编织网的导电线缆，用于连通电路。',
    iconName: 'cables',
  },
  small_gear: {
    id: 'small_gear',
    name: '金黄铜小齿轮',
    description: '精密打磨的8齿小齿轮，能够灵活传递高速运动。',
    iconName: 'small_gear',
  },
  medium_gear: {
    id: 'medium_gear',
    name: '青铜防蚀中齿轮',
    description: '带有16个咬合齿轮齿的中型青铜盘，表面覆有铜绿。',
    iconName: 'medium_gear',
  },
  large_gear: {
    id: 'large_gear',
    name: '铸铁重载大齿轮',
    description: '一个布满油污的32齿重载硬钢齿轮，主要承担高扭矩力矩传动。',
    iconName: 'large_gear',
  },
};

export const Inventory: React.FC<InventoryProps> = ({
  items,
  selectedItem,
  onSelectItem,
}) => {
  const handleItemClick = (item: InventoryItem) => {
    sound.playClick();
    if (selectedItem === item) {
      onSelectItem(null); // Deselect
    } else {
      onSelectItem(item); // Set Active
    }
  };

  const getSvgIcon = (id: InventoryItem) => {
    switch (id) {
      case 'valve_handle':
        return (
          <svg viewBox="0 0 100 100" className="w-10 h-10 p-1">
            <circle cx="50" cy="50" r="32" fill="none" stroke="#e11d48" strokeWidth="8" />
            <circle cx="50" cy="50" r="12" fill="none" stroke="#e11d48" strokeWidth="6" />
            <line x1="50" y1="18" x2="50" y2="38" stroke="#e11d48" strokeWidth="8" strokeLinecap="round" />
            <line x1="50" y1="62" x2="50" y2="82" stroke="#e11d48" strokeWidth="8" strokeLinecap="round" />
            <line x1="18" y1="50" x2="38" y2="50" stroke="#e11d48" strokeWidth="8" strokeLinecap="round" />
            <line x1="62" y1="50" x2="82" y2="50" stroke="#e11d48" strokeWidth="8" strokeLinecap="round" />
            <circle cx="50" cy="50" r="5" fill="#f43f5e" />
          </svg>
        );
      case 'steel_rod':
        return (
          <svg viewBox="0 0 100 100" className="w-10 h-10 p-1">
            <line x1="20" y1="80" x2="80" y2="20" stroke="#94a3b8" strokeWidth="10" strokeLinecap="round" />
            <line x1="30" y1="70" x2="70" y2="30" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
            <circle cx="20" cy="80" r="6" fill="#475569" />
            <circle cx="80" cy="20" r="6" fill="#475569" />
          </svg>
        );
      case 'crowbar':
        return (
          <svg viewBox="0 0 100 100" className="w-10 h-10 p-1">
            {/* Crowbar path */}
            <path d="M25 80 L70 35 C75 30 82 30 85 35 C88 40 85 48 80 50 L78 52" fill="none" stroke="#78350f" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            {/* Split end claw */}
            <path d="M20 78 L25 85 L32 82" fill="none" stroke="#451a03" strokeWidth="3" />
          </svg>
        );
      case 'key':
        return (
          <svg viewBox="0 0 100 100" className="w-10 h-10 p-1">
            <circle cx="35" cy="50" r="16" fill="none" stroke="#d97706" strokeWidth="6" />
            <line x1="51" y1="50" x2="80" y2="50" stroke="#d97706" strokeWidth="6" strokeLinecap="round" />
            <line x1="68" y1="50" x2="68" y2="62" stroke="#d97706" strokeWidth="6" strokeLinecap="round" />
            <line x1="76" y1="50" x2="76" y2="62" stroke="#d97706" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="35" cy="50" r="6" fill="#f59e0b" />
          </svg>
        );
      case 'cables':
        return (
          <svg viewBox="0 0 100 100" className="w-10 h-10 p-1">
            {/* Wavy insulated wires */}
            <path d="M20 35 C 35 15, 65 15, 80 35" fill="none" stroke="#ea580c" strokeWidth="6" strokeLinecap="round" />
            <path d="M20 50 C 35 30, 65 30, 80 50" fill="none" stroke="#2563eb" strokeWidth="6" strokeLinecap="round" />
            <path d="M20 65 C 35 45, 65 45, 80 65" fill="none" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" />
            {/* Brass copper heads */}
            <rect x="14" y="30" width="8" height="10" rx="2" fill="#ca8a04" />
            <rect x="78" y="30" width="8" height="10" rx="2" fill="#ca8a04" />
            <rect x="14" y="45" width="8" height="10" rx="2" fill="#ca8a04" />
            <rect x="78" y="45" width="8" height="10" rx="2" fill="#ca8a04" />
          </svg>
        );
      case 'small_gear':
        return (
          <svg viewBox="0 0 100 100" className="w-10 h-10 p-1 animate-spin [animation-duration:12s]">
            <circle cx="50" cy="50" r="18" fill="none" stroke="#eab308" strokeWidth="8" />
            {/* Gear teeth */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
              <g key={i} transform={`rotate(${angle} 50 50)`}>
                <rect x="46" y="20" width="8" height="10" rx="2" fill="#eab308" />
              </g>
            ))}
            <circle cx="50" cy="50" r="24" fill="none" stroke="#ca8a04" strokeWidth="2" />
            <circle cx="50" cy="50" r="6" fill="#854d0e" />
          </svg>
        );
      case 'medium_gear':
        return (
          <svg viewBox="0 0 100 100" className="w-10 h-10 p-1 animate-spin [animation-duration:18s]">
            <circle cx="50" cy="50" r="24" fill="none" stroke="#14b8a6" strokeWidth="10" />
            {/* Gear teeth */}
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle, i) => (
              <g key={i} transform={`rotate(${angle} 50 50)`}>
                <rect x="45" y="14" width="10" height="12" rx="2" fill="#14b8a6" />
              </g>
            ))}
            <circle cx="50" cy="50" r="30" fill="none" stroke="#0f766e" strokeWidth="2" />
            <circle cx="50" cy="50" r="8" fill="#115e59" />
          </svg>
        );
      case 'large_gear':
        return (
          <svg viewBox="0 0 100 100" className="w-10 h-10 p-1 animate-spin [animation-duration:24s]">
            <circle cx="50" cy="50" r="30" fill="none" stroke="#b45309" strokeWidth="12" />
            {/* Gear teeth */}
            {[0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340].map((angle, i) => (
              <g key={i} transform={`rotate(${angle} 50 50)`}>
                <rect x="44" y="6" width="12" height="14" rx="2" fill="#b45309" />
              </g>
            ))}
            <circle cx="50" cy="50" r="38" fill="none" stroke="#78350f" strokeWidth="2" />
            <circle cx="50" cy="50" r="10" fill="#451a03" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div id="inventory-rack" className="flex flex-col items-center gap-1.5 w-full bg-[#18110b] border-t border-[#422e20] p-3 text-[#dfc39e] select-none">
      <div className="text-[10px] font-mono tracking-widest uppercase text-[#8a684b] flex items-center justify-between w-full max-w-4xl px-2">
        <span>蒸汽机械背包 ITEMS</span>
        {selectedItem ? (
          <span className="text-orange-400 font-bold animate-pulse text-[11px]">
            已装备: {ITEM_DATABASE[selectedItem].name} — 点击游戏内特定机件使用
          </span>
        ) : (
          <span className="text-[#8a684b]/60">点击装备物品，双击或点击空白取消</span>
        )}
      </div>

      {/* Grid of Slots */}
      <div id="inventory-slots" className="flex items-center gap-4 justify-center py-1.5 w-full max-w-4xl">
        {Array.from({ length: 6 }).map((_, idx) => {
          const item = items[idx];
          const isSelected = selectedItem === item;
          const details = item ? ITEM_DATABASE[item] : null;

          return (
            <div
              key={idx}
              className={`group relative w-16 h-16 rounded-full flex items-center justify-center border-2 transition-all duration-300
                ${
                  item
                    ? 'bg-[#0f0b07] border-[#5a3d24] cursor-pointer hover:border-orange-500 hover:shadow-[0_0_10px_rgba(249,115,22,0.3)] shadow-inner'
                    : 'bg-[#080504]/50 border-[#422e20]/40'
                }
                ${isSelected ? 'border-orange-500 scale-105 shadow-[0_0_15px_rgba(249,115,22,0.6)] ring-1 ring-orange-400/50 bg-[#160d05]' : ''}
              `}
              onClick={() => item && handleItemClick(item)}
            >
              {/* Back metal plate shading */}
              <div className="absolute inset-1 rounded-full bg-[radial-gradient(#221207_1px,transparent_1.5px)] pointer-events-none opacity-40 bg-[size:4px_4px]" />

              {/* Item Render */}
              {item && (
                <div className="relative z-10 transition-transform group-hover:scale-110">
                  {getSvgIcon(item)}
                </div>
              )}

              {/* Slot number on corner */}
              <span className="absolute bottom-1 right-2 text-[8px] font-mono text-[#8a684b]/40">
                0{idx + 1}
              </span>

              {/* Advanced hover tooltip description */}
              {details && (
                <div className="absolute bottom-20 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col w-52 p-3 bg-[#130d09] border-2 border-[#5a3d24] text-xs rounded-xl shadow-2xl z-50 pointer-events-none transition-all duration-300 transform animate-fade-in text-left">
                  <div className="font-bold text-orange-400 border-b border-[#422e20] pb-1 mb-1.5 flex items-center justify-between">
                    <span>{details.name}</span>
                    <span className="text-[7px] font-mono text-[#8a684b]">ITEM_ID: {details.id.toUpperCase()}</span>
                  </div>
                  <p className="text-[#dfc39e]/80 text-[11px] leading-relaxed">
                    {details.description}
                  </p>
                  <div className="absolute bottom-[-10px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[10px] border-t-[#5a3d24]" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
