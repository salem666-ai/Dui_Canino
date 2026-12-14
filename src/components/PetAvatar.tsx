import React, { useState } from 'react';
import { PawPrint } from 'lucide-react';
import { Species } from '../types/pet';

interface PetAvatarProps {
  src?: string;
  name: string;
  species: Species;
  className?: string;
  iconSize?: number;
}

export const PetAvatar: React.FC<PetAvatarProps> = ({
  src,
  name,
  species,
  className = 'w-24 h-24 rounded-xl',
  iconSize = 28,
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] text-[#1E3A8A] border border-[#BFDBFE] select-none ${className}`}
        role="img"
        aria-label={`Retrato ilustrado de ${name} (${species})`}
      >
        <PawPrint size={iconSize} strokeWidth={1.8} />
        <span className="mt-1 text-[10px] font-semibold tracking-tight opacity-80 truncate max-w-[85%]">
          {species}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Foto de ${name}, ${species}`}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover bg-slate-100 ${className}`}
    />
  );
};
