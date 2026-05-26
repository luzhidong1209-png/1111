/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { InventoryItem, Level1State } from '../types';
import { sound } from '../utils/audio';
import { useCanvasZoom } from '../utils/useCanvasZoom';

interface Level1GeneratorProps {
  inventory: InventoryItem[];
  selectedItem: InventoryItem | null;
  onAddItem: (item: InventoryItem) => void;
  onRemoveItem: (item: InventoryItem) => void;
  onSelectItem: (item: InventoryItem | null) => void;
  onComplete: () => void;
  gameState: Level1State;
  setGameState: React.Dispatch<React.SetStateAction<Level1State>>;
}

export const Level1Generator: React.FC<Level1GeneratorProps> = ({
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
  
  // Game loop controls
  const [showWirePuzzle, setShowWirePuzzle] = useState(false);
  const [wireDragStart, setWireDragStart] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Spring wire physical dragging curves state
  const [springMousePos, setSpringMousePos] = useState({ x: 0, y: 0 });
  const springMousePosRef = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const targetWirePosRef = useRef({ x: 0, y: 0 });

  // Canvas zoom hook binding
  const { scale, panX, panY, resetZoom } = useCanvasZoom(canvasRef, (gameX, gameY) => {
    handleZoomClick(gameX, gameY);
  });

  // Wire dragging inertia/damping spring loop
  useEffect(() => {
    if (!showWirePuzzle) return;
    let animId: number;
    const tick = () => {
      const target = targetWirePosRef.current;
      const cur = springMousePosRef.current;

      const stiffness = 0.18; // spring constant
      const damping = 0.75;   // friction decay

      const ax = (target.x - cur.x) * stiffness;
      const ay = (target.y - cur.y) * stiffness;

      cur.vx = (cur.vx + ax) * damping;
      cur.vy = (cur.vy + ay) * damping;

      cur.x += cur.vx;
      cur.y += cur.vy;

      setSpringMousePos({ x: cur.x, y: cur.y });
      animId = requestAnimationFrame(tick);
    };

    springMousePosRef.current = { x: mousePos.x, y: mousePos.y, vx: 0, vy: 0 };
    targetWirePosRef.current = { x: mousePos.x, y: mousePos.y };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [showWirePuzzle]);
  
  // Robot Local state
  const robotPosRef = useRef({ x: 200, y: 390 });
  const robotTargetXRef = useRef(200);
  const [robotHeight, setRobotHeight] = useState(1.0); // 1.0 (normal) to 1.8 (fully stretched)
  const [thoughtBubble, setThoughtBubble] = useState<string | null>(null);
  const [bubbleTimer, setBubbleTimer] = useState<number | null>(null);

  // Background Image Ref
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  // Particles for steam & electricity sparks
  const steamParticlesRef = useRef<{ x: number; y: number; vx: number; vy: number; alpha: number; size: number }[]>([]);
  const sparkParticlesRef = useRef<{ x: number; y: number; vx: number; vy: number; alpha: number; life: number; color: string }[]>([]);

  // Wire ports coordinates in the detailed popup panel (relative to the popup width 400, height 300)
  const leftPorts = [
    { id: 'L-A', color: '#ff4444', label: 'A', y: 70 },
    { id: 'L-B', color: '#33bcff', label: 'B', y: 120 },
    { id: 'L-C', color: '#33ff5c', label: 'C', y: 170 },
    { id: 'L-D', color: '#ffd633', label: 'D', y: 220 },
  ];
  const rightPorts = [
    { id: 'R-C', color: '#33ff5c', label: 'C', y: 70 },
    { id: 'R-A', color: '#ff4444', label: 'A', y: 120 },
    { id: 'R-D', color: '#ffd633', label: 'D', y: 170 },
    { id: 'R-B', color: '#33bcff', label: 'B', y: 220 },
  ];

  // Helper trigger thought
  const triggerThought = (text: string) => {
    setThoughtBubble(text);
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    const id = window.setTimeout(() => setThoughtBubble(null), 4000);
    setBubbleTimer(id);
  };

  // Preload Background
  useEffect(() => {
    const img = new Image();
    img.src = '/src/assets/images/steampunk_level1_bg_1779774494960.png';
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, []);

  // Frame Game Loop
  useEffect(() => {
    let animId: number;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(panX, panY);
      ctx.scale(scale, scale);

      // 1. Draw Steampunk Scene Background
      if (bgImgRef.current) {
        ctx.drawImage(bgImgRef.current, 0, 0, canvas.width, canvas.height);
      } else {
        // Fallback copper canvas
        ctx.fillStyle = '#1e140d';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Draw Walkable floor guide marker during development or subtle texture shadow
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(50, 390, 700, 30);

      // 2. Animate and Draw Debris Heap
      if (!gameState.hasCrateMoved) {
        // Draw rusted metal sheets pile (left, covers the valve)
        ctx.save();
        ctx.translate(110, 390);
        ctx.fillStyle = '#4a2f1b';
        ctx.strokeStyle = '#2d1809';
        ctx.lineWidth = 2;

        // Draw multiple overlapping polygons for plates
        ctx.beginPath();
        ctx.moveTo(-35, 10);
        ctx.lineTo(25, 10);
        ctx.lineTo(15, -15);
        ctx.lineTo(-25, -20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#634027';
        ctx.beginPath();
        ctx.moveTo(-15, 8);
        ctx.lineTo(35, 8);
        ctx.lineTo(40, -5);
        ctx.lineTo(10, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#7a5135';
        ctx.font = '7px monospace';
        ctx.fillText('RUST SHIELD', -15, -2);
        ctx.restore();
      } else if (!inventory.includes('valve_handle') && !gameState.hasValveAttached) {
        // Draw Valve Handle sitting exposed on floor
        ctx.save();
        ctx.translate(110, 395);
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Draw Steam Boiler Pipe and Valve slot (right)
      ctx.save();
      ctx.translate(650, 260);
      // Main boiler pipe line
      ctx.fillStyle = '#422a18';
      ctx.fillRect(-15, -80, 30, 160);
      ctx.strokeStyle = '#2c190c';
      ctx.strokeRect(-15, -80, 30, 160);

      // Flange connector
      ctx.fillStyle = '#654026';
      ctx.fillRect(-22, 0, 44, 20);
      ctx.strokeRect(-22, 0, 44, 20);

      if (gameState.hasValveAttached) {
        ctx.save();
        // Spurt rotation based on states
        const rotAmount = gameState.isBoilerDrained ? Math.PI : 0;
        ctx.rotate(rotAmount);
        // Draw the red valve handle mounted
        ctx.fillStyle = '#e11d48';
        ctx.strokeStyle = '#4c0519';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 10, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.arc(0, 10, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Bare valve iron core
        ctx.fillStyle = '#1e1b18';
        ctx.fillRect(-6, 6, 12, 8);
        ctx.fillStyle = '#9a3412';
        ctx.beginPath();
        ctx.arc(0, 10, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. Draw Floor Cage containing Key / Cable (right-ish floor)
      ctx.save();
      ctx.translate(560, 395);
      // Floor slot base shadow
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-25, 0, 50, 10);

      // Cage body
      ctx.strokeStyle = '#4a3728';
      ctx.lineWidth = 2.5;
      if (gameState.isCageUnlocked) {
        // Draw cage doors swung open wide
        ctx.strokeRect(-45, -25, 20, 25);
        ctx.strokeRect(25, -25, 20, 25);
        
        // Draw contents gone or sitting
        if (!inventory.includes('cables') && !gameState.isPowerBoxActive) {
          // Cables still there on ground
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(-10, -5, 20, 8);
          ctx.fillStyle = '#2563eb';
          ctx.fillRect(-8, -2, 16, 4);
        }
      } else {
        // Closed gate box
        ctx.fillStyle = 'rgba(10, 7, 5, 0.4)';
        ctx.fillRect(-22, -25, 44, 25);
        ctx.strokeRect(-22, -25, 44, 25);
        // Vertical bars
        ctx.beginPath();
        for (let x = -15; x <= 15; x += 6) {
          ctx.moveTo(x, -25);
          ctx.lineTo(x, 0);
        }
        ctx.stroke();
        // Heavy golden lock on cage
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(-5, -16, 10, 10);
        ctx.beginPath();
        ctx.arc(0, -16, 4, Math.PI, 0);
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();

      // 5. Draw Hanging Key on Rope (top centrist)
      if (!gameState.isKeyDropped) {
        ctx.save();
        ctx.translate(410, 0);
        
        // Cable strand
        ctx.strokeStyle = '#4b5563';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 140);
        ctx.stroke();

        // Shiny gold Key dangling
        ctx.translate(0, 140);
        ctx.fillStyle = '#ca8a04';
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 8, 7, 0, Math.PI * 2); // Ring
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(-2, 15, 4, 18); // stem
        ctx.fillRect(-2, 28, 6, 4); // tooth 1
        ctx.fillRect(-2, 23, 5, 4); // tooth 2
        
        ctx.restore();
      } else if (!inventory.includes('key') && !gameState.isCageUnlocked) {
        // Draw key lying on the ground around x=410, y=398
        ctx.save();
        ctx.translate(410, 398);
        ctx.fillStyle = '#ca8a04';
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(-5, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(-1, -1, 10, 3);
        ctx.fillRect(5, 1, 3, 3);
        ctx.restore();
      }

      // 6. Draw Power Box Panel (left, on back wall)
      ctx.save();
      ctx.translate(280, 240);
      // Outer brass hatch box bounding
      ctx.fillStyle = '#31231a';
      ctx.strokeStyle = '#6e4c35';
      ctx.lineWidth = 3;
      ctx.fillRect(-35, -45, 70, 90);
      ctx.strokeRect(-35, -45, 70, 90);

      // Indicator light status
      ctx.fillStyle = '#090605';
      ctx.beginPath();
      ctx.arc(0, -25, 7, 0, Math.PI * 2);
      ctx.fill();

      let ledColor = '#ef4444'; // Red (no power)
      let ledGlow = 'rgba(239, 68, 68, 0.4)';
      if (gameState.isPowerBoxActive) {
        ledColor = '#22c55e'; // Green
        ledGlow = 'rgba(34, 197, 94, 0.6)';
      }
      ctx.fillStyle = ledColor;
      ctx.beginPath();
      ctx.arc(0, -25, 5, 0, Math.PI * 2);
      ctx.fill();
      // Glow circle
      ctx.fillStyle = ledGlow;
      ctx.beginPath();
      ctx.arc(0, -25, 10, 0, Math.PI * 2);
      ctx.fill();

      // Electrical logo bolt decoration
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, 15);
      ctx.lineTo(2, 5);
      ctx.lineTo(-2, 5);
      ctx.lineTo(5, -5);
      ctx.stroke();

      ctx.fillStyle = '#8a684b';
      ctx.font = '7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('POWER BUS', 0, 35);
      ctx.restore();

      // 7. Draw Heavy Wall Safety Knife Switch (far Left on back wall)
      ctx.save();
      ctx.translate(45, 230);
      // Rusted slate plate base
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-12, -40, 24, 80);
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-12, -40, 24, 80);

      // Contact clips
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-8, -25, 16, 8);
      ctx.fillRect(-8, 12, 16, 8);

      // Lever Arm
      ctx.translate(0, -21); // pivot center roughly top contact clip
      if (gameState.isGeneratorOn) {
        // Level pointing down (on!)
        ctx.rotate(0);
        ctx.fillStyle = '#a1a1aa';
        ctx.fillRect(-4, 0, 8, 42); // copper bar connection
        // Red copper knob handle
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(0, 42, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Lever pointing up angled (disabled!)
        ctx.rotate(-Math.PI * 0.7);
        ctx.fillStyle = '#71717a';
        ctx.fillRect(-4, 0, 8, 42);
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.arc(0, 42, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 8. Draw Elevator Portal (glowing doorway far Right)
      ctx.save();
      ctx.translate(720, 290);
      // Frame
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-35, -100, 70, 200);
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-35, -100, 70, 200);

      // Glow inside based on elevator generator state
      if (gameState.isGeneratorOn) {
        // Gold light inside showing elevator is active!
        ctx.fillStyle = '#3c2919';
        ctx.fillRect(-32, -98, 64, 196);
        // Golden diagonal lines of light beams
        ctx.strokeStyle = 'rgba(234, 179, 8, 0.15)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-32, -98); ctx.lineTo(32, 98);
        ctx.moveTo(-10, -98); ctx.lineTo(32, 30);
        ctx.stroke();

        // Flashing green arrow button light beside it
        const flash = Math.sin(Date.now() / 200) > 0 ? '#22c55e' : '#14532d';
        ctx.fillStyle = '#44403c';
        ctx.fillRect(-48, -40, 10, 25);
        ctx.fillStyle = flash;
        ctx.beginPath();
        ctx.moveTo(-43, -35);
        ctx.lineTo(-39, -28);
        ctx.lineTo(-41, -28);
        ctx.lineTo(-41, -20);
        ctx.lineTo(-45, -20);
        ctx.lineTo(-45, -28);
        ctx.lineTo(-47, -28);
        ctx.closePath();
        ctx.fill();
      } else {
        // Completely black / barred gate
        ctx.fillStyle = '#090503';
        ctx.fillRect(-32, -98, 64, 196);
        // Vertical rust bars blocking portal
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let bx = -24; bx <= 24; bx += 16) {
          ctx.moveTo(bx, -98);
          ctx.lineTo(bx, 98);
        }
        ctx.stroke();
      }
      ctx.restore();


      // 9. Particles Animation
      // Steam clouds (from Boiler)
      if (steamParticlesRef.current.length > 0) {
        steamParticlesRef.current.forEach((p, idx) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy -= 0.04; // buoyant lift
          p.alpha -= 0.008;
          p.size += 0.2;

          ctx.fillStyle = `rgba(239, 230, 222, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        });
        // Filter out expired ones
        steamParticlesRef.current = steamParticlesRef.current.filter(p => p.alpha > 0);
      }

      // Spark crackles (e.g. from wires or fuse box)
      if (sparkParticlesRef.current.length > 0) {
        sparkParticlesRef.current.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.05; // gravity pulls sparks down
          p.life -= 1;

          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.life / 8 + 0.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 1.5, p.y - p.vy * 1.5);
          ctx.stroke();
        });
        sparkParticlesRef.current = sparkParticlesRef.current.filter(p => p.life > 0);
      }


      // 10. ROBOT LOCATIVE ADVANCEMENT (Interpolate walk position closer to target)
      const robotSpeed = 2.5;
      const rx = robotPosRef.current.x;
      const tx = robotTargetXRef.current;
      const isWalking = Math.abs(rx - tx) > robotSpeed;
      if (isWalking) {
        robotPosRef.current.x += rx < tx ? robotSpeed : -robotSpeed;
      } else {
        robotPosRef.current.x = tx;
      }

      // 11. DRAW THE LITTLE ROBOT (JOSEF)
      ctx.save();
      ctx.translate(robotPosRef.current.x, robotPosRef.current.y);

      // Walk wobble calculation
      const wobble = isWalking ? Math.sin(Date.now() / 120) : 0;
      const legBob = isWalking ? Math.abs(Math.sin(Date.now() / 120)) * 4 : 0;

      // Unpack height scaling variables
      const neckOffset = (robotHeight - 1.0) * 50; // stretch factor

      // Legs shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 5, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // LEFT LEG
      ctx.save();
      ctx.translate(-8, 2);
      if (isWalking) ctx.rotate(Math.sin(Date.now() / 120) * 0.4);
      ctx.strokeStyle = '#452b1b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 10 - legBob / 2);
      ctx.stroke();
      // Foot cup
      ctx.fillStyle = '#2c1a0e';
      ctx.fillRect(-5, 8 - legBob / 2, 10, 4);
      ctx.restore();

      // RIGHT LEG
      ctx.save();
      ctx.translate(8, 2);
      if (isWalking) ctx.rotate(-Math.sin(Date.now() / 120) * 0.4);
      ctx.strokeStyle = '#452b1b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 10 - legBob / 2);
      ctx.stroke();
      // Foot cup
      ctx.fillStyle = '#2c1a0e';
      ctx.fillRect(-5, 8 - legBob / 2, 10, 4);
      ctx.restore();

      // WHEEL CLAMP UNIFIED BASE (Pelvis)
      ctx.fillStyle = '#5c412e';
      ctx.strokeStyle = '#2d1c0f';
      ctx.lineWidth = 2;
      ctx.fillRect(-15, -10, 30, 14);
      ctx.strokeRect(-15, -10, 30, 14);

      // Stretchable accordion spine (spring skeleton neck)
      ctx.save();
      ctx.strokeStyle = '#a1a1aa';
      ctx.lineWidth = 6;
      ctx.beginPath();
      const segmentsCount = 5;
      const startNeckY = -10;
      const endNeckY = -28 - neckOffset;
      const step = (endNeckY - startNeckY) / segmentsCount;

      ctx.moveTo(0, startNeckY);
      for (let s = 1; s <= segmentsCount; s++) {
        const segY = startNeckY + step * s;
        const indentX = s % 2 === 0 ? -6 : 6;
        ctx.lineTo(indentX, segY - step / 2);
        ctx.lineTo(0, segY);
      }
      ctx.stroke();
      ctx.restore();

      // HEAVY MAIN TORSO (Chest plates with scale gauges)
      ctx.save();
      ctx.translate(0, -22 - neckOffset / 2);
      ctx.rotate(wobble * 0.05);
      
      // Arm placement
      // Left Arm
      ctx.strokeStyle = '#5c413e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-16, -10);
      if (isWalking) {
        ctx.lineTo(-24, wobble * 5);
      } else {
        ctx.lineTo(-24, 0);
      }
      ctx.stroke();
      // Right Arm (higher if holding or stretching)
      ctx.beginPath();
      ctx.moveTo(16, -10);
      if (robotHeight > 1.3) {
        // stretching arm reaching far high up in the sky
        ctx.lineTo(24, -30);
      } else {
        ctx.lineTo(24, isWalking ? -wobble * 5 : 0);
      }
      ctx.stroke();

      // Metal torso can
      ctx.fillStyle = '#7a5135';
      ctx.strokeStyle = '#2d1c0f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-16, -20, 32, 28, 4);
      ctx.fill();
      ctx.stroke();

      // Center pressure indicator light on robot chest
      ctx.fillStyle = '#000000';
      ctx.fillRect(-6, -15, 12, 6);
      ctx.fillStyle = gameState.isGeneratorOn ? '#22c55e' : '#f97316';
      ctx.fillRect(-4, -14, 8, 4);

      ctx.restore();

      // HEAD (Bucket crown with eyes & antenna)
      ctx.save();
      ctx.translate(0, -32 - neckOffset);
      ctx.rotate(wobble * 0.1);

      // Antenna lamp
      ctx.strokeStyle = '#6e4c30';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(0, -18);
      ctx.stroke();

      ctx.fillStyle = gameState.isGeneratorOn ? '#22c55e' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, -32, 4, 0, Math.PI * 2);
      ctx.fill();

      // Head cylinder bucket
      ctx.fillStyle = '#85593c';
      ctx.strokeStyle = '#2d1c0f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-12, -18, 24, 18, 2);
      ctx.fill();
      ctx.stroke();

      // Eyes glowing yellow bulbs
      ctx.fillStyle = '#fef08a';
      ctx.shadowBlur = 6;
      ctx.shadowColor = '#eab308';
      ctx.beginPath();
      ctx.arc(-5, -9, 4, 0, Math.PI * 2);
      ctx.arc(5, -9, 4, 0, Math.PI * 2);
      ctx.fill();
      // Reset shadows
      ctx.shadowBlur = 0;

      // Pupils
      ctx.fillStyle = '#000040';
      ctx.beginPath();
      ctx.arc(-5, -9, 1.5, 0, Math.PI * 2);
      ctx.arc(5, -9, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      ctx.restore(); // Restore robot translation


      // 12. DRAW THOUGHT BUBBLE OVER ROBOT
      if (thoughtBubble) {
        ctx.save();
        const bx = robotPosRef.current.x + 15;
        const by = robotPosRef.current.y - 75 - neckOffset;
        
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeStyle = '#4a2f1b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        // Handdrawn feel rounded bubble
        ctx.roundRect(bx, by - 44, 120, 48, 12);
        ctx.fill();
        ctx.stroke();

        // Little bubble dots leading from robot head
        ctx.beginPath();
        ctx.arc(bx - 6, by - 6, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(bx - 14, by + 4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Draw bubble content
        ctx.fillStyle = '#1e1b18';
        ctx.font = 'bold 9px font-sans';
        ctx.textAlign = 'center';
        
        if (thoughtBubble === 'valve_hint') {
          ctx.fillText('⚡ 漏掉了大轮盘？', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('需要一个 阀门手轮', bx + 60, by - 14);
        } else if (thoughtBubble === 'stretch_hint') {
          ctx.fillText('📏 太高了，抓不到！', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('拉拽身体长高试试', bx + 60, by - 14);
        } else if (thoughtBubble === 'key_hint') {
          ctx.fillText('🔑 发光笼锁...', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('需要 钥匙 开启格栅', bx + 60, by - 14);
        } else if (thoughtBubble === 'elect_hint') {
          ctx.fillText('🔌 缺电，端子裸露', bx + 60, by - 26);
          ctx.font = '7px monospace';
          ctx.fillText('放入 电缆 连结电路', bx + 60, by - 14);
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

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [gameState, robotHeight, thoughtBubble, inventory, scale, panX, panY]);

  // Click on main canvas to direct movement or activate hotspots
  const handleZoomClick = (x: number, y: number) => {
    // Acknowledge click sound
    sound.playClick();

    // 1. Walk Command (restrict target horizontally to bottom walkway floor map)
    let finalTargetX = Math.min(Math.max(x, 100), 700);
    robotTargetXRef.current = finalTargetX;

    // Detect click distance to individual spots
    // Spot A: Rubble Left (covers raw valve handle)
    const distToRubble = Math.hypot(x - 110, y - 390);
    // Spot B: Right Boiler connection Flange (requires valve handle)
    const distToBoiler = Math.hypot(x - 650, y - 270);
    // Spot C: Overhead Magnet Line (requires stretch body near x=410, y=390 to grab)
    const distToCecilia = Math.hypot(x - 410, y - 140);
    const distToDroppedKey = Math.hypot(x - 410, y - 398);
    const distToRubbleValve = Math.hypot(x - 110, y - 395);
    // Spot D: Floor Cage (lock on floor right-ish)
    const distToCage = Math.hypot(x - 560, y - 380);
    // Spot E: Left Power Box Panel on wall
    const distToPowerBox = Math.hypot(x - 280, y - 240);
    // Spot F: Wall Lever Knife Switch
    const distToLever = Math.hypot(x - 45, y - 230);
    // Spot G: Elevator
    const distToElevator = Math.hypot(x - 720, y - 300);

    // Timeout callbacks to check interactions once robot has walked closer!
    setTimeout(() => {
      // Rubble Interaction
      if (distToRubble < 40) {
        if (!gameState.hasCrateMoved) {
          setGameState(prev => ({ ...prev, hasCrateMoved: true }));
          sound.playLever();
          triggerThought('💡 哦！有个隐藏飞轮！');
        }
      }

      // Pickup Valve Handle
      if (distToRubbleValve < 35 && gameState.hasCrateMoved && !inventory.includes('valve_handle') && !gameState.hasValveAttached) {
        onAddItem('valve_handle');
        sound.playSuccess();
        triggerThought('🎒 取得 铸铁阀门手轮');
      }

      // Attach & Use Valve Handle on Boiler Flange
      if (distToBoiler < 45) {
        if (selectedItem === 'valve_handle') {
          onRemoveItem('valve_handle');
          onSelectItem(null);
          setGameState(prev => ({ ...prev, hasValveAttached: true }));
          sound.playSuccess();
          triggerThought('⚙️ 齿接合！点击转动它。');
        } else if (gameState.hasValveAttached && !gameState.isBoilerDrained) {
          // Drain boiler
          setGameState(prev => ({ ...prev, isBoilerDrained: true }));
          sound.playSteamHiss();
          
          // Emit steam particles
          for (let p = 0; p < 25; p++) {
            steamParticlesRef.current.push({
              x: 650 + (Math.random() - 0.5) * 30,
              y: 290 + (Math.random() - 0.5) * 20,
              vx: (Math.random() - 0.5) * 3 - 3, // eject leftwards
              vy: (Math.random() - 0.5) * 2 - 1,
              alpha: 0.8 + Math.random() * 0.2,
              size: 5 + Math.random() * 10,
            });
          }
          
          triggerThought('💨 Psssshh! 水汽排空了！');
        } else if (!gameState.hasValveAttached) {
          triggerThought('valve_hint');
        }
      }

      // Stretch body Grab Key
      if (distToCecilia < 40) {
        if (robotHeight > 1.4 && !gameState.isKeyDropped) {
          setGameState(prev => ({ ...prev, isKeyDropped: true }));
          sound.playLever();
          triggerThought('🔑 哗啦！挂扣钥匙掉下来了！');
        } else if (!gameState.isKeyDropped) {
          triggerThought('stretch_hint');
        }
      }

      // Pickup Dropped Key
      if (distToDroppedKey < 25 && gameState.isKeyDropped && !inventory.includes('key') && !gameState.isCageUnlocked) {
        onAddItem('key');
        sound.playSuccess();
        triggerThought('🎒 拾起 铜齿钥匙');
      }

      // Unlock Cage with Key
      if (distToCage < 40) {
        if (selectedItem === 'key') {
          onRemoveItem('key');
          onSelectItem(null);
          setGameState(prev => ({ ...prev, isCageUnlocked: true }));
          sound.playSuccess();
          triggerThought('🔓 锁箱打开！得到电缆');
        } else if (gameState.isCageUnlocked && !inventory.includes('cables') && !gameState.isPowerBoxActive) {
          onAddItem('cables');
          sound.playSuccess();
          triggerThought('🎒 取得 跨接电缆');
        } else if (!gameState.isCageUnlocked) {
          triggerThought('key_hint');
        }
      }

      // Power Box click (Open wires overlay)
      if (distToPowerBox < 45) {
        if (selectedItem === 'cables') {
          onRemoveItem('cables');
          onSelectItem(null);
          setGameState(prev => ({ ...prev, isPowerBoxActive: true }));
          sound.playSuccess();
          // Force open the wiring puzzle popup panel
          setShowWirePuzzle(true);
        } else if (gameState.isPowerBoxActive) {
          setShowWirePuzzle(true);
        } else {
          triggerThought('elect_hint');
        }
      }

      // Heavy Knife Switch Lever
      if (distToLever < 40) {
        if (gameState.isPowerBoxActive) {
          setGameState(prev => ({ ...prev, isGeneratorOn: true }));
          sound.playLever();
          sound.playElectricity();
          
          // Burst sparks around the power boxes
          for (let p = 0; p < 15; p++) {
            sparkParticlesRef.current.push({
              x: 280 + (Math.random() - 0.5) * 40,
              y: 240 + (Math.random() - 0.5) * 40,
              vx: (Math.random() - 0.5) * 6,
              vy: -2 - Math.random() * 4,
              alpha: 1,
              life: 30 + Math.random() * 20,
              color: Math.random() > 0.5 ? '#38bdf8' : '#fbbf24',
            });
          }
          triggerThought('🔌 RUMBLE... 发电机轰鸣启动了！');
        } else {
          triggerThought('🪫 电网主路不通！毫无电力反应。');
        }
      }

      // Elevator Entry
      if (distToElevator < 50) {
        if (gameState.isGeneratorOn) {
          sound.playSuccess();
          onComplete(); // Advance to Level 2
        } else {
          triggerThought('🎫 电梯格栅门锁着。须先重启发动机。');
        }
      }

    }, 350); // small delay to match walking approach
  };

  const handleWireDotMouseDown = (portId: string) => {
    sound.playClick();
    setWireDragStart(portId);
  };

  const handleWireDotMouseUp = (endPortId: string) => {
    if (!wireDragStart) return;

    // Rules: startPort must be Left (L-*), endPort must be Right (R-*)
    const isStartLeft = wireDragStart.startsWith('L');
    const isEndRight = endPortId.startsWith('R');

    if (isStartLeft && isEndRight) {
      // Connect
      setGameState(prev => {
        const updated = {
          ...prev,
          wireConnections: {
            ...prev.wireConnections,
            [wireDragStart]: endPortId,
          },
        };

        // Check if all colored letters match
        // Combinations: L-A -> R-A, L-B -> R-B, L-C -> R-C, L-D -> R-D
        const aConnected = updated.wireConnections['L-A'] === 'R-A';
        const bConnected = updated.wireConnections['L-B'] === 'R-B';
        const cConnected = updated.wireConnections['L-C'] === 'R-C';
        const dConnected = updated.wireConnections['L-D'] === 'R-D';

        if (aConnected && bConnected && cConnected && dConnected) {
          // Success! Close connection box
          sound.playSuccess();
          setTimeout(() => {
            setShowWirePuzzle(false);
            triggerThought('⚡ 电路连接完毕！快去合上左侧大电闸！');
          }, 800);
        } else {
          // Crackle sound
          sound.playElectricity();
        }

        return updated;
      });
    }

    setWireDragStart(null);
  };

  const clearWires = () => {
    sound.playClick();
    setGameState(prev => ({
      ...prev,
      wireConnections: {},
    }));
  };

  return (
    <div className="relative flex flex-col justify-center items-center w-full h-full select-none">
      {/* Aspect Ratio Canvas */}
      <canvas
        ref={canvasRef}
        width={800}
        height={450}
        className="w-full h-full bg-[#1b1510] cursor-crosshair border border-[#3e2716] max-h-full aspect-video"
      />

      {/* Stretch Height Slider Controller overlay (The Extend neck mechanic!) */}
      <div className="absolute right-4 bottom-22 flex flex-col items-center bg-[#18110b]/85 border-2 border-[#523724] p-3 rounded-2xl gap-2 z-20 w-16">
        <span className="text-[9px] font-mono font-bold leading-none select-none text-[#ffeed4]">RESIZE</span>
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
          className="h-28 w-1.5 accent-orange-500 cursor-ns-resize rounded bg-[#3c2a1e] text-[#ea580c] vertical-slider orientation-vertical"
          style={{ writingMode: 'bt-lr', WebkitAppearance: 'slider-vertical' }}
        />
        <span className="text-[10px] font-bold text-orange-400">{((robotHeight - 1) * 100).toFixed(0)}%</span>
      </div>

      {/* Wire Connection Close-up Overlay Game Board Pop */}
      {showWirePuzzle && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-40 animate-fade-in select-none">
          <div className="relative w-[440px] bg-[#1a1410] border-4 border-[#6e5033] rounded-2xl p-5 shadow-[0_0_40px_black] text-[#dfc39e] flex flex-col">
            <h4 className="text-sm font-mono uppercase tracking-widest text-center text-orange-400 font-bold border-b border-[#523724] pb-2 mb-4">
              ⚠️ 高压并联电线跨接盘 - CLOSE-UP
            </h4>

            {/* Inner wiring panel drawing canvas/box */}
            <div 
              className="relative bg-[#0d0a07] border-2 border-[#332218] rounded-xl h-[260px] overflow-hidden"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const rx = e.clientX - rect.left;
                const ry = e.clientY - rect.top;
                setMousePos({ x: rx, y: ry });
                targetWirePosRef.current = { x: rx, y: ry };
              }}
              onTouchMove={(e) => {
                if (e.touches.length === 0) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const touch = e.touches[0];
                const rx = touch.clientX - rect.left;
                const ry = touch.clientY - rect.top;
                setMousePos({ x: rx, y: ry });
                targetWirePosRef.current = { x: rx, y: ry };
              }}
            >
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {/* Draw existing connected cables wires */}
                {Object.entries(gameState.wireConnections).map(([startId, endId]) => {
                  const startY = leftPorts.find(p => p.id === startId)?.y || 0;
                  const endY = rightPorts.find(p => p.id === endId)?.y || 0;
                  const portColor = leftPorts.find(p => p.id === startId)?.color || '#ea580c';

                  // Use Q bezier curve to simulate sagging heavy cables
                  const midX = (40 + 360) / 2;
                  const midY = (startY + endY) / 2 + 50; // gravity sag offset

                  return (
                    <g key={startId}>
                      {/* Cable Shadow */}
                      <path
                        d={`M 40 ${startY} Q ${midX} ${midY}, 360 ${endY}`}
                        fill="none"
                        stroke="rgba(0,0,0,0.5)"
                        strokeWidth="7"
                        strokeLinecap="round"
                      />
                      <path
                        d={`M 40 ${startY} Q ${midX} ${midY}, 360 ${endY}`}
                        fill="none"
                        stroke={portColor}
                        strokeWidth="5"
                        strokeLinecap="round"
                        filter="brightness(1.1)"
                      />
                      {/* Copper braiding striping pattern overlay */}
                      <path
                        d={`M 40 ${startY} Q ${midX} ${midY}, 360 ${endY}`}
                        fill="none"
                        stroke="#000"
                        strokeWidth="2.5"
                        strokeDasharray="4,4"
                        opacity="0.3"
                      />
                    </g>
                  );
                })}

                {/* Draw currently dragging cable with spring physics damping curves */}
                {wireDragStart && (() => {
                  const port = leftPorts.find(p => p.id === wireDragStart);
                  if (!port) return null;

                  // High-fidelity sagging curve under pseudo-gravity:
                  // The deeper the horizontal/vertical displacement, the more the wire bows down!
                  const midX = (40 + springMousePos.x) / 2;
                  const distH = Math.abs(springMousePos.x - 40);
                  const sag = 40 + distH * 0.15; // physical hanging sag factor
                  const midY = (port.y + springMousePos.y) / 2 + sag;

                  return (
                    <g>
                      {/* Ambient shadow cable */}
                      <path
                        d={`M 40 ${port.y} Q ${midX} ${midY}, ${springMousePos.x} ${springMousePos.y}`}
                        fill="none"
                        stroke="rgba(0,0,0,0.4)"
                        strokeWidth="7"
                        strokeLinecap="round"
                      />
                      {/* Core springy colored cable wire */}
                      <path
                        d={`M 40 ${port.y} Q ${midX} ${midY}, ${springMousePos.x} ${springMousePos.y}`}
                        fill="none"
                        stroke={port.color}
                        strokeWidth="5"
                        strokeLinecap="round"
                        className="animate-pulse"
                      />
                      {/* Copper braiding stripe pattern overlay */}
                      <path
                        d={`M 40 ${port.y} Q ${midX} ${midY}, ${springMousePos.x} ${springMousePos.y}`}
                        fill="none"
                        stroke="#000"
                        strokeWidth="2.5"
                        strokeDasharray="4,4"
                        opacity="0.3"
                      />
                    </g>
                  );
                })()}
              </svg>

              {/* Left Ports */}
              <div className="absolute left-6 inset-y-0 flex flex-col justify-between py-1 my-1">
                {leftPorts.map(port => {
                  const isConnected = !!gameState.wireConnections[port.id];
                  return (
                    <div
                      key={port.id}
                      className="flex items-center gap-3"
                      style={{ transform: `translateY(${port.y - 14}px)`, position: 'absolute' }}
                    >
                      <div
                        className={`w-6 h-6 rounded-full border border-black flex items-center justify-center font-bold text-xs shadow-md select-none cursor-grab active:cursor-grabbing`}
                        style={{ backgroundColor: port.color, color: '#000' }}
                        onMouseDown={() => handleWireDotMouseDown(port.id)}
                        onTouchStart={() => handleWireDotMouseDown(port.id)}
                      >
                        {port.label}
                      </div>
                      <span className="text-[10px] font-mono text-[#8a684b]">端子针 </span>
                    </div>
                  );
                })}
              </div>

              {/* Right Sockets */}
              <div className="absolute right-6 inset-y-0 flex flex-col justify-between py-1 my-1">
                {rightPorts.map(port => {
                  // check if anyone connected to me
                  const isConnected = Object.values(gameState.wireConnections).includes(port.id);
                  return (
                    <div
                      key={port.id}
                      className="flex items-center gap-3"
                      style={{ transform: `translateY(${port.y - 14}px)`, position: 'absolute', right: 0 }}
                    >
                      <span className="text-[10px] font-mono text-[#8a684b]">连至孔</span>
                      <div
                        className={`w-6 h-6 rounded-full border border-orange-500/20 bg-stone-900 flex items-center justify-center font-bold text-xs cursor-pointer hover:bg-stone-800 shadow-inner`}
                        style={{ 
                          borderColor: port.color, 
                          color: isConnected ? port.color : '#dfc39e',
                          textShadow: isConnected ? `0 0 5px ${port.color}` : 'none'
                        }}
                        onMouseUp={() => handleWireDotMouseUp(port.id)}
                        onTouchEnd={() => handleWireDotMouseUp(port.id)}
                      >
                        {port.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Dialog control buttons */}
            <div className="mt-4 flex items-center justify-between">
              <button
                onClick={clearWires}
                className="px-4 py-1.5 bg-red-950/80 hover:bg-red-900/95 border border-red-800 text-red-100 rounded-lg text-xs cursor-pointer tracking-wider"
              >
                重置跨接线
              </button>

              <button
                onClick={() => {
                  sound.playClick();
                  setShowWirePuzzle(false);
                }}
                className="px-6 py-1.5 bg-[#422e20] hover:bg-[#5a3d24] text-xs border border-[#5a3d24] rounded-lg cursor-pointer tracking-wider"
              >
                关闭盘盒
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
