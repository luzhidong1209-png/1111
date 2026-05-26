/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';

interface Coords {
  x: number;
  y: number;
}

export function useCanvasZoom(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  onClickCallback?: (gameX: number, gameY: number) => void
) {
  const [scale, setScale] = useState(1.0);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);

  // Keep references for animation ticks
  const scaleRef = useRef(1.0);
  const panXRef = useRef(0);
  const panYRef = useRef(0);

  // Inertial slide physics refs
  const velX = useRef(0);
  const velY = useRef(0);
  const isPinching = useRef(false);
  const isPanning = useRef(false);

  // Touch tracking refs
  const lastTouchD = useRef(0);
  const initialScale = useRef(1.0);
  const pinchCenterWorld = useRef<Coords>({ x: 0, y: 0 });
  const lastTouchPos = useRef<Coords>({ x: 0, y: 0 });
  const isTap = useRef(true);
  const touchStartPos = useRef<Coords>({ x: 0, y: 0 });

  // Mouse tracking refs
  const isMouseDown = useRef(false);
  const lastMousePos = useRef<Coords>({ x: 0, y: 0 });

  // Reset helper
  const resetZoom = () => {
    scaleRef.current = 1.0;
    panXRef.current = 0;
    panYRef.current = 0;
    velX.current = 0;
    velY.current = 0;
    setScale(1.0);
    setPanX(0);
    setPanY(0);
  };

  // Safe clamping zoom pan updates
  const setZoom = (s: number, px: number, py: number) => {
    const nextScale = Math.min(Math.max(s, 1.0), 3.5);
    scaleRef.current = nextScale;
    setScale(nextScale);

    // Compute constraints bounds
    const minPanX = 800 * (1 - nextScale);
    const minPanY = 450 * (1 - nextScale);

    // Strict ceiling clamps (no panning allowed at 1x)
    const finalPanX = nextScale === 1.0 ? 0 : Math.min(Math.max(px, minPanX), 0);
    const finalPanY = nextScale === 1.0 ? 0 : Math.min(Math.max(py, minPanY), 0);

    panXRef.current = finalPanX;
    panYRef.current = finalPanY;
    setPanX(finalPanX);
    setPanY(finalPanY);
  };

  // Convert client viewport pixels to 800x450 canvas area
  const getCanvasCoords = (clientX: number, clientY: number): Coords => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 800,
      y: ((clientY - rect.top) / rect.height) * 450,
    };
  };

  // Translate canvas coordinates to zoomed game world coordinates
  const canvasToWorld = (canvasX: number, canvasY: number): Coords => {
    return {
      x: (canvasX - panXRef.current) / scaleRef.current,
      y: (canvasY - panYRef.current) / scaleRef.current,
    };
  };

  // Main animation frame physics loop
  useEffect(() => {
    let animId: number;

    const tick = () => {
      // Apply momentum friction (exponential decay) when user releases drag
      const dragIsActive = isPanning.current || isPinching.current || isMouseDown.current;
      if (!dragIsActive && (Math.abs(velX.current) > 0.05 || Math.abs(velY.current) > 0.05)) {
        // Friction coefficient (0.88 means slower brake, very smooth slides)
        velX.current *= 0.88;
        velY.current *= 0.88;

        const nextPanX = panXRef.current + velX.current;
        const nextPanY = panYRef.current + velY.current;

        setZoom(scaleRef.current, nextPanX, nextPanY);
      } else if (!dragIsActive) {
        velX.current = 0;
        velY.current = 0;
      }

      animId = requestAnimationFrame(tick);
    };

    tick();
    return () => cancelAnimationFrame(animId);
  }, []);

  // Set up listeners dynamically to bypass React listener passive constraints
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // 1. TOUCH INTERACTIONS
    const onTouchStart = (e: TouchEvent) => {
      // Prevent browser default scroll behaviors when zooming
      if (e.touches.length >= 2 || scaleRef.current > 1.0) {
        e.preventDefault();
      }

      // Stop any existing sliding inertia
      velX.current = 0;
      velY.current = 0;

      if (e.touches.length === 2) {
        isPinching.current = true;
        isPanning.current = false;
        isTap.current = false;

        const t1 = e.touches[0];
        const t2 = e.touches[1];

        // Capture pinch separation distance
        const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        lastTouchD.current = dist;
        initialScale.current = scaleRef.current;

        // Capture touch midpoint
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        const canvasMid = getCanvasCoords(midX, midY);
        pinchCenterWorld.current = canvasToWorld(canvasMid.x, canvasMid.y);
      } else if (e.touches.length === 1) {
        isPanning.current = true;
        isTap.current = true;

        const t = e.touches[0];
        lastTouchPos.current = { x: t.clientX, y: t.clientY };
        touchStartPos.current = { x: t.clientX, y: t.clientY };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 || scaleRef.current > 1.0) {
        e.preventDefault();
      }

      if (e.touches.length === 2 && isPinching.current) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];

        const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        if (lastTouchD.current > 0) {
          const ratio = dist / lastTouchD.current;
          const targetScale = initialScale.current * ratio;

          // Pinch midpoint in current gesture
          const midX = (t1.clientX + t2.clientX) / 2;
          const midY = (t1.clientY + t2.clientY) / 2;
          const canvasMid = getCanvasCoords(midX, midY);

          // Calculate new panning offset so focus world point stays stationary
          const targetPanX = canvasMid.x - pinchCenterWorld.current.x * targetScale;
          const targetPanY = canvasMid.y - pinchCenterWorld.current.y * targetScale;

          setZoom(targetScale, targetPanX, targetPanY);
        }
      } else if (e.touches.length === 1 && isPanning.current) {
        const t = e.touches[0];
        const dx = t.clientX - lastTouchPos.current.x;
        const dy = t.clientY - lastTouchPos.current.y;

        // If moved more than 8 pixels, disqualify tap (it is a drag panning action!)
        if (Math.hypot(t.clientX - touchStartPos.current.x, t.clientY - touchStartPos.current.y) > 8) {
          isTap.current = false;
        }

        if (scaleRef.current > 1.0) {
          // Translate move delta based on actual visual bounding layout
          const rect = canvas.getBoundingClientRect();
          const canvasDeltaX = dx * (800 / rect.width);
          const canvasDeltaY = dy * (450 / rect.height);

          // Record velocity for release glide inertia
          velX.current = canvasDeltaX;
          velY.current = canvasDeltaY;

          setZoom(scaleRef.current, panXRef.current + canvasDeltaX, panYRef.current + canvasDeltaY);
        }

        lastTouchPos.current = { x: t.clientX, y: t.clientY };
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (isPinching.current && e.touches.length < 2) {
        isPinching.current = false;
        lastTouchD.current = 0;
        // Resume panning with remaining touch if single
        if (e.touches.length === 1) {
          isPanning.current = true;
          const t = e.touches[0];
          lastTouchPos.current = { x: t.clientX, y: t.clientY };
        }
      } else if (e.touches.length === 0) {
        isPanning.current = false;
        isPinching.current = false;

        // Tap action trigger
        if (isTap.current && onClickCallback) {
          const gameCoords = canvasToWorld(
            getCanvasCoords(touchStartPos.current.x, touchStartPos.current.y).x,
            getCanvasCoords(touchStartPos.current.x, touchStartPos.current.y).y
          );
          onClickCallback(gameCoords.x, gameCoords.y);
        }
      }
    };


    // 2. DESKTOP/MOUSE INTERACTION (Scroll & drag to pan with inertia)
    const onWheel = (e: WheelEvent) => {
      e.preventDefault(); // Stop entire page from scrolling
      const targetScale = scaleRef.current + e.deltaY * -0.0015;

      // Center zoom around the mouse cursor
      const canvasMouse = getCanvasCoords(e.clientX, e.clientY);
      const worldMouse = canvasToWorld(canvasMouse.x, canvasMouse.y);

      const targetPanX = canvasMouse.x - worldMouse.x * targetScale;
      const targetPanY = canvasMouse.y - worldMouse.y * targetScale;

      setZoom(targetScale, targetPanX, targetPanY);
    };

    const onMouseDown = (e: MouseEvent) => {
      // We only pan if zoomed in, otherwise let normal click flow
      if (scaleRef.current > 1.0) {
        isMouseDown.current = true;
        lastMousePos.current = { x: e.clientX, y: e.clientY };
        velX.current = 0;
        velY.current = 0;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (isMouseDown.current && scaleRef.current > 1.0) {
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;

        const rect = canvas.getBoundingClientRect();
        const canvasDeltaX = dx * (800 / rect.width);
        const canvasDeltaY = dy * (450 / rect.height);

        // Track dragging velocity
        velX.current = canvasDeltaX;
        velY.current = canvasDeltaY;

        setZoom(scaleRef.current, panXRef.current + canvasDeltaX, panYRef.current + canvasDeltaY);
        lastMousePos.current = { x: e.clientX, y: e.clientY };
      }
    };

    const onMouseUp = () => {
      isMouseDown.current = false;
    };

    // Attach native active event listeners
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [onClickCallback]);

  return {
    scale,
    panX,
    panY,
    resetZoom,
    getCanvasCoords,
    canvasToWorld,
  };
}
