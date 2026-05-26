/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, Wrench, Lightbulb, CheckCircle } from 'lucide-react';
import { sound } from '../utils/audio';

interface RoboGuideProps {
  levelId: 1 | 2 | 3;
  onClose: () => void;
}

export const RoboGuide: React.FC<RoboGuideProps> = ({ levelId, onClose }) => {
  const getHelperBlueprint = () => {
    switch (levelId) {
      case 1:
        return (
          <div className="flex flex-col items-center text-center gap-3">
            <span className="text-xs uppercase tracking-widest text-orange-400 font-bold mb-1">
              机密蓝图 - 发电机控制电路
            </span>
            {/* SVG Illustration of Level 1 Solution */}
            <svg viewBox="0 0 400 160" className="w-full max-w-sm bg-[#161009] border border-[#523724] rounded-lg p-2 filter sepia shadow-inner">
              {/* Grid backdrop */}
              <defs>
                <pattern id="blueprint-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#ca8a04" strokeWidth="0.5" opacity="0.15" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#blueprint-grid)" />

              {/* Boiler to Drainage illustration */}
              <circle cx="80" cy="50" r="24" fill="none" stroke="#eab308" strokeWidth="3" />
              <line x1="80" y1="74" x2="80" y2="100" stroke="#eab308" strokeWidth="3" />
              <path d="M 80 100 L 130 100" fill="none" stroke="#eab308" strokeWidth="3" />
              {/* Valve circle sketch */}
              <circle cx="105" cy="100" r="10" fill="#2c1d14" stroke="#ef4444" strokeWidth="2" />
              <line x1="105" y1="90" x2="105" y2="110" stroke="#ef4444" strokeWidth="2" />
              <line x1="95" y1="100" x2="115" y2="100" stroke="#ef4444" strokeWidth="2" />
              
              {/* Down liquid flow cursor */}
              <path d="M 80 82 L 80 92 L 76 88 M 80 92 L 84 88" fill="none" stroke="#ca8a04" strokeWidth="1.5" />
              <text x="70" y="54" fill="#eab308" className="text-[10px] font-mono font-bold">BOILER</text>

              {/* Key and cage illustration */}
              <rect x="200" y="32" width="40" height="40" rx="4" fill="none" stroke="#eab308" strokeWidth="3" />
              <line x1="205" y1="32" x2="205" y2="72" stroke="#eab308" strokeWidth="1" />
              <line x1="215" y1="32" x2="215" y2="72" stroke="#eab308" strokeWidth="1" />
              <line x1="225" y1="32" x2="225" y2="72" stroke="#eab308" strokeWidth="1" />
              <line x1="235" y1="32" x2="235" y2="72" stroke="#eab308" strokeWidth="1" />
              
              <text x="204" y="24" fill="#eab308" className="text-[9px] font-mono leading-none">CAGE</text>
              <text x="145" y="55" fill="#ca8a04" className="text-[14px] font-bold">🔑 →</text>

              {/* Stretched robot sketch */}
              <rect x="310" y="70" width="16" height="40" rx="2" fill="none" stroke="#eab308" strokeWidth="2" />
              <rect x="313" y="20" width="10" height="15" rx="1" fill="none" stroke="#eab308" strokeWidth="2" />
              <line x1="318" y1="35" x2="318" y2="70" stroke="#ef4444" strokeWidth="3" strokeDasharray="3,1" /> {/* neck stretch */}
              <circle cx="318" cy="12" r="3" fill="#ef4444" />
              
              {/* Hand grabbing overhead magnet hook */}
              <path d="M 310 12 L 326 12 ml 5 -5" stroke="#eab308" strokeWidth="1" />
              <path d="M 313 12 C 313 5, 323 5, 323 12" fill="none" stroke="#a1a1aa" strokeWidth="2" />
              <text x="290" y="115" fill="#eab308" className="text-[9px] font-mono">拉伸身体 GRAB</text>
            </svg>

            <ol className="text-left text-xs text-[#dfc39e]/90 space-y-1.5 list-decimal pl-4 max-w-md mt-2">
              <li>点击场景左侧暗色杂物，可拨开杂物露出隐藏在底部的<b>阀门手轮</b>。</li>
              <li>点击右侧大锅炉接口，将阀门安上并拉动排除热气，露出<b>地下笼子</b>。</li>
              <li>注意天花板吊绳。<b>点击小机器人头部向上按住或拖动</b>，可以拉长机器人的脖子，从而抓取上方的金属钥匙。</li>
              <li>拿钥匙开笼子取得<b>电缆线</b>，插入中央接电箱中，按照<b>图案相同</b>的字母端子，拖拽连线导通。</li>
              <li>最后拨动墙壁上的<b>电闸刀</b>，即可启动发电机和电梯门！</li>
            </ol>
          </div>
        );
      case 2:
        return (
          <div className="flex flex-col items-center text-center gap-3">
            <span className="text-xs uppercase tracking-widest text-[#14b8a6] font-bold mb-1">
              机密蓝图 - 差速齿轮箱拼图与密码锁
            </span>
            {/* SVG Illustration of Level 2 Solution */}
            <svg viewBox="0 0 400 160" className="w-full max-w-sm bg-[#161009] border border-[#523724] rounded-lg p-2 filter sepia shadow-inner">
              <rect width="100%" height="100%" fill="url(#blueprint-grid)" />

              {/* Gears gearing connection mesh */}
              {/* Drive Gear */}
              <circle cx="70" cy="80" r="22" fill="none" stroke="#14b8a6" strokeWidth="3" strokeDasharray="5,3" />
              <circle cx="70" cy="80" r="6" fill="#14b8a6" />
              <text x="60" y="48" fill="#14b8a6" className="text-[8px] font-mono leading-none">DRIVER</text>

              {/* Medium Gear Pin */}
              <circle cx="120" cy="65" r="3" fill="#eab308" />
              <circle cx="120" cy="65" r="14" fill="none" stroke="#eab308" strokeWidth="1.5" strokeDasharray="3,2" />

              {/* Large Gear Pin */}
              <circle cx="170" cy="85" r="4" fill="#eab308" />
              <circle cx="170" cy="85" r="28" fill="none" stroke="#eab308" strokeWidth="2.5" strokeDasharray="4,2" />
              
              <path d="M 70 80 L 120 65 L 170 85" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4,4" fill="none" />

              {/* Fan jam */}
              <circle cx="280" cy="45" r="18" fill="none" stroke="#14b8a6" strokeWidth="2" />
              <line x1="265" y1="30" x2="295" y2="60" stroke="#ef4444" strokeWidth="5" /> {/* Rod jamming it */}
              <text x="270" y="22" fill="#ef4444" className="text-[8px] font-mono">JAM FAN</text>

              {/* Chalk combination */}
              <rect x="290" y="85" width="55" height="35" rx="3" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
              <text x="300" y="106" fill="#cbd5e1" className="font-serif italic text-sm tracking-widest">7 3 6</text>
              <text x="282" y="132" fill="#14b8a6" className="text-[8px] font-mono">铆钉 & 汽管 & 回转 count</text>
            </svg>

            <ol className="text-left text-xs text-[#dfc39e]/90 space-y-1.5 list-decimal pl-4 max-w-md mt-2">
              <li>在箱子底端捡起<b>钢钎棒</b>。然后点击右上风机。<b>装备钢钎棒</b>点击风机，强制卡死风扇。</li>
              <li>风阻停后，用手可以抓取卡在扇叶深处的<b>弯撬棍</b>。</li>
              <li>选择弯撬棍去撬动墙壁上的发光复古时钟，获得<b>小铜齿轮</b>。</li>
              <li>寻找组合密码：黑板画着线索：[锅炉金色圆铆钉数][弯曲露出的管道数][时钟拨盘大回转数]，数数看发现数量分别是：<b>7 个铆钉</b>（发电机外侧）、<b>3 组蒸汽管</b>和<b>6 次转轮</b> - 输入 <b>736</b> 开启地上的铁保险箱，取出<b>重载大齿轮</b>。</li>
              <li>点击机器人伸长身子，抓取高处悬空的<b>中型青铜齿轮</b>。</li>
              <li>点击右侧齿轮传动轴面板，将小、中、大齿轮依次安放到轴销上。把大动力轮与目标轴转速连通，即可联动抽回大门插销开关！</li>
            </ol>
          </div>
        );
      case 3:
        return (
          <div className="flex flex-col items-center text-center gap-3">
            <span className="text-xs uppercase tracking-widest text-[#f97316] font-bold mb-1">
              机密蓝图 - Concentric星轨解码与气压均衡
            </span>
            {/* SVG Illustration of Level 3 Solution */}
            <svg viewBox="0 0 400 160" className="w-full max-w-sm bg-[#161009] border border-[#523724] rounded-lg p-2 filter sepia shadow-inner">
              <rect width="100%" height="100%" fill="url(#blueprint-grid)" />

              {/* 3 Rings */}
              <circle cx="100" cy="80" r="50" fill="none" stroke="#ca8a04" strokeWidth="4" />
              <circle cx="100" cy="80" r="35" fill="none" stroke="#f97316" strokeWidth="3" />
              <circle cx="100" cy="80" r="20" fill="none" stroke="#eab308" strokeWidth="2" />
              
              {/* Aligned Line */}
              <line x1="100" y1="20" x2="100" y2="140" stroke="#10b981" strokeWidth="3" strokeDasharray="3,1" />
              
              <circle cx="100" cy="30" r="4" fill="#10b981" />
              <circle cx="100" cy="45" r="4" fill="#10b981" />
              <circle cx="100" cy="60" r="4" fill="#10b981" />
              <text x="50" y="145" fill="#10b981" className="text-[8px] font-mono">ALIGN AT TOP (0°)</text>

              {/* Hydraulic balancing */}
              <rect x="250" y="40" width="100" height="80" rx="4" fill="none" stroke="#f97316" strokeWidth="2" />
              <circle cx="270" cy="80" r="14" fill="rect" stroke="#8a684b" strokeWidth="1.5" />
              <circle cx="300" cy="80" r="14" fill="rect" stroke="#8a684b" strokeWidth="1.5" />
              <circle cx="330" cy="80" r="14" fill="rect" stroke="#8a684b" strokeWidth="1.5" />
              
              <line x1="270" y1="80" x2="270" y2="70" stroke="#ef4444" strokeWidth="2" />
              <line x1="300" y1="80" x2="300" y2="70" stroke="#ef4444" strokeWidth="2" />
              <line x1="330" y1="80" x2="330" y2="70" stroke="#ef4444" strokeWidth="2" />
              
              <text x="274" y="62" fill="#ef4444" className="text-[12px] font-bold inline">50!</text>
              <text x="268" y="112" fill="#f97316" className="text-[7px] font-mono">1号 2号 3号 阀门阀</text>
            </svg>

            <ol className="text-left text-xs text-[#dfc39e]/90 space-y-1.5 list-decimal pl-4 max-w-md mt-2">
              <li><b>星轨解码器</b>：点击中央罗盘，调起旋转画面。你需要通过拖拽或控制盘<b>旋转三个同心圆盘</b>，让它们的插缝通道（在圆盘顶部 0 度的垂直线上）<b>同时对齐亮起绿色通光孔</b>。</li>
              <li>注意联动效应：外环旋转会带动中环同向、中环旋转会反向微调内环。找对配合关系，使黄色小星形插销同时汇聚在正上方 0°。</li>
              <li><b>气压平衡阀</b>：右侧三个仪表盘代表气压阀：X、Y、Z。下方由三个铜质阀门按钮控制，目标是<b>将所有三只压力表的数值均调节到 EXACTLY 50</b>！</li>
              <li><b>阀门特性</b>：
                <ul className="list-disc pl-4 text-[11px] text-[#ca8a04]/90">
                  <li>第一只放气截止阀 A (Valve I)：X + 15，Y - 10，Z - 5。</li>
                  <li>第二只放气截止阀 B (Valve II)：Y + 15，Z - 10。</li>
                  <li>第三只放气截止阀 C (Valve III)：Z + 20，X - 10。</li>
                </ul>
              </li>
              <li>成功均衡到 <b>50-50-50</b> 时，蒸汽排空，天花板折叠式黄金逃生舱下落。点击降落舱，小机器人挥手登机，顺利飞天通关！</li>
            </ol>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div id="blueprints-popup-bg" className="absolute inset-0 bg-black/85 flex items-center justify-center p-4 z-50 select-none animate-fade-in backdrop-blur-sm">
      <div 
        id="blueprints-cabinet"
        className="relative w-full max-w-lg bg-[#22170f] border-4 border-[#6e5033] rounded-2xl p-6 shadow-[0_0_45px_black] flex flex-col max-h-[90%] overflow-y-auto"
        style={{ boxShadow: 'inset 0 0 25px rgba(0,0,0,0.8), 0 20px 50px rgba(0,0,0,0.9)' }}
      >
        {/* Header decoration */}
        <div className="flex items-center justify-between border-b-2 border-[#523724] pb-3 mb-4">
          <div className="flex items-center gap-2 text-orange-400">
            <Wrench className="w-5 h-5 animate-pulse" />
            <h3 className="font-sans font-bold text-base tracking-wider flex items-center gap-1.5 text-orange-400">
              <Lightbulb className="w-4 h-4 text-amber-300" />
              <span>机器人助手 · 通关提示图纸</span>
            </h3>
          </div>
          <button
            id="close-guide-btn"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-1 px-1.5 bg-[#3c2a1e] hover:bg-[#523724] hover:text-white rounded text-[#dfc39e] cursor-pointer border border-[#523724] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content selector */}
        <div className="flex-1 overflow-y-auto pr-1">
          {getHelperBlueprint()}
        </div>

        {/* Foot lock */}
        <div className="mt-5 flex justify-end">
          <button
            id="guide-ack-btn"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="flex items-center gap-1.5 px-6 py-2 bg-gradient-to-r from-orange-850 to-[#d97706] hover:from-orange-700 hover:to-amber-500 text-black font-semibold uppercase text-xs tracking-widest border border-yellow-600 rounded-lg shadow-md cursor-pointer transition-transform duration-100 hover:scale-[1.02]"
            style={{ backgroundColor: '#eab308' }}
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>我明白了</span>
          </button>
        </div>
      </div>
    </div>
  );
};
