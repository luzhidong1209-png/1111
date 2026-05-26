/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { InventoryItem, Level2State, Position } from '../types';
import { sound } from '../utils/audio';
import { useCanvasZoom } from '../utils/useCanvasZoom';

interface Level2GearsProps {
  inventory: InventoryItem[];
  selectedItem: InventoryItem | null;
  onAddItem: (item: InventoryItem) => void;
  onRemoveItem: (item: InventoryItem) => void;
  onSelectItem: (item: InventoryItem | null) => void;
  onComplete: () => void;
  gameState: Level2State;
  setGameState: React.Dispatch<React.SetStateAction<Level2State>>;
}

export const Level2Gears: React.FC<Level2GearsProps> = ({
  inventory,
  selectedItem,
  onAddItem,
  onRemoveItem,
  onSelectItem,
  onComplete,
  gameState,
  setGameState,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Puzzle close-up overlays
  const [showGearAssembly, setShowGearAssembly] = useState(false);
  const [showSafePadlock, setShowSafePadlock] = useState(false);
  const [safeInput, setSafeInput] = useState('');
  const [keypadError, setKeypadError] = useState(false);

  // Drag gear local states in close-up
  const [draggingGear, setDraggingGear] = useState<'small' | 'medium' | 'large' | null>(null);
  const [dragOffset, setDragOffset] = useState<Position>({ x: 0, y: 0 });
  const [dragClientPos, setDragClientPos] = useState<Position>({ x: 0, y: 0 });

  // Spring physical dragging curves state for gears close-up
  const [physDragPos, setPhysDragPos] = useState<Position>({ x: 0, y: 0 });
  const physDragPosRef = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const targetDragPosRef = useRef({ x: 0, y: 0 });

  // Canvas zoom hook binding
  const { scale, panX, panY, resetZoom } = useCanvasZoom(canvasRef, (gameX, gameY) => {
    handleZoomClick(gameX, gameY);
  });

  // Gear physics interpolation loop
  useEffect(() => {
    if (!draggingGear) return;
    let animId: number;

    const tick = () => {
      const target = targetDragPosRef.current;
      const cur = physDragPosRef.current;

      const stiffness = 0.20; // spring tightness
      const damping = 0.78;   // physical friction weight

      const ax = (target.x - cur.x) * stiffness;
      const ay = (target.y - cur.y) * stiffness;

      cur.vx = (cur.vx + ax) * damping;
      cur.vy = (cur.vy + ay) * damping;

      cur.x += cur.vx;
      cur.y += cur.vy;

      setPhysDragPos({ x: cur.x, y: cur.y });
      animId = requestAnimationFrame(tick);
    };

    physDragPosRef.current = { x: dragClientPos.x, y: dragClientPos.y, vx: 0, vy: 0 };
    targetDragPosRef.current = { x: dragClientPos.x, y: dragClientPos.y };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [draggingGear]);

  // Robot navigation
  const robotPosRef = useRef({ x: 220, y: 390 });
  const robotTargetXRef = useRef(220);
  const [robotHeight, setRobotHeight] = useState(1.0);
  const [thoughtBubble, setThoughtBubble] = useState<string | null>(null);
  const [bubbleTimer, setBubbleTimer] = useState<number | null>(null);

  const bgImgRef = useRef<HTMLImageElement | null>(null);

  // Rotating angle for the rotating elements (fan, gears)
  const [rotationAngle, setRotationAngle] = useState(0);

  // Coordinates of pegs (pins) in the close-up gear assembly panel (relative to 400x320 box)
  // Peg A (left driver is at x=50, y=140. Peg B is middle left, Peg C is middle right, Peg D is far right drive mesh)
  const pegA = { x: 50, y: 150, radius: 10, label: '驱动主轴' }; // Fixed motor spinning!
  const pegB = { x: 130, y: 110, radius: 8, label: '销轴 I' };  // Peg 1 -> (Best for Small Gear, radius ~18 mesh)
  const pegC = { x: 210, y: 195, radius: 8, label: '销轴 II' }; // Peg 2 -> (Best for Large Gear, radius ~30 mesh)
  const pegD = { x: 295, y: 115, radius: 8, label: '销轴 III' };// Peg 3 -> (Best for Medium Gear, radius ~24 mesh)
  const pegE = { x: 350, y: 155, radius: 10, label: '连锁开关轴' }; // Target latch gear to open lock!

  // Preload level backdrop
  useEffect(() => {
    const img = new Image();
    img.src = '/src/assets/images/steampunk_level2_bg_1779774510190.png';
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, []);

  // Set up rotation ticking for active motors
  useEffect(() => {
    let animFrame: number;
    const tick = () => {
      setRotationAngle(prev => (prev + (gameState.gearsRotating ? 0.05 : 0)) % (Math.PI * 2));
      animFrame = requestAnimationFrame(tick);
    };
    animFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrame);
  }, [gameState.gearsRotating]);

  // Main canvas rendering loop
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
        ctx.fillStyle = '#110f0e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Decorative items
      // A blackboard on the left wall with safe numerical formulas drawn with chalk
      ctx.save();
      ctx.translate(330, 210);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-35, -25, 70, 50);
      ctx.strokeRect(-35, -25, 70, 50);
      
      // Chalk doodles
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-20, -10, 4, 0, Math.PI * 2); // rivet glyph
      ctx.moveTo(-16, -10); ctx.lineTo(-12, -10);
      
      ctx.moveTo(-15, 5); ctx.lineTo(-10, 15); ctx.lineTo(-5, 5); // wave pipe glyph
      ctx.moveTo(-5, -15); ctx.arc(-5, -15, 6, 0, Math.PI); // rotation dial glyph

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'italic 7px serif';
      ctx.fillText('● × ⌇ × ↻ = SAFE', -30, 18);
      ctx.restore();

      // 7 Golden Rivets glowing on left generator panel (x=105, y=280 area)
      ctx.save();
      ctx.fillStyle = '#fbbf24';
      ctx.shadowBlur = 4;
      ctx.shadowColor = '#d97706';
      // Render 7 studs
      const studs = [
        { x: 100, y: 240 }, { x: 115, y: 240 }, { x: 130, y: 240 },
        { x: 100, y: 255 }, { x: 115, y: 255 }, { x: 130, y: 255 },
        { x: 115, y: 270 }
      ];
      studs.forEach(stud => {
        ctx.beginPath();
        ctx.arc(stud.x, stud.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.shadowBlur = 0;
      ctx.restore();

      // 2. Draw Ventilating Fan (top right, spinning or blocked)
      ctx.save();
      ctx.translate(620, 110);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#291e14';
      ctx.fillStyle = '#0f0a07';
      ctx.beginPath();
      ctx.arc(0, 0, 45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Draw fan blades rotating
      ctx.save();
      // Fan speed decay
      let fanAngle = 0;
      if (!gameState.isFanStopped) {
        fanAngle = (Date.now() / 80) % (Math.PI * 2);
      }
      ctx.rotate(fanAngle);
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 10;
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 36);
        ctx.stroke();
      }
      ctx.restore();

      // If stopped, draw steel rod stuck violently in the blades!
      if (gameState.isFanStopped) {
        ctx.save();
        ctx.rotate(0.35);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-4, -48, 8, 96); // jammed bar
        ctx.fillStyle = '#475569';
        ctx.fillRect(-6, -42, 12, 10);
        ctx.restore();
      }

      // Draw Crowbar wedged inside (only if fan stopped, crowbar not found)
      if (gameState.isFanStopped && !gameState.hasCrowbarFound) {
        ctx.save();
        ctx.translate(8, 22);
        ctx.rotate(-0.85);
        // Rusty curved crowbar
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(15, 0);
        ctx.arc(15, -4, 4, Math.PI / 2, -Math.PI / 2, true);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 3. Draw Floor Steel Rod (if not picked up)
      if (!inventory.includes('steel_rod') && !gameState.isFanStopped) {
        ctx.save();
        ctx.translate(450, 396);
        ctx.rotate(-0.4);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-3, -25, 6, 50);
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(0, -25, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Draw Interactive Wall Clock Pressure Indicator (left)
      ctx.save();
      ctx.translate(115, 140);
      // Clock copper ring
      ctx.fillStyle = '#5c412e';
      ctx.strokeStyle = '#2d1c0f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dial face
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();

      // Clock tick marks and Roman indicators
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let mark = 0; mark < 12; mark++) {
        ctx.rotate(Math.PI / 6);
        ctx.moveTo(0, -19);
        ctx.lineTo(0, -16);
      }
      ctx.stroke();

      // Pointer hands rotating
      ctx.save();
      let hourAngle = 1.6; // fixed pointing to ~6 counts
      ctx.rotate(hourAngle);
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -11);
      ctx.stroke();
      ctx.restore();

      // If clock is pried open, hang a gear loosely or draw clock front hanging
      if (gameState.isClockOpened) {
        // Hinged hatch swung open
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-19, -24);
        ctx.translate(-24, -10);
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();

        // Draw small gold gear inside clock mechanism (if not picked up)
        if (!inventory.includes('small_gear') && !gameState.gearsPlaced.small) {
          ctx.save();
          ctx.translate(24, 10); // center of clock face
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();

      // 5. Draw High Bracket Scaffold (scaffolding bracket at top left x=210, y=100)
      ctx.save();
      ctx.translate(270, 100);
      ctx.fillStyle = '#312217';
      ctx.strokeStyle = '#1b120c';
      ctx.lineWidth = 2;
      ctx.fillRect(-22, -4, 44, 8); // platform shelf
      ctx.strokeRect(-22, -4, 44, 8);
      // Support struts
      ctx.beginPath();
      ctx.moveTo(-18, 4); ctx.lineTo(-12, 35);
      ctx.moveTo(18, 4); ctx.lineTo(12, 35);
      ctx.stroke();

      // Medium Gear sitting on shelf (if not grabbed)
      if (!inventory.includes('medium_gear') && !gameState.gearsPlaced.medium) {
        ctx.save();
        ctx.translate(0, -16);
        ctx.fillStyle = '#14b8a6';
        ctx.strokeStyle = '#0f766e';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 6. Draw Numeric Safe (heavy metal box left-center floor)
      ctx.save();
      ctx.translate(200, 380);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.fillRect(-25, -30, 50, 42);
      ctx.strokeRect(-25, -30, 50, 42);

      // Padlock keypad dial illustration
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(-10, -22, 20, 12);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-8, -20, 16, 8);

      if (gameState.isSafeOpened) {
        // Safe doors thrown open
        ctx.fillStyle = '#111827';
        ctx.fillRect(-25, -30, 50, 42); // interior darkness
        // Safe swing door
        ctx.translate(-30, 0);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-22, -30, 22, 42);
        ctx.strokeStyle = '#64748b';
        ctx.strokeRect(-22, -30, 22, 42);

        // Large Gear sticking inside safe (if not picked up)
        if (!inventory.includes('large_gear') && !gameState.gearsPlaced.large) {
          ctx.translate(30, 0); // back to interior
          ctx.beginPath();
          ctx.arc(0, -8, 16, 0, Math.PI * 2);
          ctx.fillStyle = '#b45309';
          ctx.fill();
        }
      }
      ctx.restore();

      // 7. Draw Vault Door locks and Gears Box (Right wall)
      ctx.save();
      ctx.translate(720, 260);
      // Double sliding massive door frame
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-35, -110, 70, 220);
      ctx.strokeStyle = '#5a3d24';
      ctx.lineWidth = 3;
      ctx.strokeRect(-35, -110, 70, 220);

      if (gameState.isDoorUnlocked) {
        // Door is fully open showing dark passage & clean platform!
        ctx.fillStyle = '#0f0a07';
        ctx.fillRect(-30, -106, 60, 212);
        // glowing green lamps
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(-42, -50, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Vault door closed with three massive horizontal security locks
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(-30, -106, 60, 212);
        
        // Horizontal latches
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        // Three slots
        ctx.fillRect(-45, -60, 55, 16);
        ctx.strokeRect(-45, -60, 55, 16);
        
        ctx.fillRect(-45, -10, 55, 16);
        ctx.strokeRect(-45, -10, 55, 16);

        ctx.fillRect(-45, 40, 55, 16);
        ctx.strokeRect(-45, 40, 55, 16);

        // Grid plates on locked doors
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-30, -106); ctx.lineTo(-30, 106);
        ctx.stroke();
      }
      ctx.restore();

      // Clockwork Gears Panel small box indicator on the wall (x=500, y=240)
      ctx.save();
      ctx.translate(500, 240);
      // Brass box frame
      ctx.fillStyle = '#31231a';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-20, -25, 40, 50);
      ctx.strokeRect(-20, -25, 40, 50);

      // Mini gears drawn inside spinning or static
      ctx.translate(0, -6);
      ctx.save();
      const currentRot = gameState.gearsRotating ? rotationAngle : 0;
      ctx.rotate(currentRot);
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      // Draw teeth ticks
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let ti = 0; ti < 8; ti++) {
        ctx.rotate(Math.PI / 4);
        ctx.moveTo(0, -10);
        ctx.lineTo(0, -7);
      }
      ctx.stroke();
      ctx.restore();

      ctx.translate(0, 15);
      ctx.save();
      ctx.rotate(-currentRot);
      ctx.fillStyle = '#14b8a6';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();


      // 8. ROBOT INTERPOLATION MOVEMENT & RENDER
      const rx = robotPosRef.current.x;
      const tx = robotTargetXRef.current;
      const isWalking = Math.abs(rx - tx) > 3;
      if (isWalking) {
        robotPosRef.current.x += rx < tx ? 2.5 : -2.5;
      } else {
        robotPosRef.current.x = tx;
      }

      // Render robot
      ctx.save();
      ctx.translate(robotPosRef.current.x, robotPosRef.current.y);

      // Walk wobble
      const wobble = isWalking ? Math.sin(Date.now() / 125) : 0;
      const legBob = isWalking ? Math.abs(Math.sin(Date.now() / 125)) * 4 : 0;
      const neckOffset = (robotHeight - 1.0) * 50;

      // Legs shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 5, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      [-8, 8].forEach((lx, li) => {
        ctx.save();
        ctx.translate(lx, 2);
        if (isWalking) ctx.rotate((li === 0 ? 1 : -1) * Math.sin(Date.now() / 125) * 0.4);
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

      // Spine index
      ctx.strokeStyle = '#a1a1aa';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      const step = (-28 - neckOffset + 10) / 5;
      for (let s = 1; s <= 5; s++) {
        const segY = -10 + step * s;
        ctx.lineTo(s % 2 === 0 ? -5 : 5, segY - step / 2);
        ctx.lineTo(0, segY);
      }
      ctx.stroke();

      // Chest Torso
      ctx.save();
      ctx.translate(0, -22 - neckOffset / 2);
      ctx.rotate(wobble * 0.05);
      
      // Arms
      ctx.strokeStyle = '#5c413e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-16, -10);
      ctx.lineTo(-24, isWalking ? wobble * 5 : 0);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(16, -10);
      if (robotHeight > 1.35) {
        ctx.lineTo(24, -28); // high stretch reaching
      } else {
        ctx.lineTo(24, isWalking ? -wobble * 5 : 0);
      }
      ctx.stroke();

      // Torso cylinder core
      ctx.fillStyle = '#7a5135';
      ctx.strokeStyle = '#2d1c0f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-16, -20, 32, 28, 4);
      ctx.fill();
      ctx.stroke();

      // indicator lamp
      ctx.fillStyle = '#000';
      ctx.fillRect(-6, -15, 12, 6);
      ctx.fillStyle = gameState.isDoorUnlocked ? '#22c55e' : '#14b8a6';
      ctx.fillRect(-4, -14, 8, 4);
      ctx.restore();

      // Head
      ctx.save();
      ctx.translate(0, -32 - neckOffset);
      ctx.rotate(wobble * 0.1);

      // Antenna
      ctx.strokeStyle = '#6e4c30';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -18); ctx.lineTo(0, -30);
      ctx.stroke();
      ctx.fillStyle = gameState.isDoorUnlocked ? '#22c55e' : '#14b8a6';
      ctx.beginPath();
      ctx.arc(0, -32, 4, 0, Math.PI * 2);
      ctx.fill();

      // Head box
      ctx.fillStyle = '#85593c';
      ctx.strokeStyle = '#2d1c0f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-12, -18, 24, 18, 2);
      ctx.fill();
      ctx.stroke();

      // Eyes
      ctx.fillStyle = '#fef08a';
      ctx.shadowBlur = 6;
      ctx.shadowColor = '#14b8a6';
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

      // Thought Bubbles
      if (thoughtBubble) {
        ctx.save();
        const bx = robotPosRef.current.x + 15;
        const by = robotPosRef.current.y - 75 - neckOffset;
        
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

        if (thoughtBubble === 'fan_hint') {
          ctx.fillText('⏳ 风扇转太快！', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('需要 钢棒 卡住叶片', bx + 60, by - 14);
        } else if (thoughtBubble === 'clock_hint') {
          ctx.fillText('🕰️ 时钟边缘缝隙...', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('用 撬棍 撬开钟面盖', bx + 60, by - 14);
        } else if (thoughtBubble === 'scaffold_hint') {
          ctx.fillText('🧗‍♂️ 高处的绿齿轮...', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('拉高身体抓取试试', bx + 60, by - 14);
        } else if (thoughtBubble === 'safe_hint') {
          ctx.fillText('🗝️ 保险大铁箱...', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('看黑板找3位密码', bx + 60, by - 14);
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
  }, [gameState, robotHeight, thoughtBubble, inventory, scale, panX, panY]);

  const triggerThought = (text: string) => {
    setThoughtBubble(text);
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    const id = window.setTimeout(() => setThoughtBubble(null), 4000);
    setBubbleTimer(id);
  };

  // Click handler
  const handleZoomClick = (x: number, y: number) => {
    sound.playClick();

    // Walking path bounding
    let finalTargetX = Math.min(Math.max(x, 100), 700);
    robotTargetXRef.current = finalTargetX;

    // Distances
    const distToRod = Math.hypot(x - 450, y - 396);
    const distToFan = Math.hypot(x - 620, y - 110);
    const distToClock = Math.hypot(x - 115, y - 140);
    const distToScaffold = Math.hypot(x - 270, y - 100);
    const distToSafe = Math.hypot(x - 200, y - 380);
    const distToGearsBox = Math.hypot(x - 500, y - 240);
    const distToVaultDoor = Math.hypot(x - 720, y - 265);

    setTimeout(() => {
      // Pick up Steel Rod
      if (distToRod < 35 && !inventory.includes('steel_rod') && !gameState.isFanStopped) {
        onAddItem('steel_rod');
        sound.playSuccess();
        triggerThought('🎒 取得 强力钢钎阻停杆');
      }

      // Jam Fan with Rod / Grab Crowbar
      if (distToFan < 50) {
        if (selectedItem === 'steel_rod') {
          onRemoveItem('steel_rod');
          onSelectItem(null);
          setGameState(prev => ({ ...prev, isFanStopped: true }));
          sound.playLever();
          triggerThought('💥 CLANG! 飞轮卡死停转！');
        } else if (gameState.isFanStopped && !gameState.hasCrowbarFound) {
          onAddItem('crowbar');
          sound.playSuccess();
          setGameState(prev => ({ ...prev, hasCrowbarFound: true }));
          triggerThought('🎒 取得 弯撬棍');
        } else if (!gameState.isFanStopped) {
          triggerThought('fan_hint');
        }
      }

      // Open wall clock with Crowbar / Grab small gear
      if (distToClock < 45) {
        if (selectedItem === 'crowbar') {
          onRemoveItem('crowbar');
          onSelectItem(null);
          setGameState(prev => ({ ...prev, isClockOpened: true }));
          sound.playLever();
          triggerThought('🧩 咔哒！撬开钟盖，露出配件！');
        } else if (gameState.isClockOpened && !inventory.includes('small_gear') && !gameState.gearsPlaced.small) {
          onAddItem('small_gear');
          sound.playSuccess();
          triggerThought('🎒 收集 铜小齿轮');
        } else if (!gameState.isClockOpened) {
          triggerThought('clock_hint');
        }
      }

      // Scaffold Grab Medium Gear (requires stretch)
      if (distToScaffold < 45) {
        if (robotHeight > 1.4 && !inventory.includes('medium_gear') && !gameState.gearsPlaced.medium) {
          onAddItem('medium_gear');
          sound.playSuccess();
          triggerThought('🎒 取得 青铜中齿轮');
        } else if (!inventory.includes('medium_gear') && !gameState.gearsPlaced.medium) {
          triggerThought('scaffold_hint');
        }
      }

      // Open Safe padlock combinations
      if (distToSafe < 45) {
        if (gameState.isSafeOpened) {
          if (!inventory.includes('large_gear') && !gameState.gearsPlaced.large) {
            onAddItem('large_gear');
            sound.playSuccess();
            triggerThought('🎒 获得 重量铁大齿轮');
          }
        } else {
          setShowSafePadlock(true);
        }
      }

      // Gears Box Gear Assembly close-up trigger
      if (distToGearsBox < 40) {
        setShowGearAssembly(true);
      }

      // Exit level
      if (distToVaultDoor < 60) {
        if (gameState.isDoorUnlocked) {
          sound.playSuccess();
          onComplete(); // Launch level 3!
        } else {
          triggerThought('🔐 门栓闭合中。需要连接传动轮系。');
        }
      }

    }, 350);
  };

  // KEYPAD PADLOCK HANDLERS
  const handleKeypadPress = (val: string) => {
    sound.playClick();
    if (safeInput.length < 3) {
      setSafeInput(prev => prev + val);
    }
  };

  const handleKeypadClear = () => {
    sound.playClick();
    setSafeInput('');
    setKeypadError(false);
  };

  const handleKeypadSubmit = () => {
    if (safeInput === '736') {
      sound.playSuccess();
      setGameState(prev => ({ ...prev, isSafeOpened: true }));
      setShowSafePadlock(false);
      triggerThought('🔓 OK! 保险柜锁栓移开！');
    } else {
      sound.playFailure();
      setKeypadError(true);
      setTimeout(() => setKeypadError(false), 800);
    }
  };


  // SPECIAL DRAG GEAR ASSEMBLY IN CLOSE-UP POPUP
  const handlePegDropped = (gearType: 'small' | 'medium' | 'large', pegIndex: number) => {
    sound.playClick();
    setGameState(prev => {
      const pins = { ...prev.gearsPlaced };

      // Find if anyone occupies the peg, wipe them back to briefcase or swap
      if (pins.small === pegIndex) pins.small = null;
      if (pins.medium === pegIndex) pins.medium = null;
      if (pins.large === pegIndex) pins.large = null;

      pins[gearType] = pegIndex;

      // Check if perfect transmission chain matches axles spacing mesh:
      // Gears correct placement peg configuration:
      // pegB (index 1): radius ~18 (Small Gear fits great)
      // pegC (index 2): radius ~30 (Large Gear fits great)
      // pegD (index 3): radius ~24 (Medium Gear fits great)
      // If Small is pegB (1), Large is pegC (2), and Medium is pegD (3), then chain flows Driver -> Small -> Large -> Medium -> Switch pegE!
      const activeChain = pins.small === 1 && pins.large === 2 && pins.medium === 3;
      
      let doorActive = prev.isDoorUnlocked;
      if (activeChain) {
        sound.playSuccess();
        doorActive = true;
      }

      return {
        ...prev,
        gearsPlaced: pins,
        gearsRotating: activeChain,
        isDoorUnlocked: doorActive,
      };
    });

    onRemoveItem(`${gearType}_gear` as InventoryItem);
  };

  const resetPegGears = () => {
    sound.playClick();
    
    // Put gears back to inventory
    if (gameState.gearsPlaced.small !== null) onAddItem('small_gear');
    if (gameState.gearsPlaced.medium !== null) onAddItem('medium_gear');
    if (gameState.gearsPlaced.large !== null) onAddItem('large_gear');

    setGameState(prev => ({
      ...prev,
      gearsPlaced: { small: null, medium: null, large: null },
      gearsRotating: false,
      isDoorUnlocked: false,
    }));
  };

  const handleGearMouseDown = (e: React.MouseEvent, type: 'small' | 'medium' | 'large') => {
    e.preventDefault();
    sound.playClick();
    setDraggingGear(type);
    
    // Position tracking
    const target = e.currentTarget.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - target.left,
      y: e.clientY - target.top,
    });
    setDragClientPos({ x: e.clientX, y: e.clientY });
    targetDragPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleGearTouchStart = (e: React.TouchEvent, type: 'small' | 'medium' | 'large') => {
    sound.playClick();
    setDraggingGear(type);

    const target = e.currentTarget.getBoundingClientRect();
    const touch = e.touches[0];
    
    setDragOffset({
      x: touch.clientX - target.left,
      y: touch.clientY - target.top,
    });
    setDragClientPos({ x: touch.clientX, y: touch.clientY });
    targetDragPosRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleGearMouseMove = (e: React.MouseEvent) => {
    if (!draggingGear) return;
    setDragClientPos({ x: e.clientX, y: e.clientY });
    targetDragPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleGearTouchMove = (e: React.TouchEvent) => {
    if (!draggingGear) return;
    const touch = e.touches[0];
    setDragClientPos({ x: touch.clientX, y: touch.clientY });
    targetDragPosRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleGearMouseUp = (e: React.MouseEvent) => {
    if (!draggingGear) return;

    // Detect overlap area with the three peg holes (pins)
    const overlayBox = document.getElementById('gears-blueprint-box')?.getBoundingClientRect();
    if (!overlayBox) {
      setDraggingGear(null);
      return;
    }

    // Translate drop client coords to Box coordinates
    const curX = e.clientX - overlayBox.left;
    const curY = e.clientY - overlayBox.top;

    // Check distance to our 3 interactive Pegs: index 1 (PegB), index 2 (PegC), index 3 (PegD)
    const pegs = [
      { idx: 1, pos: pegB },
      { idx: 2, pos: pegC },
      { idx: 3, pos: pegD }
    ];

    let droppedIdx = -1;
    for (const peg of pegs) {
      const d = Math.hypot(curX - peg.pos.x, curY - peg.pos.y);
      if (d < 35) { // broad drop trigger tolerance
        droppedIdx = peg.idx;
        break;
      }
    }

    if (droppedIdx !== -1) {
      handlePegDropped(draggingGear, droppedIdx);
    }

    setDraggingGear(null);
  };

  const handleGearTouchEnd = (e: React.TouchEvent) => {
    if (!draggingGear) return;

    const overlayBox = document.getElementById('gears-blueprint-box')?.getBoundingClientRect();
    if (!overlayBox) {
      setDraggingGear(null);
      return;
    }

    const lastX = targetDragPosRef.current.x;
    const lastY = targetDragPosRef.current.y;

    const curX = lastX - overlayBox.left;
    const curY = lastY - overlayBox.top;

    const pegs = [
      { idx: 1, pos: pegB },
      { idx: 2, pos: pegC },
      { idx: 3, pos: pegD }
    ];

    let droppedIdx = -1;
    for (const peg of pegs) {
      const d = Math.hypot(curX - peg.pos.x, curY - peg.pos.y);
      if (d < 35) {
        droppedIdx = peg.idx;
        break;
      }
    }

    if (droppedIdx !== -1) {
      handlePegDropped(draggingGear, droppedIdx);
    }

    setDraggingGear(null);
  };

  return (
    <div 
      className="relative flex flex-col justify-center items-center w-full h-full select-none" 
      onMouseMove={handleGearMouseMove} 
      onMouseUp={handleGearMouseUp}
      onTouchMove={handleGearTouchMove}
      onTouchEnd={handleGearTouchEnd}
    >
      {/* 16:9 Gameplay Layer */}
      <canvas
        ref={canvasRef}
        width={800}
        height={450}
        className="w-full h-full bg-[#15110e] cursor-crosshair border border-[#4a2e1c]"
      />

      {/* Stretch Height Slider */}
      <div className="absolute right-4 bottom-22 flex flex-col items-center bg-[#18110b]/85 border-2 border-[#523724] p-3 rounded-2xl gap-2 z-20 w-16">
        <span className="text-[9px] font-mono font-bold text-[#ffeed4]">RESIZE</span>
        <input
          type="range"
          min="1.0"
          max="1.8"
          step="0.05"
          value={robotHeight}
          onChange={(e) => {
            setRobotHeight(parseFloat(e.target.value));
            sound.playGearTick();
          }}
          className="h-28 w-1.5 accent-orange-500 cursor-ns-resize rounded bg-[#3c2a1e]"
        />
        <span className="text-[10px] font-bold text-orange-400">{((robotHeight - 1) * 100).toFixed(0)}%</span>
      </div>

      {/* COMBINATIONS KEYPAD OVERLAY FOR THE SAFE */}
      {showSafePadlock && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-40 animate-fade-in">
          <div className="relative w-80 bg-[#16120e] border-4 border-[#6e5033] rounded-2xl p-5 shadow-[0_0_35px_black] text-[#dfc39e] flex flex-col items-center">
            <h4 className="text-xs font-mono uppercase tracking-widest text-[#ca8a04] font-bold pb-2 mb-4 border-b border-[#523724] w-full text-center">
              🔐 锁匠齿合保险箱密码锁
            </h4>

            {/* Glowing Screen display of entered safe path */}
            <div 
              className={`w-full py-3 mb-4 rounded-xl text-center bg-[#070504] border border-[#523724] font-mono text-2xl tracking-widest text-orange-500 font-bold shadow-inner 
                ${keypadError ? 'bg-red-950 border-red-700 text-red-500 animate-pulse' : ''}
              `}
            >
              {keypadError ? 'ERROR' : safeInput.padEnd(3, '·')}
            </div>

            {/* Buttons grid */}
            <div className="grid grid-cols-3 gap-3 w-full mb-4">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                <button
                  key={num}
                  onClick={() => handleKeypadPress(num)}
                  disabled={safeInput.length >= 3}
                  className="py-2.5 rounded-lg bg-[#271d15] hover:bg-[#4a3627] active:scale-95 border border-[#523724] text-[#dfc39e] font-serif font-bold cursor-pointer transition-all"
                >
                  {num}
                </button>
              ))}
              <button
                onClick={handleKeypadClear}
                className="py-2.5 rounded-lg bg-red-950/80 hover:bg-red-900 border border-red-900 text-red-250 font-mono text-xs font-bold cursor-pointer transition-all"
              >
                C
              </button>
              <button
                onClick={() => handleKeypadPress('0')}
                disabled={safeInput.length >= 3}
                className="py-2.5 rounded-lg bg-[#271d15] hover:bg-[#4a3627] active:scale-95 border border-[#523724] text-[#dfc39e] font-serif font-bold cursor-pointer transition-all"
              >
                0
              </button>
              <button
                onClick={handleKeypadSubmit}
                className="py-2.5 rounded-lg bg-emerald-950/85 hover:bg-emerald-900 border border-emerald-800 text-emerald-100 font-mono text-xs font-bold cursor-pointer transition-all"
              >
                OK
              </button>
            </div>

            <button
              onClick={() => {
                sound.playClick();
                setShowSafePadlock(false);
              }}
              className="text-xs text-stone-500 hover:text-stone-300 underline cursor-pointer"
            >
              取消并退出
            </button>
          </div>
        </div>
      )}


      {/* GEARS ASSEMBLY PUZZLE BOARD CLOSE-UP */}
      {showGearAssembly && (
        <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-4 z-40 animate-fade-in">
          <div className="relative w-[500px] bg-[#1a1410] border-4 border-[#6e5033] rounded-2xl p-5 shadow-[0_0_40px_black] text-[#dfc39e] flex flex-col">
            <h4 className="text-sm font-mono uppercase tracking-widest text-[#14b8a6] font-bold pb-2 border-b border-[#523724] text-center mb-4 flex items-center justify-center gap-2">
              <span>🕰️ 联动齿轮传动卡槽箱 · CLOSE-UP</span>
            </h4>

            {/* Graphic Peg drawing blueprint layout */}
            <div 
              id="gears-blueprint-box"
              className="relative bg-[#0d0907] border-2 border-[#452b1b] rounded-xl h-[260px] overflow-hidden shadow-inner mb-4 flex items-center justify-center"
            >
              {/* Gears SVG board layout */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {/* Visual Connection flow wires/shaft line guides */}
                <path d="M 50 150 L 130 110 L 210 195 L 295 115 L 350 155" fill="none" stroke="#291c13" strokeWidth="4" />
                
                {/* Left Active Driver Motor spinning shaft */}
                <g className="origin-center" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                  <g transform={`translate(50, 150) rotate(${(rotationAngle * 57.3)})`}>
                    <circle cx="0" cy="0" r="16" fill="none" stroke="#6b7280" strokeWidth="5" />
                    {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
                      <rect key={deg} x="-3" y="-22" width="6" height="8" rx="1.5" fill="#6b7280" transform={`rotate(${deg})`} />
                    ))}
                    <circle cx="0" cy="0" r="22" fill="none" stroke="#4b5563" strokeWidth="1" />
                    <circle cx="0" cy="0" r="4" fill="#111827" />
                  </g>
                </g>

                {/* Right Outlet Latch Mesh gear spinning */}
                <g>
                  <g transform={`translate(350, 155) rotate(${(-rotationAngle * 35.5)})`}>
                    <circle cx="0" cy="0" r="20" fill="none" stroke="#b45309" strokeWidth="6" />
                    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => (
                      <rect key={deg} x="-3.5" y="-27" width="7" height="9" rx="1.5" fill="#b45309" transform={`rotate(${deg})`} />
                    ))}
                    <circle cx="0" cy="0" r="5" fill="#111" />
                  </g>
                </g>

                {/* Draw placed gears based on positions */}
                {gameState.gearsPlaced.small === 1 && (
                  <g transform={`translate(130, 110) rotate(${-rotationAngle * 90})`}>
                    <circle cx="0" cy="0" r="18" fill="none" stroke="#eab308" strokeWidth="8" />
                    {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
                      <rect key={deg} x="-4" y="-23" width="8" height="8" rx="1" fill="#eab308" transform={`rotate(${deg})`} />
                    ))}
                    <circle cx="0" cy="0" r="4" fill="#000" />
                  </g>
                )}

                {/* Medium gear on pegD (3) */}
                {gameState.gearsPlaced.medium === 3 && (
                  <g transform={`translate(295, 115) rotate(${-rotationAngle * 65})`}>
                    <circle cx="0" cy="0" r="24" fill="none" stroke="#14b8a6" strokeWidth="10" />
                    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => (
                      <rect key={deg} x="-5" y="-31" width="10" height="10" rx="1.5" fill="#14b8a6" transform={`rotate(${deg})`} />
                    ))}
                    <circle cx="0" cy="0" r="5" fill="#000" />
                  </g>
                )}

                {/* Large gear on pegC (2) */}
                {gameState.gearsPlaced.large === 2 && (
                  <g transform={`translate(210, 195) rotate(${(rotationAngle * 45)})`}>
                    <circle cx="0" cy="0" r="30" fill="none" stroke="#854d0e" strokeWidth="12" />
                    {[0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340].map(deg => (
                      <rect key={deg} x="-6" y="-39" width="12" height="12" rx="2" fill="#854d0e" transform={`rotate(${deg})`} />
                    ))}
                    <circle cx="0" cy="0" r="6" fill="#000" />
                  </g>
                )}
              </svg>

              {/* Pin points rendered as physical round studs */}
              {/* PEG B (Index 1) */}
              {gameState.gearsPlaced.small !== 1 && (
                <div 
                  className="absolute w-6 h-6 rounded-full border border-orange-500/30 bg-stone-950 flex items-center justify-center font-bold text-[8px] text-[#8a684b] hover:bg-stone-900 cursor-pointer shadow-inner"
                  style={{ left: pegB.x - 12, top: pegB.y - 12 }}
                >
                  P1
                </div>
              )}

              {/* PEG C (Index 2) */}
              {gameState.gearsPlaced.large !== 2 && (
                <div 
                  className="absolute w-6 h-6 rounded-full border border-orange-500/30 bg-stone-950 flex items-center justify-center font-bold text-[8px] text-[#8a684b] hover:bg-stone-900 cursor-pointer shadow-inner"
                  style={{ left: pegC.x - 12, top: pegC.y - 12 }}
                >
                  P2
                </div>
              )}

              {/* PEG D (Index 3) */}
              {gameState.gearsPlaced.medium !== 3 && (
                <div 
                  className="absolute w-6 h-6 rounded-full border border-orange-500/30 bg-stone-950 flex items-center justify-center font-bold text-[8px] text-[#8a684b] hover:bg-stone-900 cursor-pointer shadow-inner"
                  style={{ left: pegD.x - 12, top: pegD.y - 12 }}
                >
                  P3
                </div>
              )}

              {/* Active spinning gears display in container when chain is solved */}
              {gameState.gearsRotating && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-[#14532d]/85 rounded-full border border-emerald-500 font-mono text-[10px] text-emerald-300 font-bold animate-pulse">
                  ⚙️ 齿轮耦合成功！液压重门开启中...
                </div>
              )}
            </div>

            {/* Available gears inside briefcase toolbar for placing */}
            <div id="briefcase-toolbar" className="flex flex-col gap-2 p-3 bg-[#110e0c] rounded-xl border border-[#452b1b] mb-4">
              <span className="text-[9px] font-mono tracking-widest text-[#8a684b]">
                备用箱 (可拖动齿轮到对应卡槽 Peg 销)
              </span>
              
              <div className="flex items-center gap-6 justify-center py-2 h-16">
                {/* Small gear drawer slot */}
                {inventory.includes('small_gear') && !gameState.gearsPlaced.small && (
                  <div
                    onMouseDown={(e) => handleGearMouseDown(e, 'small')}
                    onTouchStart={(e) => handleGearTouchStart(e, 'small')}
                    className="relative px-3 py-1 bg-yellow-905/20 border border-yellow-600 rounded-lg cursor-grab active:cursor-grabbing text-[11px] font-mono text-yellow-400 font-semibold flex items-center gap-1 hover:bg-yellow-950/40"
                  >
                    <span>⚙️ 铜小轮</span>
                  </div>
                )}

                {/* Medium gear drawer slot */}
                {inventory.includes('medium_gear') && !gameState.gearsPlaced.medium && (
                  <div
                    onMouseDown={(e) => handleGearMouseDown(e, 'medium')}
                    onTouchStart={(e) => handleGearTouchStart(e, 'medium')}
                    className="relative px-3 py-1 bg-teal-905/20 border border-teal-600 rounded-lg cursor-grab active:cursor-grabbing text-[11px] font-mono text-teal-400 font-semibold flex items-center gap-1 hover:bg-teal-950/40"
                  >
                    <span>⚙️ 青铜中轮</span>
                  </div>
                )}

                {/* Large gear drawer slot */}
                {inventory.includes('large_gear') && !gameState.gearsPlaced.large && (
                  <div
                    onMouseDown={(e) => handleGearMouseDown(e, 'large')}
                    onTouchStart={(e) => handleGearTouchStart(e, 'large')}
                    className="relative px-3 py-1 bg-amber-905/20 border border-amber-600 rounded-lg cursor-grab active:cursor-grabbing text-[11px] font-mono text-amber-500 font-semibold flex items-center gap-1 hover:bg-amber-955/40"
                  >
                    <span>⚙️ 重重轮</span>
                  </div>
                )}

                {/* If all placed */}
                {gameState.gearsPlaced.small !== null && gameState.gearsPlaced.medium !== null && gameState.gearsPlaced.large !== null && (
                  <span className="text-stone-500 text-[10px] font-mono">所有卡槽齿轮已尽数安装到位</span>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="flex justify-between items-center">
              <button
                onClick={resetPegGears}
                className="px-4 py-1.5 bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-100 rounded-lg text-xs cursor-pointer tracking-wider"
              >
                清空轮夹
              </button>

              <button
                onClick={() => {
                  sound.playClick();
                  setShowGearAssembly(false);
                }}
                className="px-6 py-1.5 bg-[#422e20] hover:bg-[#5a3d24] text-xs border border-[#5a3d24] rounded-lg cursor-pointer tracking-wider"
              >
                关闭机箱
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOAT RENDER FOR DRAGGING GEAR (Active viewport) */}
      {draggingGear && (() => {
        let color = '#fbbf24';
        let size = 30;
        let label = '小轮';
        if (draggingGear === 'medium') {
          color = '#14b8a6';
          size = 40;
          label = '中轮';
        } else if (draggingGear === 'large') {
          color = '#d97706';
          size = 50;
          label = '大轮';
        }

        return (
          <div
            className="fixed pointer-events-none z-50 flex flex-col items-center justify-center font-mono font-bold text-[9px] text-[#000]"
            style={{
              left: physDragPos.x - size / 2,
              top: physDragPos.y - size / 2,
              width: size,
              height: size,
              borderRadius: '50%',
              backgroundColor: color,
              boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
              border: '2px solid black',
            }}
          >
            <span>⚙️</span>
            <span className="text-[8px] tracking-tight">{label}</span>
          </div>
        );
      })()}
    </div>
  );
};
