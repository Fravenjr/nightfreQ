import { Headphones } from 'lucide-react';

export default function HeadphoneBadge() {
  return (
    <div className="flex items-center justify-center gap-2 text-xs text-amber-100/50">
      <Headphones className="h-3.5 w-3.5 text-solar-500/80" />
      <span>Stereo headphones recommended for binaural effect</span>
    </div>
  );
}
