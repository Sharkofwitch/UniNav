declare module 'pannellum-react' {
  import { Component } from 'react';

  interface PannellumProps {
    width?: string;
    height?: string;
    image: string;
    pitch?: number;
    yaw?: number;
    hfov?: number;
    autoLoad?: boolean;
    compass?: boolean;
    showControls?: boolean;
    mouseZoom?: boolean;
    onLoad?: () => void;
    hotSpots?: Array<{
      pitch: number;
      yaw: number;
      type: string;
      text?: string;
      cssClass?: string;
    }>;
  }

  export class Pannellum extends Component<PannellumProps> {
    loadScene: (scene: any) => void;
    setPitch: (pitch: number) => void;
    setYaw: (yaw: number) => void;
    setHfov: (hfov: number) => void;
    getPitch: () => number;
    getYaw: () => number;
    getHfov: () => number;
  }
}