/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Level3State } from '../types';
import { sound } from '../utils/audio';
import { useCanvasZoom } from '../utils/useCanvasZoom';

interface Level3AstroProps {
  onComplete: (stats: { moves: number; timeSec: number }) => void;
  gameState: Level3State;
  setGameState: React.Dispatch<React.SetStateAction<Level3State>>;
}

export const Level3Astro: React.FC<Level3AstroProps> = ({
  onComplete,
  gameState,
  setGameState,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Canvas zoom hook binding
  const { scale, panX, panY, resetZoom } = useCanvasZoom(canvasRef, (gameX, gameY) => {
    handleZoomClick(gameX, gameY);
  });

  // Close-up overlays
  const [showAstroWheel, setShowAstroWheel] = useState(false);
  const [showPressureBalancing, setShowPressureBalancing] = useState(false);

  // Game stats tracking
  const [totalMoves, setTotalMoves] = useState(0);
  const startTimeRef = useRef<number>(Date.now());

  // Robot Local movement
  const robotPosRef = useRef({ x: 180, y: 390 });
  const robotTargetXRef = useRef(180);
  const [thoughtBubble, setThoughtBubble] = useState<string | null>(null);
  const [bubbleTimer, setBubbleTimer] = useState<number | null>(null);

  const bgImgRef = useRef<HTMLImageElement | null>(null);

  // Steam particle array
  const steamParticlesRef = useRef<{ x: number; y: number; vx: number; vy: number; alpha: number; size: number }[]>([]);

  // Preload backdrop
  useEffect(() => {
    const img = new Image();
    img.src = '/src/assets/images/steampunk_level3_bg_1779774525082.png';
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, []);

  // Anim steam ticks
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(panX, panY);
      ctx.scale(scale, scale);

      // 1. Draw Steampunk Scene Background
      if (bgImgRef.current) {
        ctx.drawImage(bgImgRef.current, 0, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = '#0a0808';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // 2. Draw Astro-decoder Screen display glow (center)
      ctx.save();
      ctx.translate(400, 185);
      // Large circular dial console plate
      ctx.fillStyle = 'rgba(23, 17, 13, 0.4)';
      ctx.strokeStyle = '#8a684b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Outer golden gear teeth
      ctx.strokeStyle = '#5a402a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 76, 0, Math.PI * 2);
      ctx.stroke();

      // Neon-like energy alignments
      const aligned = gameState.isRingsAligned;
      ctx.save();
      if (aligned) {
        // Glowing vertical light-beam!
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.65)';
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#22c55e';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, -110);
        ctx.lineTo(0, 110);
        ctx.stroke();
      } else {
        // Flickering dim laser pointer guide
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -85);
        ctx.lineTo(0, 85);
        ctx.stroke();
      }
      ctx.restore();

      // Mini rendering of rings
      const colors = ['#ca8a04', '#ea580c', '#eab308'];
      gameState.ringsRotation.forEach((deg, index) => {
        ctx.save();
        ctx.rotate((deg * Math.PI) / 180);
        ctx.strokeStyle = colors[index];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 52 - index * 14, 0, Math.PI * 2);
        ctx.stroke();
        
        // draw notch notch (small star indicator on ring)
        ctx.fillStyle = colors[index];
        ctx.beginPath();
        ctx.arc(0, -(52 - index * 14), 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();

      // 3. Draw Pressure Level Gauges Wall (right x=660, y=140 area)
      ctx.save();
      ctx.translate(650, 140);
      ctx.fillStyle = '#221914';
      ctx.strokeStyle = '#5c412e';
      ctx.lineWidth = 2;
      ctx.fillRect(-50, -40, 100, 80);
      ctx.strokeRect(-50, -40, 100, 80);

      // Label Nixie plate
      ctx.fillStyle = '#0c0704';
      ctx.fillRect(-40, -32, 80, 14);
      ctx.fillStyle = '#ea580c';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('STEAM P-VAL REG', 0, -22);

      // Three round tiny meters
      const meterXs = [-28, 0, 28];
      const pVals = gameState.pressureValues;
      const meterNames = ['X', 'Y', 'Z'];

      meterXs.forEach((mx, mIdx) => {
        ctx.save();
        ctx.translate(mx, 16);
        ctx.fillStyle = '#fdf2e9';
        ctx.strokeStyle = '#422e20';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Safe green arc
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 10, -Math.PI * 0.25, Math.PI * 0.1);
        ctx.stroke();

        // Meter needle rotation
        const val = pVals[mIdx]; // 0 to 120
        // map 0 -> -120deg (-2rad), 120 -> 120deg (2rad)
        const needleAngle = -Math.PI * 0.8 + ((val / 120) * (Math.PI * 1.6));
        ctx.strokeStyle = val === 50 ? '#15803d' : '#991b1b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.sin(needleAngle) * 9, -Math.cos(needleAngle) * 9);
        ctx.stroke();

        // center pin
        ctx.fillStyle = '#1e1b18';
        ctx.beginPath();
        ctx.arc(0, 0, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = val === 50 ? '#22c55e' : '#ffeed4';
        ctx.font = 'bold 5px monospace';
        ctx.fillText(`${val}`, 0, 17);
        ctx.fillStyle = '#8a684b';
        ctx.fillText(meterNames[mIdx], 0, -13);
        ctx.restore();
      });
      ctx.restore();

      // 4. Draw Ceil Folding Hatch / Capsule Drop Container (top-center hanging)
      ctx.save();
      ctx.translate(400, 0);
      // Rusted ceiling beam
      ctx.fillStyle = '#31231a';
      ctx.fillRect(-80, 0, 160, 10);
      ctx.strokeStyle = '#231811';
      ctx.strokeRect(-80, 0, 160, 10);

      if (gameState.capsuleReady) {
        // Escape capsule is dropped fully inside ready for boarding at x=400, y=280!
        // Cable cord holding it
        ctx.strokeStyle = '#78716c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.lineTo(0, 250);
        ctx.stroke();

        // Brass Golden Spherical Capsule ship!
        ctx.translate(0, 250);
        ctx.save();
        // Hover float bob
        ctx.translate(0, Math.sin(Date.now() / 250) * 4);

        // Glass bubble outline showing robot shape inside if game completed!
        if (gameState.gameCompleted) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.ellipse(0, -6, 26, 32, 0, 0, Math.PI * 2);
          ctx.fill();

          // Green thrusters fire particles
          ctx.fillStyle = '#22c55e';
          for (let f = 0; f < 3; f++) {
            ctx.beginPath();
            ctx.arc(-10 + f * 10, 28 + Math.random() * 8, 4 + Math.random() * 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Metallic capsule sphere pod shell
        ctx.fillStyle = '#b45309';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 3.5;
        // Draw round body
        ctx.beginPath();
        ctx.arc(0, -5, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Round glass cabin window showing inside glow
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -7, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Draw inner metal control panel
        ctx.fillStyle = '#090d16';
        ctx.fillRect(-10, 0, 20, 7);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(-6, 2, 4, 3);

        ctx.restore();
      } else {
        // Hatch folded shut
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-30, 8, 60, 10);
        ctx.strokeRect(-30, 8, 60, 10);
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(0, 13, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();


      // 5. Steam Particles ticking
      if (steamParticlesRef.current.length > 0) {
        steamParticlesRef.current.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy -= 0.05;
          p.alpha -= 0.012;
          p.size += 0.25;

          ctx.fillStyle = `rgba(224, 212, 198, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        });
        steamParticlesRef.current = steamParticlesRef.current.filter(p => p.alpha > 0);
      }


      // 6. ROBOT NAVIGATION Interp (Disappear robot inside capsule if game completed!)
      if (!gameState.gameCompleted) {
        const rx = robotPosRef.current.x;
        const tx = robotTargetXRef.current;
        const isWalking = Math.abs(rx - tx) > 3;
        if (isWalking) {
          robotPosRef.current.x += rx < tx ? 2.5 : -2.5;
        } else {
          robotPosRef.current.x = tx;
        }

        // Render Robot
        ctx.save();
        ctx.translate(robotPosRef.current.x, robotPosRef.current.y);

        const wobble = isWalking ? Math.sin(Date.now() / 120) : 0;
        const legBob = isWalking ? Math.abs(Math.sin(Date.now() / 120)) * 4 : 0;

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 5, 20, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs
        [-8, 8].forEach((lx, li) => {
          ctx.save();
          ctx.translate(lx, 2);
          if (isWalking) ctx.rotate((li === 0 ? 1 : -1) * Math.sin(Date.now() / 120) * 0.4);
          ctx.strokeStyle = '#452b1b';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, 10 - legBob / 2);
          ctx.stroke();
          ctx.fillStyle = '#2c1a0e';
          ctx.fillRect(-5, 8 - legBob / 2, 10, 4);
          ctx.restore();
        });

        // Pelvis
        ctx.fillStyle = '#5c412e';
        ctx.strokeStyle = '#2d1c0f';
        ctx.lineWidth = 2;
        ctx.fillRect(-15, -10, 30, 14);
        ctx.strokeRect(-15, -10, 30, 14);

        // Spine neck
        ctx.strokeStyle = '#a1a1aa';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(5, -17);
        ctx.lineTo(-5, -24);
        ctx.lineTo(0, -30);
        ctx.stroke();

        // Torso
        ctx.save();
        ctx.translate(0, -22);
        ctx.rotate(wobble * 0.05);
        ctx.strokeStyle = '#5c413e';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-16, -10); ctx.lineTo(-24, isWalking ? wobble * 5 : 0);
        ctx.moveTo(16, -10); ctx.lineTo(24, isWalking ? -wobble * 5 : 0);
        ctx.stroke();

        ctx.fillStyle = '#7a5135';
        ctx.strokeStyle = '#2d1c0f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-16, -20, 32, 28, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Head
        ctx.save();
        ctx.translate(0, -32);
        ctx.rotate(wobble * 0.1);

        ctx.strokeStyle = '#6e4c30';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -18); ctx.lineTo(0, -30);
        ctx.stroke();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(0, -32, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#85593c';
        ctx.strokeStyle = '#2d1c0f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-12, -18, 24, 18, 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.shadowBlur = 6;
        ctx.shadowColor = '#fb923c';
        ctx.beginPath();
        ctx.arc(-5, -9, 4, 0, Math.PI * 2);
        ctx.arc(5, -9, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#002';
        ctx.beginPath();
        ctx.arc(-5, -9, 1.5, 0, Math.PI * 2);
        ctx.arc(5, -9, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        ctx.restore();
      }

      // Thought Bubble
      if (thoughtBubble) {
        ctx.save();
        const bx = robotPosRef.current.x + 15;
        const by = robotPosRef.current.y - 75;
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = '#4a2f1b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, by - 44, 120, 48, 12);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bx - 6, by - 6, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx - 14, by + 4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1e1b18';
        ctx.font = 'bold 9px font-sans';
        ctx.textAlign = 'center';

        if (thoughtBubble === 'astro_hint') {
          ctx.fillText('💫 星轨光标紊乱...', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('去调齐3个同心圆盘', bx + 60, by - 14);
        } else if (thoughtBubble === 'pressure_hint') {
          ctx.fillText('💥 压力过载预警！', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('把三个放气闸调到 50', bx + 60, by - 14);
        } else if (thoughtBubble === 'ready_hint') {
          ctx.fillText('🚀 飞天舱降到！', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('点击登陆，升空逃离！', bx + 60, by - 14);
        } else {
          ctx.font = '9px monospace';
          ctx.fillText(thoughtBubble, bx + 60, by - 20);
        }
        ctx.restore();
      }

      ctx.restore(); // Main zoom/pan restore

      animId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animId);
  }, [gameState, thoughtBubble, scale, panX, panY]);

  const triggerThought = (text: string) => {
    setThoughtBubble(text);
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    const id = window.setTimeout(() => setThoughtBubble(null), 4000);
    setBubbleTimer(id);
  };

  const handleZoomClick = (x: number, y: number) => {
    sound.playClick();

    // Floor navigation boundaries
    let finalTargetX = Math.min(Math.max(x, 100), 700);
    robotTargetXRef.current = finalTargetX;

    const distToAstroBox = Math.hypot(x - 400, y - 185);
    const distToPressureBox = Math.hypot(x - 650, y - 140);
    const distToCapsule = Math.hypot(x - 400, y - 240);

    setTimeout(() => {
      // Open Concentric Astro circle
      if (distToAstroBox < 75) {
        if (!gameState.isRingsAligned) {
          setShowAstroWheel(true);
        } else {
          triggerThought('🌟 星轨光路发射中！电路能量极其稳定。');
        }
      }

      // Open Valve equilibriums
      if (distToPressureBox < 50) {
        if (!gameState.isRingsAligned) {
          triggerThought('💡 需要先调和星轨仪通光孔，激活气压盘。');
        } else if (!gameState.isPressureBalanced) {
          setShowPressureBalancing(true);
        } else {
          triggerThought('💨 排压平衡已完美吻合：50 - 50 - 50！');
        }
      }

      // Enter Golden capsule to launch!
      if (distToCapsule < 45 && gameState.capsuleReady) {
        if (!gameState.gameCompleted) {
          setGameState(prev => ({ ...prev, gameCompleted: true }));
          sound.playSuccess();
          triggerThought('🚀 逃生舱点火中！再见这破烂工厂！');
          
          // Eject steam clouds
          for (let p = 0; p < 35; p++) {
            steamParticlesRef.current.push({
              x: 400 + (Math.random() - 0.5) * 50,
              y: 280,
              vx: (Math.random() - 0.5) * 10,
              vy: Math.random() * 5 + 2,
              alpha: 0.9,
              size: 5 + Math.random() * 12,
            });
          }

          // Delay to pop up victory card
          setTimeout(() => {
            const timeElapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
            onComplete({ moves: totalMoves, timeSec: timeElapsed });
          }, 3200);
        }
      }

      // Guide indicators if clicking empty space
      if (distToAstroBox >= 75 && distToPressureBox >= 50 && distToCapsule >= 45) {
        if (!gameState.isRingsAligned) {
          triggerThought('astro_hint');
        } else if (!gameState.isPressureBalanced) {
          triggerThought('pressure_hint');
        } else if (gameState.capsuleReady) {
          triggerThought('ready_hint');
        }
      }

    }, 350);
  };


  // CONCENTRIC STAR RINGS DECODER ENGINE
  const handleRingRotation = (ringIndex: number, amount: number) => {
    sound.playGearTick();
    setTotalMoves(m => m + 1);

    setGameState(prev => {
      const rot = [...prev.ringsRotation] as [number, number, number];
      
      // ROTATION LOGIC with linkage coupling:
      if (ringIndex === 0) {
        // Outer ring rotate leads to Middle ring counter rotate!
        rot[0] = (rot[0] + amount + 360) % 360;
        rot[1] = (rot[1] - amount + 360) % 360;
      } else if (ringIndex === 1) {
        // Middle ring rotate leads to Inner ring co-rotate!
        rot[1] = (rot[1] + amount + 360) % 360;
        rot[2] = (rot[2] + amount + 360) % 360;
      } else if (ringIndex === 2) {
        // Inner ring rotate leads to Outer ring counter rotate half-amount!
        rot[2] = (rot[2] + amount + 360) % 360;
        rot[0] = (rot[0] - amount / 2 + 360) % 360;
      }

      // Check if all notch aligned perfectly vertical at 0 degrees (with a 2 margin cushion)
      const aligned = (rot[0] % 360 === 0) && (rot[1] % 360 === 0) && (rot[2] % 360 === 0);
      
      if (aligned) {
        sound.playSuccess();
        setTimeout(() => {
          setShowAstroWheel(false);
          triggerThought('⚡ 星轨解码圆满！蒸汽高压阀瞬间报警！接下来平衡气压。');
        }, 1200);
      }

      return {
        ...prev,
        ringsRotation: rot,
        isRingsAligned: aligned,
      };
    });
  };


  // PRESSURE VALVES CONTROLLER BALANCE ENGINE
  const handlePressValve = (valveType: 'A' | 'B' | 'C') => {
    sound.playClick();
    setTotalMoves(m => m + 1);

    setGameState(prev => {
      const v = [...prev.pressureValues] as [number, number, number];

      // Valve mathematical offsets:
      if (valveType === 'A') {
        // Valve I: X + 15, Y - 10, Z - 5
        v[0] = Math.min(Math.max(v[0] + 15, 0), 120);
        v[1] = Math.min(Math.max(v[1] - 10, 0), 120);
        v[2] = Math.min(Math.max(v[2] - 5, 0), 120);
      } else if (valveType === 'B') {
        // Valve II: Y + 15, Z - 10
        v[1] = Math.min(Math.max(v[1] + 15, 0), 120);
        v[2] = Math.min(Math.max(v[2] - 10, 0), 120);
      } else if (valveType === 'C') {
        // Valve III: Z + 20, X - 10
        v[2] = Math.min(Math.max(v[2] + 20, 0), 120);
        v[0] = Math.min(Math.max(v[0] - 10, 0), 120);
      }

      const isBalanced = v[0] === 50 && v[1] === 50 && v[2] === 50;
      
      if (isBalanced) {
        sound.playSuccess();
        setTimeout(() => {
          setShowPressureBalancing(false);
          triggerThought('🌟 气压平衡 50-50-50 搞定！吊绳救生甲板缓缓降下！');
        }, 1200);
      }

      return {
        ...prev,
        pressureValues: v,
        isPressureBalanced: isBalanced,
        capsuleReady: isBalanced,
      };
    });
  };

  const resetPressureBoard = () => {
    sound.playClick();
    setGameState(prev => ({
      ...prev,
      pressureValues: [80, 65, 95], // Restores initial setup
      isPressureBalanced: false,
      capsuleReady: false,
    }));
  };

  return (
    <div className="relative flex flex-col justify-center items-center w-full h-full select-none">
      <canvas
        ref={canvasRef}
        width={800}
        height={450}
        className="w-full h-full bg-[#0c0806] cursor-crosshair border border-[#d97706]/20"
      />

      {/* DRAGGABLE ASTRO CIRCLE CLOSE-UP */}
      {showAstroWheel && (
        <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-4 z-40 animate-fade-in">
          <div className="relative w-[440px] bg-[#1a1410] border-4 border-[#6e5033] rounded-2xl p-5 shadow-[0_0_40px_black] text-[#dfc39e] flex flex-col">
            <h4 className="text-xs font-mono uppercase tracking-widest text-[#ca8a04] font-bold pb-2 border-b border-[#523724] text-center mb-4">
              💫 concentric 同心星轨仪译码面板 - CLOSE-UP
            </h4>

            {/* SVG Visual rings panel */}
            <div className="relative bg-[#080503] border-2 border-[#3c2718] rounded-xl h-[240px] flex items-center justify-center mb-4 overflow-hidden">
              <svg className="w-48 h-48">
                {/* 0 degree vertical target marker line */}
                <line x1="96" y1="0" x2="96" y2="192" stroke="rgba(34,197,94,0.3)" strokeWidth="1.5" strokeDasharray="3,3" />
                <circle cx="96" cy="96" r="3" fill="#ef4444" />

                {/* Outer Ring Slider (Ring 0) */}
                <g transform={`rotate(${gameState.ringsRotation[0]}, 96, 96)`}>
                  <circle cx="96" cy="96" r="70" fill="none" stroke="#ca8a04" strokeWidth="5" />
                  <circle cx="96" cy="26" r="4.5" fill="#ca8a04" />
                </g>

                {/* Middle Ring Slider (Ring 1) */}
                <g transform={`rotate(${gameState.ringsRotation[1]}, 96, 96)`}>
                  <circle cx="96" cy="96" r="50" fill="none" stroke="#ea580c" strokeWidth="4.5" />
                  <circle cx="96" cy="46" r="4" fill="#ea580c" />
                </g>

                {/* Inner Ring Slider (Ring 2) */}
                <g transform={`rotate(${gameState.ringsRotation[2]}, 96, 96)`}>
                  <circle cx="96" cy="96" r="30" fill="none" stroke="#eab308" strokeWidth="4" />
                  <circle cx="96" cy="66" r="3.5" fill="#eab308" />
                </g>

                {/* Emitters glowing green arrows if aligned */}
                {gameState.isRingsAligned && (
                  <circle cx="96" cy="12" r="6" fill="#22c55e" className="animate-ping" />
                )}
              </svg>

              <div className="absolute top-2 right-4 text-[9px] font-mono text-[#8a684b] text-right">
                <div>R-I (外): <span className="text-orange-400 font-bold">{gameState.ringsRotation[0]}°</span></div>
                <div>R-II (中): <span className="text-orange-400 font-bold">{gameState.ringsRotation[1]}°</span></div>
                <div>R-III (内): <span className="text-orange-400 font-bold">{gameState.ringsRotation[2]}°</span></div>
              </div>
            </div>

            {/* Increments Buttons Controller layout */}
            <div className="flex flex-col gap-3 p-3 bg-[#110e0c] border border-[#523724] rounded-xl mb-4">
              <span className="text-[10px] font-mono text-[#8a684b] uppercase text-center">
                双轴交互齿数卡轮控制盘 (联动偏置)
              </span>

              <div className="grid grid-cols-3 gap-3">
                {/* Ring I control */}
                <div className="flex flex-col gap-1.5 items-center">
                  <span className="text-[9px] font-mono text-yellow-500 font-bold">外连轴圈 I</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRingRotation(0, -45)}
                      className="px-2.5 py-1 bg-[#2c1d14] hover:bg-[#523724] text-[10px] font-bold border border-[#5a3d24] rounded text-[#dfc39e] cursor-pointer"
                    >
                      -45°
                    </button>
                    <button
                      onClick={() => handleRingRotation(0, 45)}
                      className="px-2.5 py-1 bg-[#2c1d14] hover:bg-[#523724] text-[10px] font-bold border border-[#5a3d24] rounded text-[#dfc39e] cursor-pointer"
                    >
                      +45°
                    </button>
                  </div>
                </div>

                {/* Ring II control */}
                <div className="flex flex-col gap-1.5 items-center">
                  <span className="text-[9px] font-mono text-orange-500 font-bold">中连轴圈 II</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRingRotation(1, -45)}
                      className="px-2.5 py-1 bg-[#2c1d14] hover:bg-[#523724] text-[10px] font-bold border border-[#5a3d24] rounded text-[#dfc39e] cursor-pointer"
                    >
                      -45°
                    </button>
                    <button
                      onClick={() => handleRingRotation(1, 45)}
                      className="px-2.5 py-1 bg-[#2c1d14] hover:bg-[#523724] text-[10px] font-bold border border-[#5a3d24] rounded text-[#dfc39e] cursor-pointer"
                    >
                      +45°
                    </button>
                  </div>
                </div>

                {/* Ring III control */}
                <div className="flex flex-col gap-1.5 items-center">
                  <span className="text-[9px] font-mono text-amber-500 font-bold">内连轴圈 III</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRingRotation(2, -45)}
                      className="px-2.5 py-1 bg-[#2c1d14] hover:bg-[#523724] text-[10px] font-bold border border-[#5a3d24] rounded text-[#dfc39e] cursor-pointer"
                    >
                      -45°
                    </button>
                    <button
                      onClick={() => handleRingRotation(2, 45)}
                      className="px-2.5 py-1 bg-[#2c1d14] hover:bg-[#523724] text-[10px] font-bold border border-[#5a3d24] rounded text-[#dfc39e] cursor-pointer"
                    >
                      +45°
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                sound.playClick();
                setShowAstroWheel(false);
              }}
              className="py-1.5 bg-[#422e20] hover:bg-[#5a3d24] text-xs font-mono font-bold tracking-wider rounded-lg border border-[#523724] cursor-pointer"
            >
              关闭圆盘舱
            </button>
          </div>
        </div>
      )}


      {/* STEAM PRESSURE EQ GAUGE BALANCE CLOSE-UP */}
      {showPressureBalancing && (
        <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-4 z-40 animate-fade-in">
          <div className="relative w-[440px] bg-[#1a1410] border-4 border-[#6e5033] rounded-2xl p-5 shadow-[0_0_40px_black] text-[#dfc39e] flex flex-col">
            <h4 className="text-xs font-mono uppercase tracking-widest text-[#ea580c] font-bold pb-2 border-b border-[#523724] text-center mb-4 flex items-center justify-center gap-1.5">
              <span>💨 极速气动放气截止阀平衡板</span>
            </h4>

            {/* Display Gauges values directly in close-up panels */}
            <div className="grid grid-cols-3 gap-4 mb-5">
              {['压力表 G-X', '压力表 G-Y', '压力表 G-Z'].map((n, idx) => {
                const isCorrect = gameState.pressureValues[idx] === 50;
                return (
                  <div key={idx} className="flex flex-col items-center p-3 bg-[#0d0906] border-2 border-[#523724] rounded-xl shadow-inner">
                    <span className="text-[9px] font-mono text-[#8a684b] mb-1.5">{n}</span>
                    <div 
                      className={`text-xl font-mono font-bold tracking-widest 
                        ${isCorrect ? 'text-emerald-500 drop-shadow-[0_0_5px_#10b981]' : 'text-orange-500'}
                      `}
                    >
                      {gameState.pressureValues[idx]} <span className="text-[7px] text-stone-500">psi</span>
                    </div>

                    {/* Progress visual tube bar */}
                    <div className="w-full bg-[#1b1411] h-3 ml-0 border border-stone-800 rounded-full mt-3 overflow-hidden p-[1px]">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 
                          ${isCorrect ? 'bg-emerald-500 shadow-[0_0_5px_#22c55e]' : 'bg-orange-600'}
                        `}
                        style={{ width: `${(gameState.pressureValues[idx] / 120) * 100}%` }}
                      />
                    </div>
                    {/* Tick optimal marker indicator */}
                    <div className="text-[7px] font-mono text-yellow-600 mt-1">目标: 50</div>
                  </div>
                );
              })}
            </div>

            {/* Controller active brass trigger levers */}
            <div className="flex flex-col gap-2.5 p-3 bg-[#110e0c] border border-[#5a3d24] rounded-xl mb-4 text-center">
              <span className="text-[9px] font-mono text-[#8a684b] tracking-wider uppercase">
                调节气液截止阀 RELEASE VALVES (加减变化)
              </span>

              <div className="flex items-center gap-4 justify-center">
                {/* Valve A */}
                <button
                  onClick={() => handlePressValve('A')}
                  className="flex flex-col items-center px-4 py-2 bg-[#2c1d14] hover:bg-orange-950 border border-orange-850 rounded-lg cursor-pointer transition-colors"
                >
                  <span className="text-xs font-serif font-bold text-orange-400">截止阀 I</span>
                  <span className="text-[8px] font-mono text-[#8a684b]/80 mt-1">X+15, Y-10, Z-5</span>
                </button>

                {/* Valve B */}
                <button
                  onClick={() => handlePressValve('B')}
                  className="flex flex-col items-center px-4 py-2 bg-[#2c1d14] hover:bg-orange-950 border border-orange-850 rounded-lg cursor-pointer transition-colors"
                >
                  <span className="text-xs font-serif font-bold text-orange-400">截止阀 II</span>
                  <span className="text-[8px] font-mono text-[#8a684b]/80 mt-1">Y+15, Z-10</span>
                </button>

                {/* Valve C */}
                <button
                  onClick={() => handlePressValve('C')}
                  className="flex flex-col items-center px-4 py-2 bg-[#2c1d14] hover:bg-orange-950 border border-orange-850 rounded-lg cursor-pointer transition-colors"
                >
                  <span className="text-xs font-serif font-bold text-orange-400">截止阀 III</span>
                  <span className="text-[8px] font-mono text-[#8a684b]/80 mt-1">Z+20, X-10</span>
                </button>
              </div>
            </div>

            {/* Reset */}
            <div className="flex gap-4 items-center justify-between">
              <button
                onClick={resetPressureBoard}
                className="px-4 py-1.5 bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-100 rounded-lg text-xs cursor-pointer tracking-wider font-mono"
              >
                复位平衡阀
              </button>

              <button
                onClick={() => {
                  sound.playClick();
                  setShowPressureBalancing(false);
                }}
                className="px-6 py-1.5 bg-[#422e20] hover:bg-[#523724] text-xs border border-[#523724] rounded-lg cursor-pointer tracking-wider"
              >
                关闭气压盖
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
