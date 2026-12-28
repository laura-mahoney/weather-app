import { getMood } from '../lib/face';
import { getMoodColors } from '../lib/mood';
import Cloud from './Cloud';
import Face from './Face';

// A small sky with its own sun or moon. Without a reading, the moon sleeps.
const MiniOrb = ({ reading }) => {
  const [cool, , main, , warm] = getMoodColors(reading).stone;
  const mood = getMood(reading);
  return (
    <span
      className="mini"
      data-time={reading && !reading.isNight ? 'day' : 'night'}
      data-condition={reading?.condition}
      data-mood={mood}
      style={{ '--cool': cool, '--main': main, '--warm': warm }}
      aria-hidden="true"
    >
      <span className="mini-disc">
        <Face mood={mood} />
      </span>
      <svg className="mini-weather" viewBox="0 0 24 14">
        <path className="mini-drops" d="M5 2L4 7M12 2L11 7M19 2L18 7M8.5 7L7.5 12M15.5 7L14.5 12" />
        <path className="mini-bolt" d="M13 0L8 7H11.5L10 13L16 5H12.5L14.5 0Z" />
        <path className="mini-flakes" d="M5 4H5M12 3H12M19 4H19M8.5 9H8.5M15.5 9H15.5" />
      </svg>
      <Cloud className="mini-cloud" />
    </span>
  );
};

export default MiniOrb;
