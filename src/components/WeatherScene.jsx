import { useEffect, useRef } from 'react';
import { createScene } from '../lib/scene';
import Cloud from './Cloud';

// Everything that moves behind the page: rain, snow, lightning, stars, clouds.
const WeatherScene = ({ condition, isNight, orbRef, onStrike }) => {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);

  useEffect(() => {
    const scene = createScene(canvasRef.current, orbRef.current, onStrike);
    sceneRef.current = scene;
    return () => scene.destroy();
  }, [orbRef, onStrike]);

  useEffect(() => {
    sceneRef.current.setWeather(condition, isNight);
  }, [condition, isNight]);

  return (
    <div className="scene" aria-hidden="true">
      <div className="sky-depth" />
      <div className="sky-dusk" />
      <div className="sky-wisps" />
      <Cloud className="far-cloud" />
      <Cloud className="far-cloud" />
      <Cloud className="far-cloud" />
      <canvas ref={canvasRef} />
    </div>
  );
};

export default WeatherScene;
