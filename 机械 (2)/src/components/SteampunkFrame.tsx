/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, HelpCircle, ArrowLeft, Disc, Compass } from 'lucide-react';
import { sound } from '../utils/audio';

interface SteampunkFrameProps {
  children: React.ReactNode;
  levelName: string;
  levelId: 1 | 2 | 3;
  onRestart: () => void;
  onExit: () => void;
  onToggleGuide: () => void;
  showGuideButton?: boolean;
}

export const SteampunkFrame: React.FC<SteampunkFrameProps> = ({
  children,
  levelName,
  levelId,
  onRestart,
  onExit,
  onToggleGuide,
  showGuideButton = true,
}) => {
  const [isMuted, setIsMuted] = useState(sound.getMuteState());
  const [pressureAngle, setPressureAngle] = useState(-90); // starts at base

  // Animate the main pressure gauge slightly during gameplay for atmosphere
  useEffect(() => {
    const minAngle = -90;
    const maxAngle = 90;
    let base = levelId === 1 ? -45 : levelId === 2 ? 0 : 45;

    const interval = setInterval(() => {
      // Add random small steam vibrations
      const noise = (Math.random() - 0.5) * 8;
      let newAngle = base + noise;
      if (newAngle < minAngle) newAngle = minAngle;
      if (newAngle > maxAngle) newAngle = maxAngle;
      setPressureAngle(newAngle);
    }, 1200);

    return () => clearInterval(interval);
  }, [levelId]);

  const handleMuteToggle = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
    sound.playClick();
  };

  return (
    <div id="game-bezel-container" className="relative flex flex-col items-center justify-center w-full min-h-screen bg-[#110e0c] text-[#dfc39e] font-sans p-4 select-none">
      {/* Heavy Rust Plate Background Grid */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#5a3d24_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

      {/* Main Console Box */}
      <div 
        id="steampunk-cabinet" 
        className="relative flex flex-col w-full max-w-5xl bg-[#1d1611]/95 border-8 border-double border-[#6e5033] rounded-2xl shadow-[0_0_50px_rgba(42,27,15,0.8)] overflow-hidden"
        style={{ boxShadow: 'inset 0 0 40px rgba(0,0,0,0.9), 0 25px 70px rgba(0,0,0,0.8)' }}
      >
        {/* TOP PANEL: Riveted brass bar with status logs and knobs */}
        <div id="cabinet-header" className="relative flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#2c1d14] via-[#422e20] to-[#2c1d14] border-b-4 border-[#5a3d24] select-none">
          {/* Rivets left */}
          <div className="flex gap-2 text-[#5a3d24]">
            <span className="w-3 h-3 bg-[#422e20] rounded-full shadow-[inset_1px_1px_2px_black,1px_1px_1px_rgba(255,255,255,0.1)] border border-[#23150d]" />
            <span className="w-3 h-3 bg-[#422e20] rounded-full shadow-[inset_1px_1px_2px_black,1px_1px_1px_rgba(255,255,255,0.1)] border border-[#23150d]" />
          </div>

          {/* Retro Plate Title */}
          <div className="flex items-center gap-3">
            <button
              id="exit-game-btn"
              onClick={() => {
                sound.playClick();
                onExit();
              }}
              className="flex items-center gap-1 text-xs uppercase tracking-widest px-3 py-1.5 bg-[#2c1d14] hover:bg-[#523724] border border-[#523724] rounded-md transition-colors cursor-pointer text-[#dfc39e]/80 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>退出目录</span>
            </button>

            {/* Glowing Nixie Tube Indicator */}
            <div className="flex items-center gap-2 bg-[#090605] border border-[#5a3d24] px-4 py-1.5 rounded-lg shadow-[inset_0_2px_10px_rgba(0,0,0,1)]">
              <span className="text-[10px] font-mono tracking-widest text-[#8a684b] uppercase hidden sm:inline">关卡:</span>
              <span className="font-mono text-lg text-orange-500 font-bold drop-shadow-[0_0_6px_rgba(239,68,68,0.8)] [text-shadow:0_0_8px_#ea580c] leading-none">
                0{levelId} - {levelName}
              </span>
            </div>
          </div>

          {/* Steam Gauges Overlay */}
          <div className="hidden md:flex items-center gap-6 absolute left-1/2 -translate-x-1/2 select-none">
            {/* Round Mini Pressure Gauge */}
            <div className="relative w-12 h-12 rounded-full border-2 border-[#6e5033] bg-[#fdf2e9]/95 flex items-center justify-center shadow-[inset_0_2px_6px_rgba(0,0,0,0.5),0_2px_4px_rgba(0,0,0,0.4)]">
              {/* Dial tick marks */}
              <div className="absolute inset-1 rounded-full border border-dashed border-[#8a684b]/30" />
              <div className="absolute top-0.5 text-[6px] font-mono text-[#5a3d24] leading-none font-bold">STEAM</div>
              {/* Needle pointer */}
              <div 
                className="absolute w-0.5 h-5 bg-red-700 origin-bottom rounded-full transition-transform duration-300"
                style={{ 
                  bottom: '50%', 
                  transform: `rotate(${pressureAngle}deg)`,
                  boxShadow: '0 1px 2px rgba(0,0,0,0.4)' 
                }}
              />
              {/* Center brass screw cap */}
              <div className="absolute w-2 h-2 rounded-full bg-[#8a684b] border border-[#422e20] z-10" />
            </div>

            <div className="text-left select-none">
              <div className="text-[10px] font-mono leading-tight tracking-wider uppercase text-[#8a684b]"> boiler psi</div>
              <div className="text-xs font-mono font-bold text-orange-400">{(120 + pressureAngle * 0.4).toFixed(0)} kPa</div>
            </div>
          </div>

          {/* UTILITY CONTROLS: Brass buttons */}
          <div className="flex items-center gap-2">
            {/* Guide Button */}
            {showGuideButton && (
              <button
                id="toggle-guide-btn"
                onClick={() => {
                  sound.playClick();
                  onToggleGuide();
                }}
                className="p-2 bg-[#332218] hover:bg-[#5a3d24] border border-[#523724] rounded-lg text-[#dfc39e] hover:text-[#ffeed4] transition-all cursor-pointer shadow-md"
                title="获取提示"
              >
                <HelpCircle className="w-4.5 h-4.5" />
              </button>
            )}

            {/* Restart Level Button */}
            <button
              id="restart-level-btn"
              onClick={() => {
                sound.playClick();
                onRestart();
              }}
              className="p-2 bg-[#332218] hover:bg-[#5a3d24] border border-[#523724] rounded-lg text-[#dfc39e] hover:text-[#ffeed4] transition-all cursor-pointer shadow-md"
              title="重启当前关卡"
            >
              <RotateCcw className="w-4.5 h-4.5" />
            </button>

            {/* Mute Button */}
            <button
              id="mute-game-btn"
              onClick={handleMuteToggle}
              className="p-2 bg-[#332218] hover:bg-[#5a3d24] border border-[#523724] rounded-lg text-[#dfc39e] hover:text-[#ffeed4] transition-all cursor-pointer shadow-md animate-none"
              title={isMuted ? "取消静音" : "静音"}
            >
              {isMuted ? <VolumeX className="w-4.5 h-4.5 text-red-400" /> : <Volume2 className="w-4.5 h-4.5 text-green-400" />}
            </button>
          </div>

          {/* Rivets right */}
          <div className="flex gap-2 text-[#5a3d24]">
            <span className="w-3 h-3 bg-[#422e20] rounded-full shadow-[inset_1px_1px_2px_black,1px_1px_1px_rgba(255,255,255,0.1)] border border-[#23150d]" />
            <span className="w-3 h-3 bg-[#422e20] rounded-full shadow-[inset_1px_1px_2px_black,1px_1px_1px_rgba(255,255,255,0.1)] border border-[#23150d]" />
          </div>
        </div>

        {/* VIEWPORT WINDOW: This houses the core interactive Canvas of each Level */}
        <div id="canvas-wrapper" className="relative w-full aspect-video bg-[#0f0b08] overflow-hidden flex items-center justify-center">
          {children}
        </div>

        {/* BOTTOM PANEL: Mechanical status lines and rivet studs */}
        <div id="cabinet-footer" className="flex items-center justify-between px-6 py-3.5 bg-gradient-to-r from-[#21150e] via-[#332218] to-[#21150e] border-t-4 border-[#422e20] text-[10px] font-mono text-[#8a684b]/60">
          <div className="flex items-center gap-1.5">
            <Disc className="w-3.5 h-3.5 text-orange-600/60 animate-spin [animation-duration:6s]" />
            <span>COUPLING ROTOR ACTIVATED</span>
          </div>
          <span className="hidden sm:inline">PNEUMATIC ENGINE v1.0.3 · CLOCKWORK ENIGMA</span>
          <div className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-orange-640/60 animate-pulse" />
            <span>SYSTEM HIGH EFFICIENCY</span>
          </div>
        </div>
      </div>
    </div>
  );
};
