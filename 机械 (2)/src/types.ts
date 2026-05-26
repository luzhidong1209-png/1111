/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type InventoryItem =
  | 'valve_handle'
  | 'steel_rod'
  | 'crowbar'
  | 'key'
  | 'cables'
  | 'small_gear'
  | 'medium_gear'
  | 'large_gear';

export interface ItemDetails {
  id: InventoryItem;
  name: string;
  description: string;
  iconName: string;
}

export type LevelId = 1 | 2 | 3;

export interface Position {
  x: number;
  y: number;
}

export interface Hotspot {
  id: string;
  x: number; // Percentage wise (0 to 100)
  y: number;
  radius: number;
  hoverText: string;
  isUnlocked?: boolean;
}

export interface Level1State {
  hasValveAttached: boolean;
  isBoilerDrained: boolean;
  hasCrateMoved: boolean;
  isKeyDropped: boolean;
  isCageUnlocked: boolean;
  wireConnections: { [key: string]: string }; // Map of startPin to endPin
  isPowerBoxActive: boolean;
  isGeneratorOn: boolean;
}

export interface Level2State {
  isFanStopped: boolean;
  hasCrowbarFound: boolean;
  isClockOpened: boolean;
  gearsPlaced: {
    small: number | null;  // pin index or null
    medium: number | null;
    large: number | null;
  };
  gearsRotating: boolean;
  isSafeOpened: boolean;
  safeCodeEntered: string;
  isDoorUnlocked: boolean;
}

export interface Level3State {
  ringsRotation: [number, number, number]; // angles in degrees for outer, middle, inner
  pressureValues: [number, number, number]; // three steam gauges
  isRingsAligned: boolean;
  isPressureBalanced: boolean;
  capsuleReady: boolean;
  gameCompleted: boolean;
}
