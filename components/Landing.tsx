
import React from 'react';
import { Mic, Video, Upload } from 'lucide-react';
import { RecordType } from '../types';

interface LandingProps {
  onSelect: (type: RecordType) => void;
}

export const Landing: React.FC<LandingProps> = ({ onSelect }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-[#F7F5FF]">
      {/* Logo Area */}
      <div className="mb-20 text-center relative">
        <h1 className="text-8xl font-black tracking-tighter text-black transform -rotate-3 select-none drop-shadow-[4px_4px_0px_#fff]">
          说说
          <span className="text-[#754AFF]">写写</span>
        </h1>
        <div className="absolute -top-6 -right-12 bg-[#BEF705] border-4 border-black px-2 py-1 transform rotate-12 shadow-[4px_4px_0px_0px_black] rounded-full">
          <span className="font-bold text-sm font-mono text-black">V3.0</span>
        </div>
        <p className="mt-4 font-mono text-xl font-bold tracking-widest text-[#754AFF]">
          TALK & WRITE
        </p>
      </div>

      {/* Options */}
      <div className="flex flex-wrap justify-center gap-12">
        <OptionButton 
          icon={<Mic size={64} />} 
          color="bg-[#754AFF]" // Purple
          textColor="text-white"
          onClick={() => onSelect(RecordType.AUDIO)} 
        />
        <OptionButton 
          icon={<Video size={64} />} 
          color="bg-[#FFF201]" // Yellow
          textColor="text-black"
          onClick={() => onSelect(RecordType.VIDEO)} 
        />
        <OptionButton 
          icon={<Upload size={64} />} 
          color="bg-[#BEF705]" // Lime
          textColor="text-black"
          onClick={() => onSelect(RecordType.UPLOAD)} 
        />
      </div>
    </div>
  );
};

const OptionButton: React.FC<{ icon: React.ReactNode; color: string; textColor: string; onClick: () => void }> = ({ icon, color, textColor, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`${color} w-40 h-40 flex items-center justify-center border-4 border-black brutal-shadow transition-all hover:translate-y-1 hover:translate-x-1 hover:shadow-[2px_2px_0px_0px_black] active:shadow-none active:translate-y-2 active:translate-x-2 rounded-3xl`}
    >
      <div className={`${textColor} drop-shadow-sm`}>
        {icon}
      </div>
    </button>
  );
};
