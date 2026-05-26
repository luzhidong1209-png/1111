/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  RotateCcw, 
  Trophy, 
  ShieldAlert, 
  Compass, 
  Cpu, 
  Tv, 
  Volume2, 
  VolumeX, 
  Lock, 
  Unlock, 
  CheckCircle,
  Clock,
  Compass as CompassIcon,
  Award
} from 'lucide-react';
import { sound } from './utils/audio';
import { SteampunkFrame } from './components/SteampunkFrame';
import { Inventory } from './components/Inventory';
import { RoboGuide } from './components/RoboGuide';
import { Level1Generator } from './components/Level1Generator';
import { Level2Gears } from './components/Level2Gears';
import { Level3Astro } from './components/Level3Astro';
import { InventoryItem, Level1State, Level2State, Level3State } from './types';

type ScreenState = 'intro' | 'choose_level' | 'playing' | 'victory';

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('intro');
  const [levelId, setLevelId] = useState<1 | 2 | 3>(1);
  const [unlockedLevels, setUnlockedLevels] = useState<number[]>([1]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  
  // Game volume/mute toggler in home screen
  const [homeMuted, setHomeMuted] = useState(sound.getMuteState());

  // Statistics
  const [climbingStats, setClimbingStats] = useState({ moves: 0, timeSec: 0 });

  // Initial States Generators
  const resetLevel1State = (): Level1State => ({
    hasValveAttached: false,
    isBoilerDrained: false,
    hasCrateMoved: false,
    isKeyDropped: false,
    isCageUnlocked: false,
    wireConnections: {},
    isPowerBoxActive: false,
    isGeneratorOn: false,
  });

  const resetLevel2State = (): Level2State => ({
    isFanStopped: false,
    hasCrowbarFound: false,
    isClockOpened: false,
    gearsPlaced: { small: null, medium: null, large: null },
    gearsRotating: false,
    isSafeOpened: false,
    safeCodeEntered: '',
    isDoorUnlocked: false,
  });

  const resetLevel3State = (): Level3State => ({
    ringsRotation: [135, 270, 90], // preset scrambled angles (multiple of 45 deg)
    pressureValues: [80, 65, 95], // gauges initial values
    isRingsAligned: false,
    isPressureBalanced: false,
    capsuleReady: false,
    gameCompleted: false,
  });

  // Active game levels live states
  const [level1State, setLevel1State] = useState<Level1State>(resetLevel1State());
  const [level2State, setLevel2State] = useState<Level2State>(resetLevel2State());
  const [level3State, setLevel3State] = useState<Level3State>(resetLevel3State());

  // Handle ambient loop boot
  useEffect(() => {
    if (screen === 'playing') {
      sound.startAmbient();
    } else {
      sound.stopAmbient();
    }
    return () => sound.stopAmbient();
  }, [screen]);

  // Sound booster for first interaction
  const handleUserInitClick = () => {
    sound.playClick();
  };

  const handleStartGame = () => {
    sound.playClick();
    setInventory([]);
    setSelectedItem(null);
    setLevel1State(resetLevel1State());
    setLevel2State(resetLevel2State());
    setLevel3State(resetLevel3State());
    setLevelId(1);
    setScreen('playing');
  };

  const selectSpecificLevel = (id: 1 | 2 | 3) => {
    if (!unlockedLevels.includes(id)) return;
    sound.playClick();
    setInventory([]);
    setSelectedItem(null);
    if (id === 1) setLevel1State(resetLevel1State());
    if (id === 2) setLevel2State(resetLevel2State());
    if (id === 3) setLevel3State(resetLevel3State());
    setLevelId(id);
    setScreen('playing');
  };

  const handleRestartLevel = () => {
    sound.playClick();
    setInventory([]);
    setSelectedItem(null);
    if (levelId === 1) setLevel1State(resetLevel1State());
    if (levelId === 2) setLevel2State(resetLevel2State());
    if (levelId === 3) setLevel3State(resetLevel3State());
  };

  const handleLevel1Complete = () => {
    sound.playSuccess();
    setInventory([]);
    setSelectedItem(null);
    setUnlockedLevels(prev => Array.from(new Set([...prev, 2])));
    setLevelId(2);
  };

  const handleLevel2Complete = () => {
    sound.playSuccess();
    setInventory([]);
    setSelectedItem(null);
    setUnlockedLevels(prev => Array.from(new Set([...prev, 3])));
    setLevelId(3);
  };

  const handleLevel3Complete = (stats: { moves: number; timeSec: number }) => {
    sound.playSuccess();
    setClimbingStats(stats);
    setScreen('victory');
  };

  const handleAddToInventory = (item: InventoryItem) => {
    setInventory(prev => [...prev, item]);
  };

  const handleRemoveFromInventory = (item: InventoryItem) => {
    setInventory(prev => prev.filter(i => i !== item));
  };

  const handleToggleHomeMuted = () => {
    const isMuted = sound.toggleMute();
    setHomeMuted(isMuted);
    sound.playClick();
  };

  // Human description for rating stats
  const getRatingReview = () => {
    const totalS = climbingStats.timeSec;
    if (totalS < 150) return { title: '皇家大齿轮发明家 (Grand Clockwork Architect)', desc: '极速破译运转装置，手速惊人，堪比天才机械设计师！' };
    if (totalS < 300) return { title: '蒸汽朋克机工长 (High Valve Engineer)', desc: '思维细腻，步伐协调，能够游刃有余地让锈死组件重迎春光！' };
    return { title: '蒸汽发电厂修理人 (Factory Boiler Mechanic)', desc: '耐心十足地修理齿合线路，让蒸汽动力最终带你升入碧空！' };
  };

  return (
    <div id="game-app-root" className="w-full min-h-screen bg-[#070504] select-none text-[#dfc39e] overflow-x-hidden" onClick={handleUserInitClick}>
      <AnimatePresence mode="wait">
        
        {/* SCREEN 1: INTRO MAIN MENU */}
        {screen === 'intro' && (
          <motion.div
            key="intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative flex flex-col items-center justify-center min-h-screen bg-[#110e0c] px-4 py-8 text-center overflow-hidden"
          >
            {/* Ambient image background */}
            <div 
              className="absolute inset-0 opacity-25 filter brightness-50 pointer-events-none"
              style={{
                backgroundImage: 'url(/src/assets/images/steampunk_title_bg_1779774479199.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />
            
            {/* Glowing gold frame around main card */}
            <div 
              className="relative w-full max-w-2xl bg-[#1a1410]/95 border-4 border-[#6e5033] rounded-3xl p-8 sm:p-12 shadow-[0_30px_80px_rgba(0,0,0,0.9)] flex flex-col items-center"
              style={{ boxShadow: 'inset 0 0 35px rgba(0,0,0,0.9), 0 20px 60px rgba(0,0,0,0.8)' }}
            >
              {/* Outer corner brass rivets */}
              <div className="absolute top-4 left-4 w-4 h-4 bg-[#2c1d14] rounded-full border border-[#523724] shadow-inner" />
              <div className="absolute top-4 right-4 w-4 h-4 bg-[#2c1d14] rounded-full border border-[#523724] shadow-inner" />
              <div className="absolute bottom-4 left-4 w-4 h-4 bg-[#2c1d14] rounded-full border border-[#523724] shadow-inner" />
              <div className="absolute bottom-4 right-4 w-4 h-4 bg-[#2c1d14] rounded-full border border-[#523724] shadow-inner" />

              {/* Title Header with Rotating Gears */}
              <div className="flex items-center gap-3.5 mb-2">
                <CompassIcon className="w-10 h-10 text-orange-500 animate-spin [animation-duration:16s] drop-shadow-[0_0_8px_#ea580c]" />
                <h1 className="text-3xl sm:text-4xl font-serif font-black tracking-widest text-[#e2b082] py-2 border-y-2 border-double border-[#523724]">
                  发条与蒸汽
                </h1>
                <Cpu className="w-10 h-10 text-orange-500 animate-spin [animation-duration:12s] drop-shadow-[0_0_8px_#ea580c]" />
              </div>
              <p className="text-[10px] font-mono tracking-[0.25em] text-orange-600 uppercase mb-8 font-semibold">
                CLOCKWORK & STEAM: MECH-PUZZLE
              </p>

              {/* Game intro text */}
              <p className="text-xs sm:text-sm text-[#dfc39e]/80 max-w-lg leading-relaxed text-center mb-8 font-sans">
                在一个由于机油枯竭而死寂多年的发条古镇，小红眼机器人<b>Josef</b>意外苏醒。你必须协助他，探索废热发电底层电网，旋转咬合起锈死的齿轮带组，在控制塔底解开星轨轨迹，乘坐折叠飞跃甲板逃出废气笼罩的要塞！
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col gap-4 w-full max-w-sm mb-10">
                <button
                  id="btn-play-adventure"
                  onClick={handleStartGame}
                  className="flex items-center justify-center gap-2 py-4 bg-gradient-to-r from-[#ca8a04] to-[#f97316] hover:from-[#eab308] hover:to-[#ea580c] active:scale-95 text-[#000] font-sans font-black text-sm uppercase tracking-[0.2em] rounded-xl border-t border-yellow-300 shadow-lg cursor-pointer transition-all duration-150"
                  style={{ textShadow: '0 0.5px 1px rgba(255,255,255,0.4)' }}
                >
                  <Play className="w-4 h-4 fill-black" />
                  <span>启动齿轮大冒险</span>
                </button>

                <button
                  id="btn-choose-level"
                  onClick={() => {
                    sound.playClick();
                    setScreen('choose_level');
                  }}
                  className="py-3 bg-[#2a1b12] hover:bg-[#4d3324] border border-[#523724] rounded-xl text-[#dfc39e] text-xs uppercase tracking-widest font-semibold cursor-pointer transition-colors"
                >
                  传送选择关卡
                </button>
              </div>

              {/* Volume status button */}
              <div className="absolute right-6 bottom-6 flex items-center gap-2">
                <button
                  onClick={handleToggleHomeMuted}
                  className="p-1.5 bg-[#2c1d14] hover:bg-[#4d3324] border border-[#5a3d24] rounded-lg text-orange-400 text-xs flex items-center gap-2 cursor-pointer transition-colors"
                >
                  {homeMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-green-400" />}
                  <span className="hidden sm:inline text-[9px] uppercase tracking-widest leading-none">
                    {homeMuted ? 'Muted' : 'Sound On'}
                  </span>
                </button>
              </div>

              {/* Tiny footer and badge */}
              <div className="text-[8px] font-mono text-[#8a684b]/40 flex gap-2 items-center italic">
                <span>MACHINARIUM AESTHETICS</span>
                <span>·</span>
                <span>PURE CLIENT CANVAS ENGINE v1.0</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* SCREEN 2: LEVEL SELECTOR MAP */}
        {screen === 'choose_level' && (
          <motion.div
            key="choose_level"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center justify-center min-h-screen bg-[#0d0907] p-4 text-center"
          >
            <div className="w-full max-w-2xl bg-[#1d1611]/95 border-4 border-[#6e5033] rounded-2xl p-8 shadow-2xl relative">
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#e1af80] mb-3 uppercase tracking-widest">
                ⚙️ 发条区域传送室 · REGIONS
              </h2>
              <div className="h-0.5 w-32 bg-[#523724] mx-auto mb-8" />

              {/* Levels list layout */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8 max-w-xl mx-auto">
                {[
                  { id: 1, name: '废旧发电机房', desc: '修补接线端子与底盘活锁，重新供电复苏提升机', accent: 'border-orange-900 shadow-orange-950/20' },
                  { id: 2, name: '齿轮拼图密室', desc: '解开蒸汽铆钉保险门，架设传动动力齿轮轴系', accent: 'border-teal-900 shadow-teal-950/20' },
                  { id: 3, name: '星轨转轮气控塔', desc: '对齐星象同心指针板，等平三大阀门蒸汽升空逃生', accent: 'border-amber-900 shadow-amber-950/20' },
                ].map(lvl => {
                  const isUnlocked = unlockedLevels.includes(lvl.id);
                  return (
                    <div
                      key={lvl.id}
                      onClick={() => isUnlocked && selectSpecificLevel(lvl.id as 1 | 2 | 3)}
                      className={`relative flex flex-col items-center p-5 rounded-xl border-2 transition-all duration-300 shadow-inner group
                        ${
                          isUnlocked 
                            ? 'bg-[#150f0b] hover:bg-[#251b14] hover:border-orange-500 hover:scale-[1.03] cursor-pointer' 
                            : 'bg-[#090706] border-stone-900 opacity-40 cursor-not-allowed'
                        }
                        ${lvl.accent}
                      `}
                    >
                      {/* Lock indicator */}
                      <div className="absolute top-3 right-3 text-xs">
                        {isUnlocked ? (
                          <Unlock className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-orange-900" />
                        )}
                      </div>

                      {/* Level Num */}
                      <span className="font-mono text-2xl text-orange-600/70 group-hover:text-orange-500 font-extrabold mb-1.5 leading-none">
                        0{lvl.id}
                      </span>
                      
                      {/* Name */}
                      <h4 className="font-bold text-xs text-[#dfc39e] tracking-wider mb-2">
                        {lvl.name}
                      </h4>

                      {/* Description */}
                      <p className="text-[10px] text-[#dfc39e]/60 leading-normal mb-1">
                        {lvl.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Back to intro */}
              <button
                onClick={() => {
                  sound.playClick();
                  setScreen('intro');
                }}
                className="px-6 py-2 bg-[#2c1d14] hover:bg-[#523724] border border-[#523724] rounded-lg text-xs uppercase tracking-widest text-[#dfc39e]"
              >
                返回主菜单
              </button>
            </div>
          </motion.div>
        )}

        {/* SCREEN 3: GAMEPLAY PORT */}
        {screen === 'playing' && (
          <motion.div
            key="playing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full flex-1 flex flex-col justify-between"
          >
            {/* Upper Frame Bezel with Game Loop in center */}
            <SteampunkFrame
              levelId={levelId}
              levelName={levelId === 1 ? '废旧发电机房' : levelId === 2 ? '齿轮拼图密室' : '星轨转轮控制塔'}
              onRestart={handleRestartLevel}
              onExit={() => setScreen('choose_level')}
              onToggleGuide={() => setShowGuide(prev => !prev)}
            >
              {levelId === 1 && (
                <Level1Generator
                  inventory={inventory}
                  selectedItem={selectedItem}
                  onAddItem={handleAddToInventory}
                  onRemoveItem={handleRemoveFromInventory}
                  onSelectItem={setSelectedItem}
                  onComplete={handleLevel1Complete}
                  gameState={level1State}
                  setGameState={setLevel1State}
                />
              )}

              {levelId === 2 && (
                <Level2Gears
                  inventory={inventory}
                  selectedItem={selectedItem}
                  onAddItem={handleAddToInventory}
                  onRemoveItem={handleRemoveFromInventory}
                  onSelectItem={setSelectedItem}
                  onComplete={handleLevel2Complete}
                  gameState={level2State}
                  setGameState={setLevel2State}
                />
              )}

              {levelId === 3 && (
                <Level3Astro
                  onComplete={handleLevel3Complete}
                  gameState={level3State}
                  setGameState={setLevel3State}
                />
              )}

              {/* Embedded thought-hint modal in overlay portal inside viewport */}
              {showGuide && (
                <RoboGuide
                  levelId={levelId}
                  onClose={() => setShowGuide(false)}
                />
              )}
            </SteampunkFrame>

            {/* Bottom floating physical inventory bar (Only needed for inventory levels 1 and 2) */}
            {levelId !== 3 && (
              <Inventory
                items={inventory}
                selectedItem={selectedItem}
                onSelectItem={setSelectedItem}
              />
            )}
          </motion.div>
        )}

        {/* SCREEN 4: GAME VICTORY CONSTELLATION ACHIEVEMENT */}
        {screen === 'victory' && (
          <motion.div
            key="victory"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center min-h-screen bg-[#0c0806] px-4 text-center font-sans"
          >
            {/* Glowing gold card framed */}
            <div 
              className="w-full max-w-lg bg-[#18110b] border-4 border-double border-yellow-600/70 rounded-2xl p-8 sm:p-10 shadow-2xl relative flex flex-col items-center"
              style={{ boxShadow: 'inset 0 0 30px rgba(0,0,0,0.85), 0 15px 50px rgba(0,0,0,0.9)' }}
            >
              <div className="absolute -top-10 w-20 h-20 bg-gradient-to-tr from-yellow-500 to-amber-400 rounded-full flex items-center justify-center border-4 border-[#18110b] shadow-lg animate-pulse">
                <Trophy className="w-10 h-10 text-stone-900 stroke-[2.5]" />
              </div>

              <h2 className="text-2xl sm:text-3xl font-serif font-black tracking-widest text-[#fbbf24] mt-8 mb-1 uppercase">
                ⚙️ 升空通关大胜利！
              </h2>
              <span className="text-[9px] font-mono tracking-[0.2em] text-orange-600 font-bold uppercase mb-6 leading-none">
                FLIGHT DEPLOYED TO CLOUD NATIVE ADVENTURE
              </span>

              {/* Achievement reviews card */}
              <div className="w-full p-4 bg-[#0d0906] border border-[#523724] rounded-xl text-left mb-6 font-mono">
                <div className="text-xs text-orange-400/80 uppercase font-black tracking-wider pb-1.5 border-b border-[#3c2718] mb-3 flex items-center justify-between">
                  <span>🛠️ 机位破译总档案</span>
                  <Award className="w-4 h-4 text-yellow-500" />
                </div>
                
                <div className="space-y-2 text-xs text-[#dfc39e]/90">
                  <div className="flex justify-between">
                    <span>总控制动作步数:</span>
                    <span className="font-bold text-orange-400">{climbingStats.moves} 次旋转</span>
                  </div>
                  <div className="flex justify-between">
                    <span>锅炉总破译耗时:</span>
                    <span className="font-bold text-orange-400">{climbingStats.timeSec} 秒</span>
                  </div>
                  <div className="h-px bg-[#3c2718] my-2" />
                  
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-gray-500 leading-none">荣获帝国大勋章等级:</span>
                    <span className="text-orange-300 font-black text-[13px] leading-tight">
                      {getRatingReview().title}
                    </span>
                    <p className="text-[10px] text-stone-400 font-sans leading-relaxed mt-1">
                      {getRatingReview().desc}
                    </p>
                  </div>
                </div>
              </div>

              {/* Replay commands */}
              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <button
                  id="btn-replay-game"
                  onClick={handleStartGame}
                  className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-yellow-600 hover:bg-yellow-500 active:scale-95 text-stone-900 font-semibold uppercase text-xs tracking-widest rounded-lg cursor-pointer transition-all border border-yellow-400"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>重温发条挑战</span>
                </button>

                <button
                  onClick={() => {
                    sound.playClick();
                    setScreen('intro');
                  }}
                  className="flex-1 py-3 bg-[#422e20] hover:bg-[#5a3d24] text-xs uppercase tracking-widest text-[#dfc39e] font-semibold border border-[#523724] rounded-lg cursor-pointer transition-colors"
                >
                  返回传送主舱
                </button>
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
