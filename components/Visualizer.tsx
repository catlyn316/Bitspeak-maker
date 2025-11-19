import React, { useEffect, useRef } from 'react';
import { getAnalyser } from '../services/audioEngine';

export const Visualizer: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      // We must get the analyser inside the loop because it might be null 
      // when the component first mounts (before user interaction starts audio context)
      const analyser = getAnalyser();

      if (!analyser) {
        // If no audio yet, just clear and loop
        ctx.fillStyle = '#121218'; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        animationRef.current = requestAnimationFrame(render);
        return;
      }

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      analyser.getByteTimeDomainData(dataArray);

      ctx.fillStyle = '#121218'; // Match bg-retro-input
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#00e756'; // Retro green
      ctx.beginPath();

      const sliceWidth = (canvas.width * 1.0) / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }

      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  return (
    <div className="w-full h-32 bg-retro-input rounded-lg border border-retro-dim overflow-hidden shadow-inner relative">
      <canvas 
        ref={canvasRef} 
        width={600} 
        height={128} 
        className="w-full h-full object-cover"
      />
      <div className="absolute top-2 right-2 text-xs text-retro-dim opacity-50 pointer-events-none font-bold">示波器 (OSCILLOSCOPE)</div>
    </div>
  );
};